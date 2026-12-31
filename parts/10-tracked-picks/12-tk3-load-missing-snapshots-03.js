/* PART of index.html. */
function bbTk3ServerIndex(only) {
const idx = new Map;
const cache = g_bbTk3Cache;
if (!cache) return idx;
for (const id in cache.chunks) {
if (only !== undefined && id !== only) continue;
const c = cache.chunks[id];
let memo = g_bbTk3HashMemo.get(id);
if (!memo || memo.rev !== c.rev || memo.n !== c.picks.length) {
const map = new Map;
c.picks.forEach(p => map.set(bbTk3Key(p), {
hash: bbTk3PickHash(p),
hasSnap: !!p._hasSnap,
chunk: id
}));
memo = {
rev: c.rev,
n: c.picks.length,
map: map
};
g_bbTk3HashMemo.set(id, memo);
}
memo.map.forEach((v, k) => idx.set(k, v));
}
return idx;
}
function bbTk3ApplyAccepted(cache, lean, hadSnap) {
const key = bbTk3Key(lean);
const day = bbTk3Day(lean);
[ "a:" + day, "r:" + day ].forEach(id => {
g_bbTk3HashMemo.delete(id);
const c = cache.chunks[id];
if (c) c.picks = c.picks.filter(p => bbTk3Key(p) !== key);
});
const id = (bbTk3IsSettled(lean) ? "r:" : "a:") + day;
if (!cache.chunks[id]) cache.chunks[id] = {
rev: 0,
picks: []
};
cache.chunks[id].picks.push(hadSnap ? {
...lean,
_hasSnap: true
} : lean);
}
window.primeTrackerStateForRun = async function primeTrackerStateForRun() {
let localState = window.__bbTrackerHydratedState || await (window.__bbTrackerHydrationPromise || bbStartTrackerHydrationBackground());
window.__bbTrackerHydratedState = null;
try {
const _liveNow = AppState.tracker.state;
/* Design: the copy from the storage is joined once; every later opening shows the picks that are already here. */
if (localState && localState === window.__bbTrackerJoinedState && _liveNow && !isTrackerStateMeaningfullyEmpty(_liveNow)) localState = null;
if (localState) window.__bbTrackerJoinedState = localState;
if (localState && _liveNow && !isTrackerStateMeaningfullyEmpty(_liveNow)) {
/* Design: joining and taking over are two pieces of work. A pick that was saved, settled or deleted between them is joined again, so it can not get lost. */
const _disk = localState, _look = bbTrackerLook().look;
localState = mergeTrackerStates(_liveNow, _disk);
if (window.bbBreath) await window.bbBreath();
if (AppState.tracker.state !== _liveNow || bbTrackerLook().look !== _look) localState = mergeTrackerStates(AppState.tracker.state, _disk);
} else if (!localState && _liveNow && !isTrackerStateMeaningfullyEmpty(_liveNow)) {
localState = _liveNow;
}
} catch (_pm) {
engineDebug("primeTrackerStateForRun: live/disk merge failed", {
error: _pm?.message || String(_pm)
});
}
if (localState) {
normalizeTrackerState(localState);
} else {
g_trackerState = createEmptyTrackerState();
rebuildTrackerDerivedState();
}
renderTrackedPicks();
await hydrateTrackedPicks(true);
g_trackerSaveFailureCount = 0;
};
function clearTrackerFollowupRefresh() {
if (g_trackerFollowupTimer) {
clearTimeout(g_trackerFollowupTimer);
g_trackerFollowupTimer = null;
}
}
function queueTrackerFollowupRefresh(delayMs = 1200) {
clearTrackerFollowupRefresh();
g_trackerFollowupTimer = setTimeout(() => {
g_trackerFollowupTimer = null;
throttledRefreshBackground(true);
}, delayMs);
}
function throttledRefreshBackground(force = false) {
const now = Date.now();
if (!force && now - _lastBackgroundSync < BACKGROUND_SYNC_THROTTLE_MS) return;
_lastBackgroundSync = now;
refreshTrackerInBackground(force);
}
