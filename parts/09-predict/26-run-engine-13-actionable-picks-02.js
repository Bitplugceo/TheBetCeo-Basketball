/* PART of index.html. Inside bbRunEngineImpl, piece 13 of 14. */
const persistedCount = persistableTrackedPicks.length - missingTracked.length - archivedOnlyBlocked.length;
engineDebug("tracker persistence coverage verification", {
expectedActionable: persistableTrackedPicks.length,
persistedActionable: persistedCount,
missingActionableIds: missingTracked.map(p => makeTrackerActiveMergeKey(p) || makeTrackedSignature(p)),
nonPersistablePayloads: trackedToSave.length - persistableTrackedPicks.length
});
if (archivedOnlyBlocked.length) {
const blockedSummary = archivedOnlyBlocked.map(p => `${p.marketKey || "unknown"}:${p.eventId || "no-event"}:${p.line ?? "no-line"}`).join(", ");
engineDebug(`tracker save failed: ${archivedOnlyBlocked.length} predicted pick(s) did not appear on the Tracked Picks page because an already-archived pick shares the exact same event/market/line: ${blockedSummary}`);
}
if (missingTracked.length) {
const missingSummary = missingTracked.map(p => `${p.marketKey || "unknown"}:${p.eventId || "no-event"}:${p.line ?? "no-line"}`).join(", ");
engineDebug(`Tracker persistence coverage WARNING: ${missingTracked.length}/${persistableTrackedPicks.length} actionable predictions missing after verified save. ${missingSummary}`);
try {
setStatusText("⚠ Prediction shown, but " + missingTracked.length + " pick(s) were not saved to the tracker — see Debug", "err");
} catch (_st) {}
}
engineDebug("tracked picks durably saved", {
persistableTrackedPicks: persistableTrackedPicks.length,
persistedCoverage: `${persistedCount}/${persistableTrackedPicks.length}`,
nonPersistablePayloads: trackedToSave.length - persistableTrackedPicks.length,
trackerStateAfterSave: getTrackerStateDebugScore(g_trackerState)
});
return {
expected: persistableTrackedPicks.length,
persistedCount: persistedCount,
missingCount: missingTracked.length + archivedOnlyBlocked.length
};
};
window.__bbTrackerPersistStatus = {
state: "pending",
queuedAtMs: Date.now(),
runId: _bbRunId,
pickCount: persistableTrackedPicks.length,
savedCount: 0,
error: null
};
const _persistWithRetry = async () => {
try {
return await _persistTask();
} catch (_firstPersistError) {
if (_firstPersistError && _firstPersistError.retrySafe === false) throw _firstPersistError;
engineDebug("tracker persistence attempt 1 failed; retrying once", String(_firstPersistError && _firstPersistError.message || _firstPersistError));
await new Promise(resolve => setTimeout(resolve, 1500));
return await _persistTask();
}
};
window.__bbTrackerPersistQueue = Promise.resolve(window.__bbTrackerPersistQueue).catch(() => null).then(_persistWithRetry).then(coverage => {
if (window.__bbTrackerPersistStatus && window.__bbTrackerPersistStatus.runId === _bbRunId) {
window.__bbTrackerPersistStatus.state = coverage && coverage.missingCount === 0 ? "verified" : "partial";
window.__bbTrackerPersistStatus.savedAtMs = Date.now();
window.__bbTrackerPersistStatus.savedCount = coverage ? coverage.persistedCount : 0;
window.__bbTrackerPersistStatus.missingCount = coverage ? coverage.missingCount : persistableTrackedPicks.length;
if (coverage && coverage.missingCount > 0) {
try {
setStatusText("⚠ Prediction shown, but " + coverage.missingCount + " pick(s) were not saved to the tracker — see Debug", "err");
} catch (_coverageStatusError) {}
}
}
}).catch(e => {
const _persistMsg = String(e && e.message || e);
if (window.__bbTrackerPersistStatus && window.__bbTrackerPersistStatus.runId === _bbRunId) {
const _persistTimedOut = !!(e && e.retrySafe === false);
window.__bbTrackerPersistStatus.state = _persistTimedOut ? "unconfirmed" : "failed";
window.__bbTrackerPersistStatus.error = _persistMsg;
window.__bbTrackerPersistStatus.failedAtMs = Date.now();
