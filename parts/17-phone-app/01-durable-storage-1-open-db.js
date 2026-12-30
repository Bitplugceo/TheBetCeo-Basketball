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
   other save failed, and a failed save of the last ten games turned each pick into NO PLAY. So the copies below, which can be made or loaded again, stay
   small, make room for any save that does not fit, and are never brought back from the large storage. The caches may move to the large storage. What
   still does not fit is kept there and read from there, also after the next start. A full phone never costs a prediction. */
var COPIES = [ "BB_PWA_WORKSPACE_V2", "BB_PWA_CONTINUITY_V1", "BB_SP_LIST_CACHE_V2", "BB_LAST20_V1" ], SCREEN_CHARS = 2e5;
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
function fail() {
if (myP && dbP === myP) dbP = null;
fin(null);
}
try {
rq = indexedDB.open(DB_NAME, DB_VER);
} catch (_e) {
failedSync = true;
fin(null);
return;
}
var to = setTimeout(function() {
try {
if (rq && rq.result) rq.result.close();
} catch (_e) {}
fail();
}, 7e3);
rq.onupgradeneeded = function() {
var d = rq.result;
try {
if (!d.objectStoreNames.contains("ls")) d.createObjectStore("ls");
} catch (_e) {}
try {
if (!d.objectStoreNames.contains("ledger")) d.createObjectStore("ledger", {
keyPath: "id"
});
} catch (_e) {}
try {
if (!d.objectStoreNames.contains("meta")) d.createObjectStore("meta");
} catch (_e) {}
};
rq.onsuccess = function() {
clearTimeout(to);
var d = rq.result;
if (done) {
try {
d.close();
} catch (_e) {}
return;
}
d.onversionchange = function() {
try {
d.close();
} catch (_e) {}
if (dbP === myP) dbP = null;
};
d.onclose = function() {
if (dbP === myP) dbP = null;
};
st.idbOk = true;
if (st.error === "IndexedDB open failed") st.error = "";
fin(d);
};
rq.onerror = function() {
clearTimeout(to);
st.error = "IndexedDB open failed";
fail();
};
rq.onblocked = function() {
clearTimeout(to);
fail();
};
});
myP = p;
dbP = p;
if (failedSync) dbP = null;
return p;
}
/* Design: a phone closes this connection now and then; the next save opens it again. */
function tx(storeNames, mode, fn, again) {
return openDb().then(function(db) {
if (!db) return null;
return new Promise(function(res) {
var out = null, t;
try {
t = db.transaction(storeNames, mode);
} catch (_e) {
if (!again && _e && _e.name === "InvalidStateError") {
dbP = null;
res(tx(storeNames, mode, fn, true));
} else res(null);
return;
}
try {
out = fn(t);
} catch (_e) {
res(null);
return;
}
t.oncomplete = function() {
res(out === undefined ? true : out);
};
t.onerror = t.onabort = function() {
res(null);
};
});
});
}
function reqP(r) {
return new Promise(function(res) {
r.onsuccess = function() {
res(r.result);
};
r.onerror = function() {
res(null);
};
});
}
function note(k) {
if (skipKey(k) || BIG[k] || NO_COPY.test(k)) return;
dirty[k] = 1;
delete held[k];
if (!st.hydrated) early[k] = 1;
if (!dirtyTimer) dirtyTimer = setTimeout(function() {
dirtyTimer = null;
flushDirty();
}, 1500);
}
function currentVal(k) {
if (hasOwn.call(overflow, k)) return overflow[k];
return lsGet(k);
}
var dirtyFlushP = null, ledgerFlushP = null;
function flushDirty() {
if (dirtyFlushP) return dirtyFlushP.then(function(ok) { return ok && Object.keys(dirty).length ? flushDirty() : ok; });
dirtyFlushP = flushDirtyNow();
dirtyFlushP.then(function() { dirtyFlushP = null; }, function() { dirtyFlushP = null; });
return dirtyFlushP;
}
function flushDirtyNow() {
var keys = Object.keys(dirty);
if (!keys.length) return Promise.resolve(true);
dirty = {};
return tx([ "ls" ], "readwrite", function(t) {
var s = t.objectStore("ls");
keys.forEach(function(k) {
var v = currentVal(k);
if (v == null) s.delete(k); else s.put({
v: String(v),
t: now()
}, k);
});
}).then(function(ok) {
if (ok) {
st.lastFlushAt = now();
dirtyRetries = 0;
keys.forEach(function(k) {
if (!dirty[k]) held[k] = 1;
});
tellTabs(keys);
if (lsGet(TOMB_KEY)) { var tb = tombs(); keys.forEach(function(k) { if (!dirty[k]) delete tb[k]; }); setTombs(tb); }
if (!markLarge()) keys.some(function(k) {
if (!held[k] || !hasOwn.call(overflow, k)) return false;
try {
origRem.call(ls, k);
} catch (_e) {}
return markLarge();
});
} else {
keys.forEach(function(k) {
dirty[k] = 1;
delete held[k];
});
if (!dirtyTimer) dirtyTimer = setTimeout(function() {
dirtyTimer = null;
flushDirty();
}, Math.min(3e4, 1500 * ++dirtyRetries) + Math.floor(Math.random() * 250));
}
return !!ok;
});
}
/* the keys whose newest value stands in the large storage only: the next start takes it from there, not the older one here */
var settled = {};
/* another open tab wrote a newer value to the large storage: this tab goes on with that one, not with its own older copy */
var chan = null;
try {
if (typeof BroadcastChannel === "function") {
chan = new BroadcastChannel("bbDurable");
chan.onmessage = function(e) {
(e.data && Array.isArray(e.data.gone) ? e.data.gone : []).forEach(function(k) { if (hasOwn.call(overflow, k) && !dirty[k]) { delete overflow[k]; qxInv(k); } });
var ks = (e.data && Array.isArray(e.data.keys) ? e.data.keys : []).filter(function(k) { return !dirty[k] && !BIG[k] && !skipKey(k); });
if (!ks.length) return;
var got = {};
tx([ "ls" ], "readonly", function(t) {
var s = t.objectStore("ls");
ks.forEach(function(k) { var r = s.get(k); r.onsuccess = function() { if (r.result && typeof r.result.v === "string") got[k] = r.result.v; }; });
}).then(function() {
Object.keys(got).forEach(function(k) { if (dirty[k] || currentVal(k) === got[k]) return; overflow[k] = got[k]; qxInv(k); });
});
};
}
window.addEventListener("storage", function(e) { if (e.key && e.newValue != null && hasOwn.call(overflow, e.key) && !dirty[e.key]) { delete overflow[e.key]; qxInv(e.key); } });
} catch (_e) {}
function tellTabs(keys) {
try {
var n = { keys: keys.filter(function(k) { return hasOwn.call(overflow, k); }), gone: keys.filter(function(k) { return currentVal(k) == null; }) };
if (chan && n.keys.length + n.gone.length) chan.postMessage(n);
} catch (_e) {}
}
function markLarge() {
try {
var ks = Object.keys(overflow);
(parse(origGet.call(ls, LARGE_KEY)) || []).forEach(function(k) {
if (!settled[k] && ks.indexOf(k) < 0) ks.push(k);
});
if (ks.length) origSet.call(ls, LARGE_KEY, JSON.stringify(ks)); else if (origGet.call(ls, LARGE_KEY) != null) origRem.call(ls, LARGE_KEY);
return true;
} catch (_e) {
return false;
}
}
