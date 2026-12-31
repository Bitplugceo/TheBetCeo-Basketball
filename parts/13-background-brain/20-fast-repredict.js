/* PART of index.html. */
/* Design: A saved prediction is used only after a separate clean page reproduced it. */
(function bbFastRepredictInstall() {
"use strict";
var VERSION = "BB-FAST-REPREDICT-V2";
var MAX_AGE_MS = 18 * 3600e3;
var NEAR_MS = 3 * 3600e3;
/* one value, one game packed, and the league games that travel with it */
var MAX_BYTES = 2000000;
var MAX_PACKED = 600000;
var MAX_STORE_GAMES = 1500;
var MARKET_RE = /Market$|^hcpMarket$|^mlMarket/;
var SKIP_WINDOW_RE = /^__(bbAbsence|bbAL|bbShadow|bbWorkerBudget|bbFixtureFetchP|bbFetchBusy|lastRun|bbRunSeq|bbMatchGen|espnCoreFetchGen|engineRunInProgress|bbRunQueuedForFetch|bbLastRunTiming|bbRecon|bbLiveFeed|bbDeferredAlerts|bbFast|bbArchive|bbVault|bbEv|bbPack|bbTracker|bbDirector|bbDebug|bbBoot|bbQxParseMemo|bbEuroBoxscoreQueue|bbCtxCarryUsedFor|bbReady|bbSp|bbEngineErrorNotes|bbStoreMemo|bbErrNotes|bbLastInteract|bbStatsWarm|bbRunWatchdog|bbTeamMemoryRun|bbBlankPending|abortSignal|bbSlatePrefetchBusy|bbDbg|bbQxDurableReadScheduled|bbQxVer|bbLegacyLedgerRevision|bbMarketIntegrity|engineInvariant)/;

function fieldEls() {
  var out = [];
  document.querySelectorAll("input[id], textarea[id], select[id]").forEach(function (el) {
    var id = el.id;
    if (!id || MARKET_RE.test(id) || id === "leagueSelect" || id === "fixtureSelect") return;
    if (/^[ab][A-Z0-9]/.test(id) || /H2H/i.test(id) || id === "teamAName" || id === "teamBName") out.push(el);
  });
  return out;
}
function marketEls() {
  var out = [];
  document.querySelectorAll("input[id], select[id]").forEach(function (el) { if (MARKET_RE.test(el.id)) out.push(el); });
  return out;
}
function jclone(v, cap) {
  try { var s = JSON.stringify(v); if (s === undefined || s.length > (cap || MAX_BYTES)) return undefined; return JSON.parse(s); } catch (_e) { return undefined; }
}
function jsonOf(v) { try { var s = JSON.stringify(v); return s === undefined ? null : s; } catch (_e) { return null; } }
/* Design: only plain values can be saved. A Map, a Set or a promise comes back as an empty {}, and the first fetch of statistics after that failed on it. */
function plainOf(v) {
  try { return JSON.stringify(v, function (k, x) { var o = this[k]; if (o && typeof o === "object" && !Array.isArray(o)) { var t = Object.getPrototypeOf(o); if (t !== Object.prototype && t !== null) throw new Error("not plain"); } return x; }); } catch (_e) { return null; }
}
function baseline() {
  var b = {};
  Object.keys(window).forEach(function (k) {
    if (!/^__/.test(k) || SKIP_WINDOW_RE.test(k)) return;
    var v; try { v = window[k]; } catch (_e) { return; }
    if (typeof v === "function") return;
    var s = jsonOf(v); if (s !== null && s.length <= MAX_BYTES) b[k] = s;
  });
  return b;
}
/* the finished games the quarter statistics of this fixture come from: both teams' own first, then those of their opponents, then the newest others of the same competition */
function storeSlice() {
  try {
    var idx = bbQxIndex(), cur = bbQxCurrentCompetitionIdentity(), ids = bbQxTeamIds() || {}, own = {}, near = {}, rows = [];
    [ids.A, ids.B].forEach(function (c) { if (c) own[String(c)] = 1; });
    Object.keys(idx.games || {}).forEach(function (k) { var g = idx.games[k]; if (!g) return; var o = own[g.hKey] || own[g.aKey]; if (!o && !bbQxSameComp(g, cur)) return; if (o) near[g.hKey] = near[g.aKey] = 1; rows.push([k, g, o ? 2 : 0]); });
    rows.forEach(function (x) { if (!x[2] && (near[x[1].hKey] || near[x[1].aKey])) x[2] = 1; });
    rows.sort(function (x, y) { return y[2] - x[2] || (Number(y[1].t) || 0) - (Number(x[1].t) || 0) || (x[0] < y[0] ? -1 : 1); });
    var games = {}, teams = {};
    rows.slice(0, MAX_STORE_GAMES).forEach(function (r) { games[r[0]] = r[1]; [r[1].hKey, r[1].aKey].forEach(function (c) { if (idx.teams[c] != null) teams[c] = idx.teams[c]; }); });
    return JSON.parse(JSON.stringify({ games: games, teams: teams }));
  } catch (_e) { return null; }
}
var pinOf = null;
function chosen() { try { var o = getSelectedFixtureOption(); return String(o && o.value || ""); } catch (_e) { return ""; } }
function pin(store, eventId, own) {
  pinOf = null; if (!store || !store.games || !eventId) return;
  var by = {}; Object.keys(store.games).forEach(function (k) { var g = store.games[k]; if (!g.fr) { var sk = bbSeasonKeyOf(g); (by[sk] = by[sk] || []).push(g); } });
  pinOf = { event: String(eventId), own: own || null, index: { games: store.games, bySeason: by, teams: store.teams || {} } };
}
function pinned() { return pinOf && pinOf.event === chosen() ? pinOf.index : null; }
function own(lk) { return pinOf && pinOf.own && pinOf.own.league === lk && pinOf.event === chosen() ? pinOf.own : null; }
function signature(picks) {
  /* the markets of shared/more-markets.js also stand on numbers the server renews every hour; all others prove the inputs */
  var list = (Array.isArray(picks) ? picks : []).filter(function (p) { return !(p && p.isMore); });
  function r(x, d) { var n = Number(x); return isFinite(n) ? Math.round(n * Math.pow(10, d)) / Math.pow(10, d) : null; }
  return list.map(function (p) {
    p = p || {};
    return [String(p.name || p.market || ""), String(p.pick || ""), r(p.displayLineUsed != null ? p.displayLineUsed : p.line, 2), r(p.projection != null ? p.projection : p.baseProjection, 3), r(p.displayEdge != null ? p.displayEdge : p.edge, 3), String(p.grade || p.tier || "")];
  }).sort(function (a, b) { a = JSON.stringify(a); b = JSON.stringify(b); return a < b ? -1 : a > b ? 1 : 0; });
}
