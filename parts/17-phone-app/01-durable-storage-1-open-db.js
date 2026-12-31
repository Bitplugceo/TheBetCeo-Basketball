/* PART of index.html. Inside bbDurableInstall, piece 1 of 6. */
(function bbDurableInstall() {
"use strict";
if (window.bbDurable) return;
var DB_NAME = "BB_DURABLE_V1", DB_VER = 1;
var BIG = {
BB_TEAM_RESULTS_V1: true,
BB_QX_STORE_V1: true
};
var SKIP_PREFIX = [ "BB_OMEGA_KV_", "snapshot_", "BB_DUR_" ];
var SKIP_EXACT = {
engineVolCache_v1: 1
};
/* Design: The phone's small storage holds about five million characters. A copy of the open screen once took nearly all of them; from then on every
   other save failed, and a failed save of the last five games turned each pick into NO PLAY. So the copies below, which can be made or loaded again, stay
   small, make room for any save that does not fit, and are never brought back from the large storage. The caches may move to the large storage. What
   still does not fit is kept there and read from there, also after the next start. A full phone never costs a prediction. */
var COPIES = [ "BB_PWA_WORKSPACE_V2", "BB_PWA_CONTINUITY_V1", "BB_SP_LIST_CACHE_V2", "BB_LAST20_V1" ];
var CACHES = /^(BB_EURO_BOXSCORE_CACHE_V1|BB_SR_PERIODS_V1|BB_SPORTY_MATCHES|BB_LIVE_SNAPSHOTS|bb_engine_line_memory_v1|BB_ESPN_STANDINGS_HISTORY_V1_.*)$/, LARGE_KEY = "BB_DUR_LARGE_ONLY";
COPIES.forEach(function(k) {
SKIP_EXACT[k] = 1;
});
var TRIM_GAMES = 1500;
var ls = null;
try {
ls = window.localStorage;
ls.length;
} catch (_e) {
ls = null;
}
var origSet = null, origGet = null, origRem = null, origClear = null;
var st = {
hydrated: false,
idbOk: false,
persisted: null,
bigGames: 0,
bigQuarterGames: 0,
lsKeysMirrored: 0,
ledgerMirror: 0,
restored: [],
ledgerRecovered: 0,
lastBackup: 0,
lastFlushAt: 0,
error: ""
};
/* held: the keys whose value the large storage holds word for word */
var dirty = {}, early = {}, overflow = {}, held = {}, dirtyTimer = null, dirtyRetries = 0;
var bigMem = {}, bigPending = {}, bigIdbTimer = null, bigLsTimer = null, bigCountT = {}, bigDirty = {};
function qxInv(k) {
try {
if ((k === "BB_TEAM_RESULTS_V1" || k === "BB_QX_STORE_V1") && typeof bbQxIndexInvalidate === "function") bbQxIndexInvalidate();
} catch (_qxInv) {}
}
var ledgerQ = {}, ledgerTimer = null, metaQ = null, ledgerRetries = 0;
var dbP = null, hydrateP = null, hasOwn = Object.prototype.hasOwnProperty;
/* the unlock and the cloud key are never copied to the large storage */
var NO_COPY = /^(BB_LOCK_TOKEN(?!.*_LEN$)|BB_CLOUD_TOKEN|engineUnlock)/, TOMB_KEY = "BB_DUR_TOMBSTONES";
function tombs() { return parse(lsGet(TOMB_KEY)) || {}; }
function setTombs(o) { try { if (Object.keys(o).length) lsSet(TOMB_KEY, JSON.stringify(o)); else origRem.call(ls, TOMB_KEY); } catch (_e) {} }
function skipKey(k) {
if (SKIP_EXACT[k]) return true;
for (var i = 0; i < SKIP_PREFIX.length; i++) if (k.indexOf(SKIP_PREFIX[i]) === 0) return true;
return false;
}
function lsGet(k) {
try {
return origGet ? origGet.call(ls, k) : ls ? ls.getItem(k) : null;
} catch (_e) {
return null;
}
}
function lsSet(k, v) {
return origSet.call(ls, k, v);
}
function now() {
return Date.now();
}
function openDb() {
if (dbP) return dbP;
var myP = null, failedSync = false;
var p = new Promise(function(res) {
if (!window.indexedDB) {
res(null);
return;
}
var rq, done = false;
function fin(v) {
if (!done) {
done = true;
res(v);
}
}
