/* PART of index.html. Inside bbRunEngineImpl, piece 13 of 14. */
const _persistWarning = _persistTimedOut ? "⚠ Prediction shown, but the tracker save timed out; completion could not be confirmed — see Debug" : "⚠ Prediction shown, but the tracker save failed — see Debug";
try {
setStatusText(_persistWarning, "err");
} catch (_st) {}
}
engineDebug("background tracker persistence failed", _persistMsg);
});
} else if (window.__bbShadowRun === true) {
window.__bbTrackerPersistStatus = {
state: "shadow_run_not_tracked",
queuedAtMs: Date.now(),
runId: _bbRunId,
pickCount: _bbTrackablePicks.length,
savedCount: 0,
error: null
};
engineDebug("shadow run: tracker not written; picks kept for import", {
shadowAutoPicks: _bbTrackablePicks.length,
actionablePicks: actionablePicks.length
});
} else if (window.__bbViewRun === true) {
window.__bbTrackerPersistStatus = { state: "shown_only", queuedAtMs: Date.now(), runId: _bbRunId, pickCount: 0, savedCount: 0, error: null };
} else if (actionablePicks.length) {
window.__bbTrackerPersistStatus = {
state: "not_queued",
queuedAtMs: Date.now(),
runId: _bbRunId,
pickCount: actionablePicks.length,
savedCount: 0,
error: "tracker payload validation rejected every actionable pick"
};
try { setStatusText("⚠ Prediction shown, but " + actionablePicks.length + " pick(s) were not saved to the tracker. The Debug page says why.", "err"); } catch (_notQueuedStatusError) {}
engineDebug("actionable picks were not saved to tracker", {
reason: "tracker payload validation rejected every actionable pick",
actionablePicks: actionablePicks.length
});
} else {
window.__bbTrackerPersistStatus = {
state: "no_actionable_picks",
queuedAtMs: Date.now(),
runId: _bbRunId,
pickCount: 0,
savedCount: 0,
error: null
};
}
