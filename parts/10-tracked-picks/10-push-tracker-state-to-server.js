/* PART of index.html. */
async function pushTrackerStateToServer(state, isExit = false) {
/* an empty tracker is sent only for the deletions that wait, never the old way */
const _empty = isTrackerStateMeaningfullyEmpty(state);
if (_empty && !bbTk3ReadDeleteQueue().length) return {
ok: true
};
renderTrackerAnalytics();
try {
if (g_bbTk3Mode !== "legacy") {
if (!g_bbTk3Mode && !isExit) await bbTk3DetectMode();
if (!g_bbTk3Mode && !isExit) throw new Error("fetch of the server's list of picks failed");
if (g_bbTk3Mode === "v3") {
if (!g_bbTk3Cache && !isExit) await bbTk3FetchServerState(state);
const _t3 = await bbTk3PushDelta(state, isExit);
if (_t3) {
if (_t3.ok) {
g_trackerSaveFailureCount = 0;
bbSetTrackerSyncError(null);
if (_t3.retryNeeded) g_bbSyncRetryNeeded = true;
g_trackerPersistedVersion = state.vId || g_trackerSaveVersion;
}
return _t3;
}
}
}
if (isExit && g_bbTk3Mode !== "legacy") {
g_bbSyncRetryNeeded = true;
return {
ok: false,
skipped: true
};
}
if (_empty) return {
ok: false,
skipped: true
};
let stateToPush = state;
const rawSize = (() => {
try {
return JSON.stringify(state).length;
} catch (e) {
return 999999;
}
})();
const _lean = p => {
const rest = Object.assign({}, p);
delete rest.diagnostics;
return rest;
};
if (isExit) {
const KEEPALIVE_BUDGET_BYTES = 6e4;
const _byteLen = o => {
try {
return (new TextEncoder).encode(JSON.stringify(o)).byteLength;
} catch (_e) {
return 999999;
}
};
stateToPush = {
...state,
activePicks: (state.activePicks || []).map(_lean),
archivedPicks: []
};
if (_byteLen(stateToPush) > KEEPALIVE_BUDGET_BYTES) {
stateToPush = {
...stateToPush,
activePicks: []
};
g_bbSyncRetryNeeded = true;
if (_byteLen(stateToPush) > KEEPALIVE_BUDGET_BYTES) {
const _allDel = (stateToPush.deletedSignatures || []).slice();
let lo = 0, hi = _allDel.length, fit = 0;
while (lo < hi) {
const mid = lo + hi + 1 >> 1;
stateToPush.deletedSignatures = _allDel.slice(_allDel.length - mid);
if (_byteLen(stateToPush) <= KEEPALIVE_BUDGET_BYTES) {
fit = mid;
lo = mid;
} else hi = mid - 1;
}
stateToPush.deletedSignatures = _allDel.slice(_allDel.length - fit);
if (fit < _allDel.length) g_bbSyncRetryNeeded = true;
}
}
g_trackerServerArchiveStripped = (state.archivedPicks || []).length > 0;
} else {
stateToPush = rawSize > 6e4 ? {
...state,
activePicks: (state.activePicks || []).map(_lean),
archivedPicks: (state.archivedPicks || []).map(_lean)
} : state;
g_trackerServerArchiveStripped = false;
}
stateToPush = {
...stateToPush,
activePicks: (stateToPush.activePicks || []).filter(p => !bbIsPermaDeletedPick(p)),
archivedPicks: (stateToPush.archivedPicks || []).filter(p => !bbIsPermaDeletedPick(p)),
deletedSignatures: (Array.isArray(stateToPush.deletedSignatures) ? stateToPush.deletedSignatures : []).filter(k => !BB_PERMA_DELETED_PICK_IDS.has(String(k)))
};
