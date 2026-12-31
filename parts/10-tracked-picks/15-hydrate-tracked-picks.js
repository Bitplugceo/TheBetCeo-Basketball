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
