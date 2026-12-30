/* PART of index.html. */
async function hydrateTrackedPicks(force = false) {
if (g_trackerHydratePromise && !force) return g_trackerHydratePromise;
if (g_trackerHydratePromise && force) {
await Promise.race([ g_trackerHydratePromise.catch(() => {}), new Promise(r => setTimeout(r, 25e3)) ]);
}
g_bbHydrateMiss = false;
const myGen = ++g_trackerHydrateGen;
const myPromise = g_trackerHydratePromise = (async () => {
trackerDebug("hydrate start", {
force: force,
key: getTrackerUserKey()
});
/* Design: When the server has nothing newer than what is on this page, nothing is read, merged or saved again. */
if (g_bbTk3Mode === "v3" && g_bbTk3MergedRev !== null && !isTrackerStateMeaningfullyEmpty(AppState.tracker.state)) {
const _m = await bbTk3Serialize(() => bbTk3GetManifest()).catch(() => null);
if (!_m) g_bbHydrateMiss = true;
if (!_m || _m.rev === g_bbTk3MergedRev) return g_trackerState;
}
const _fromStart = window.__bbTrackerHydratedState; /* read at the start of the page, so older than what is read now */
let localState = await loadTrackerStateFromLocal() || createEmptyTrackerState();
try {
const _liveNow = AppState.tracker.state;
if (_liveNow && !isTrackerStateMeaningfullyEmpty(_liveNow)) {
localState = mergeTrackerStates(_liveNow, localState);
}
} catch (_mergeLiveErr) {
engineDebug("hydrate: live/disk merge failed", {
error: _mergeLiveErr?.message || String(_mergeLiveErr)
});
}
localState = await bbTk3SeedFromCacheIfEmpty(localState);
const hadLocalState = !!localState && (Array.isArray(localState.activePicks) && localState.activePicks.length > 0 || Array.isArray(localState.archivedPicks) && localState.archivedPicks.length > 0);
if (localState) {
normalizeTrackerState(localState);
trackerDebug("hydrate local state found", {
active: getTrackerActivePickCount(localState),
archived: getTrackerArchivedPickCount(localState),
pending: getPendingActivePickCount(localState),
settled: Number(localState?.stats?.settled || 0)
});
} else {
trackerDebug("hydrate local state empty", {
key: getTrackerUserKey()
});
}
try {
let _t3 = null;
try {
_t3 = await bbTk3FetchServerState(localState);
} catch (_t3e) {
trackerDebug("tk3 sync failed — using local state", {
error: String(_t3e && _t3e.message || _t3e)
});
_t3 = {
res: {
ok: false,
status: 0
},
data: null
};
}
const {res: res, data: data} = _t3 || await fetchTrackerJson(TRACKER_API_URL, {
method: "GET",
mode: "cors",
credentials: "omit",
cache: "no-store",
headers: getTrackerHeaders(false)
});
if (!res.ok) {
g_bbHydrateMiss = true;
trackerDebug("Server unavailable — using local state", {
status: res.status
});
return localState;
}
if (!data?.state) {
trackerDebug("No server state — using local"); g_bbHydrateGood = true;
return localState;
}
const serverState = data.state || {};
const _scores = { local: getTrackerStateDebugScore(localState || {}) };
if (window.bbBreath) await window.bbBreath();
_scores.server = getTrackerStateDebugScore(serverState || {});
engineDebug("hydrate state snapshot", _scores);
if (window.bbBreath) await window.bbBreath();
if (myGen !== g_trackerHydrateGen) {
trackerDebug("hydrate superseded by a newer run — skipping state commit", {
gen: myGen,
latest: g_trackerHydrateGen
});
return g_trackerState;
}
trackerDebug("hydrate server state loaded", {
active: getTrackerActivePickCount(serverState),
archived: getTrackerArchivedPickCount(serverState),
pending: getPendingActivePickCount(serverState),
settled: Number(serverState?.stats?.settled || 0)
});
const serverHasState = Array.isArray(serverState.activePicks) && serverState.activePicks.length > 0 || Array.isArray(serverState.archivedPicks) && serverState.archivedPicks.length > 0;
if (hadLocalState && !serverHasState) {
g_bbHydrateGood = true;
await forceTrackerSaveNow();
return g_trackerState;
}
const mergedState = mergeTrackerStates(AppState.tracker.state && !isTrackerStateMeaningfullyEmpty(AppState.tracker.state) ? AppState.tracker.state : localState || {}, serverState);
normalizeTrackerState(mergedState);
if (_fromStart && !g_trackerReadUnsure) window.__bbTrackerJoinedState = _fromStart;
if (_t3 && g_bbTk3Mode === "v3" && g_bbTk3Manifest) g_bbTk3MergedRev = g_bbTk3Manifest.rev;
const _bbRepair = bbTrackerRepairSweep();
await saveTrackerStateToLocal();
trackerDebug("hydrate merged state", {
active: getTrackerActivePickCount(mergedState),
archived: getTrackerArchivedPickCount(mergedState),
pending: getPendingActivePickCount(mergedState),
settled: Number(mergedState?.stats?.settled || 0)
});
const localPendingActive = getPendingActivePickCount(localState);
const serverPendingActive = getPendingActivePickCount(serverState);
const mergedPendingActive = getPendingActivePickCount(mergedState);
const serverActiveCount = getTrackerActivePickCount(serverState);
const mergedActiveCount = getTrackerActivePickCount(mergedState);
const localArchivedCount = getTrackerArchivedPickCount(localState);
const serverArchivedCount = getTrackerArchivedPickCount(serverState);
const mergedArchivedCount = getTrackerArchivedPickCount(mergedState);
const localSettledCount = Number(localState?.stats?.settled || 0);
const serverSettledCount = Number(serverState?.stats?.settled || 0);
const mergedSettledCount = Number(mergedState?.stats?.settled || 0);
const localWins = Number(localState?.stats?.wins || 0);
const serverWins = Number(serverState?.stats?.wins || 0);
const mergedWins = Number(mergedState?.stats?.wins || 0);
const localLosses = Number(localState?.stats?.losses || 0);
const serverLosses = Number(serverState?.stats?.losses || 0);
const mergedLosses = Number(mergedState?.stats?.losses || 0);
const localPushes = Number(localState?.stats?.pushes || 0);
const serverPushes = Number(serverState?.stats?.pushes || 0);
const mergedPushes = Number(mergedState?.stats?.pushes || 0);
const pickChanged = !g_trackerServerArchiveStripped && serverHasState && bbTrackerStateCanonStamp(mergedState) !== bbTrackerStateCanonStamp(serverState);
const shouldPushMerged = pickChanged || !!(_bbRepair && _bbRepair.changed) || mergedPendingActive < serverPendingActive || localPendingActive < serverPendingActive || mergedActiveCount > serverActiveCount || !g_trackerServerArchiveStripped && localArchivedCount > serverArchivedCount || !g_trackerServerArchiveStripped && mergedArchivedCount > serverArchivedCount || localSettledCount > serverSettledCount || mergedSettledCount > serverSettledCount || localWins > serverWins || mergedWins > serverWins || localLosses > serverLosses || mergedLosses > serverLosses || localPushes > serverPushes || mergedPushes > serverPushes || hadLocalState && !serverHasState;
if (shouldPushMerged) {
try {
g_trackerState.updatedAt = (new Date).toISOString();
const pushed = await pushTrackerStateToServer(bbTrackerStateCopy(g_trackerState));
if (pushed?.ok && pushed?.state) {
const hydrateMerged = mergeTrackerStates(AppState.tracker.state, pushed.state);
normalizeTrackerState(hydrateMerged);
await saveTrackerStateToLocal();
}
} catch (pushErr) {
console.error("[BB Engine] hydrateTrackedPicks merge push failed", pushErr);
}
}
g_bbHydrateGood = true;
return g_trackerState;
} catch (err) {
g_bbHydrateMiss = true;
console.error("[BB Engine] hydrateTrackedPicks failed", err);
if (hadLocalState) {
return g_trackerState;
}
const emptyState = createEmptyTrackerState();
if (myGen === g_trackerHydrateGen) g_trackerState = emptyState;
return emptyState;
} finally {
archiveExpiredTrackedPicks();
bbTrackerRepairSweep();
renderTrackedPicks();
if (g_trackerHydratePromise === myPromise) g_trackerHydratePromise = null;
}
})();
myPromise.catch(() => { if (g_trackerHydratePromise === myPromise) g_trackerHydratePromise = null; });
return g_trackerHydratePromise;
}
function createEmptyTrackerState() {
return {
vId: 1,
sId: window.__BETCEO_SESSION_ID,
activePicks: [],
archivedPicks: [],
deletedSignatures: [],
lifetimeLedger: bbTrackerLedgerEmpty("fresh"),
stats: {
total: 0,
settled: 0,
wins: 0,
losses: 0,
pushes: 0
},
updatedAt: (new Date).toISOString()
};
}
function getPendingActivePickCount(state) {
const active = Array.isArray(state?.activePicks) ? state.activePicks : [];
const now = Date.now();
return active.filter(p => {
const statusCategory = typeof bbTrackerStatusCategory === "function" ? bbTrackerStatusCategory(p) : !p?.resultStatus || String(p.resultStatus).toLowerCase() === "pending" ? "pending" : "unknown";
const gameTs = safeParseDate(p?.eventDate || p?.createdAt);
const isTooOld = gameTs > 0 && now - gameTs > 48 * 60 * 60 * 1e3;
return statusCategory === "pending" && !isTooOld;
}).length;
}
/* an open pick that became NO PLAY waits for nothing */
function bbOpenPickCount() {
return (Array.isArray(g_trackerState?.activePicks) ? g_trackerState.activePicks : []).filter(p => p && p.nowOff !== true).length;
}
function getTrackerActivePickCount(state) {
return Array.isArray(state?.activePicks) ? state.activePicks.length : 0;
}
function getTrackerArchivedPickCount(state) {
return Array.isArray(state?.archivedPicks) ? state.archivedPicks.length : 0;
}
function getTrackerPickStamp(pick) {
  return safeParseDate(pick?.settledAt) || safeParseDate(pick?.createdAt) || safeParseDate(pick?.eventDate) || 0;
}
/* a pick keeps its name when it moves with the bookmaker's line: the first line names it */
function trackedLineSegment(pick) {
  const l = pick == null ? null : bbStrictFinite(pick.openLine) ? pick.openLine : pick.line; /* an empty line is no line, not line 0 */
  if (bbStrictFinite(l)) return String(Number(l));
  return "noline";
}
/* Design: The merge key is worked out once per set of identity fields. */
const g_bbMergeKeyMemo = new Map;
function makeTrackerActiveMergeKey(pick) {
const p = pick || {};
const stamp = [ p.league, p.eventId, p.gameId, p.fixtureId, p.sportyEventId, p.homeTeam, p.teamAName, p.teamA, p.awayTeam, p.teamBName, p.teamB, p.eventDate, p.startTime, p.kickoffTime, p.scheduledAt, p.id, p.pickId, p.signature, p.createdAt, p.createdAt ? "" : p.updatedAt, p.marketKey, p.side, trackedLineSegment(p) ].join("\u0001");
const known = p.createdAt ? g_bbMergeKeyMemo.get(stamp) : undefined;
if (known !== undefined) return known;
const key = bbTrackerBuildMergeKey(p);
if (g_bbMergeKeyMemo.size > 12e3) g_bbMergeKeyMemo.clear();
if (p.createdAt) g_bbMergeKeyMemo.set(stamp, key);
return key;
}
function bbTrackerBuildMergeKey(pick = {}) {
const safe = ensureTrackedPickKeys(pick);
return [ typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(safe.league || "") : String(safe.league || "").toLowerCase().trim(), String(String(safe.eventId || "").replace(/^sr:match:(?=\d+$)/, "") || function() {
const named = (...l) => l.find(v => v && v !== "—") || "";
const names = [ named(safe.homeTeam, safe.teamAName, safe.teamA), named(safe.awayTeam, safe.teamBName, safe.teamB) ].map(v => typeof bbNormTeam === "function" ? bbNormTeam(v).join(" ") : String(v).toLowerCase().trim()).filter(Boolean).sort();
const when = safe.eventDate || safe.startTime || safe.kickoffTime || safe.scheduledAt || "";
const whenText = String(when || "").trim();
const hasKickoffPrecision = /^(?:19|20)\d{2}-\d{2}-\d{2}[T ]\d{2}:\d{2}/.test(whenText) || /^\d{10,13}$/.test(whenText);
const parsed = hasKickoffPrecision ? typeof bbParseEventTimeMs === "function" ? bbParseEventTimeMs(when) : Date.parse(whenText) : NaN;
if (names.length === 2 && Number.isFinite(parsed)) return "nf:" + names.join("~") + ":" + parsed;
const hasNamedFixture = names.length === 2;
const generatedSignature = makeTrackedSignature(safe);
const suppliedIdentity = safe.id || (safe.pickId && safe.pickId !== generatedSignature ? safe.pickId : null) || (safe.signature && safe.signature !== generatedSignature ? safe.signature : null);
let fallbackIdentity = suppliedIdentity;
if (!fallbackIdentity && hasNamedFixture) {
fallbackIdentity = generatedSignature + ":created:" + String(safe.createdAt || safe.updatedAt || "unknown");
}
if (!fallbackIdentity) {
fallbackIdentity = "unidentified-created:" + String(safe.createdAt || safe.updatedAt || "unknown") + ":" + String(safe.marketKey || "") + ":" + String(safe.side || "") + ":" + trackedLineSegment(safe);
}
return "nf-pick:" + String(fallbackIdentity);
}()), String(safe.marketKey || ""), String(safe.side || "").toLowerCase(), trackedLineSegment(safe) ].join("|");
}
function collectTrackedPickKeys(pick, extra) {
const keys = [];
const add = s => {
if (s) keys.push(String(s));
};
add(extra);
if (pick) {
add(typeof makeTrackedSignature === "function" ? makeTrackedSignature(pick) : "");
add(typeof makeTrackerActiveMergeKey === "function" ? makeTrackerActiveMergeKey(pick) : "");
add(pick.signature);
add(pick.pickId);
}
return [ ...new Set(keys) ];
}
function findTrackedPickBySignature(signature) {
const want = String(signature || "");
if (!want) return null;
const pools = [ AppState?.tracker?.state?.activePicks, AppState?.tracker?.state?.archivedPicks, typeof g_trackerState !== "undefined" ? g_trackerState.activePicks : null, typeof g_trackerState !== "undefined" ? g_trackerState.archivedPicks : null ];
for (const arr of pools) {
if (!Array.isArray(arr)) continue;
const hit = arr.find(p => collectTrackedPickKeys(p).includes(want));
if (hit) return hit;
}
return null;
}
