/* PART of index.html. */
const reconciled = reconcileTrackerBucketConflicts(AppState.tracker.state.activePicks, AppState.tracker.state.archivedPicks);
AppState.tracker.state.activePicks = reconciled.activePicks;
AppState.tracker.state.archivedPicks = reconciled.archivedPicks;
if (normalizedStatus !== "pending") try { bbRecordSettledResults([ updatedPick ]); } catch (_ml) {}
if (normalizedStatus === "pending") try { bbForgetSettledResult(updatedPick); } catch (_ml2) {}
rebuildTrackerStats();
renderTrackedPicks();
trackerDebug("manual settle applied", {
league: touchedPick?.league || "",
eventId: touchedPick?.eventId || "",
market: touchedPick?.marketKey || "",
result: normalizedStatus,
line: touchedPick?.line,
retentionHours: TRACKER_SETTLED_VISIBLE_MS / (60 * 60 * 1e3),
bucket: "active_until_10h_after_settlement"
});
try {
clearTrackerFollowupRefresh();
if (g_trackerSaveTimer) {
clearTimeout(g_trackerSaveTimer);
g_trackerSaveTimer = null;
}
g_trackerSaveVersion = Math.max(g_trackerSaveVersion + 1, g_trackerPersistedVersion + 1);
} catch (_sv) {}
flushTrackerSave().then(() => renderTrackedPicks()).catch(err => {
console.error("[BB Engine] manual settle background sync failed", err);
trackerDebug("manual settle background sync failed — retry scheduled", {
result: normalizedStatus,
error: String(err?.message || err)
});
try {
scheduleTrackerSave(3e3);
} catch (_rs) {}
});
const _bbIdle = fn => typeof window.requestIdleCallback === "function" ? window.requestIdleCallback(fn, {
timeout: 3e3
}) : setTimeout(fn, 300);
if ([ "win", "loss", "push" ].includes(normalizedStatus) && updatedPick.snapshot) {
try {
_bbIdle(async () => {
try {
const _oosResult2 = runOutOfSampleValidation(updatedPick.league);
if (_oosResult2) {
persistOutOfSampleValidationResult(updatedPick.league, _oosResult2);
engineDebug("Out-of-sample validation result", _oosResult2);
}
if (typeof isTrackerConfigsView === "function" && isTrackerConfigsView()) renderConfigsPanel();
} catch (err) {
engineDebug("Retrospective analysis error", err.message);
}
});
} catch (_retroErr) {
engineDebug("Retrospective analysis outer error", {
error: _retroErr?.message || String(_retroErr)
});
}
}
return true;
}
