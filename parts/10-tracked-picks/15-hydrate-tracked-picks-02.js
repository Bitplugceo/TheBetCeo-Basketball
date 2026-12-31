/* PART of index.html. */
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
