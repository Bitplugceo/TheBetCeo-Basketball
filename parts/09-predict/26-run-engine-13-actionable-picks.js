/* PART of index.html. Inside bbRunEngineImpl, piece 13 of 14. */
scrollResultsIntoViewNow(table);
if (window.__bbLastRunTiming && window.__bbLastRunTiming.runId === _bbRunId) {
window.__bbLastRunTiming.firstResultRowsMs = Math.max(0, bbRunPaintClock() - window.__bbLastRunTiming.startedAt);
window.__bbLastRunTiming.resultRowCount = Array.isArray(finalPicksForDisplay) ? finalPicksForDisplay.length : 0;
}
engineDebug("final picks for display", finalPicksForDisplay.map(p => summarizePickDecisionForDebug(p.name, p.pick, p.displayLineUsed ?? p.line, bbStrictFinite(p.displayEdge) ? p.displayEdge : p.edge, p.confidence, p.note, !!p.lockRestricted)));
window.__lastRunParsed = parsed;
window.__lastRunFinalPicks = finalPicksForDisplay;
window.__lastRunFinalLines = finalLines;
window.__lastRunLeague = league;
window.__lastRunFixtureMeta = fixtureMeta;
const actionablePicks = finalPicksForDisplay.filter(p => p && p.pick !== "NO PLAY" && !p.note && (MoreMarkets.has(p.marketKey) || bbStrictFinite(p.displayLineUsed ?? p.line) && (String(p.marketKey || "").toLowerCase() === "handicap" || (p.displayLineUsed ?? p.line) > 0)));
/* Design: The whole-slate run never writes the tracker itself; the app imports its picks. */
const _bbTrackablePicks = trackedToSave.filter(p => p && p.pick !== "NO PLAY" && !p.isShadow && p.eventId);
if (window.__bbShadowRun === true) { try { window.__bbShadowAutoPicks = JSON.parse(JSON.stringify(_bbTrackablePicks)); } catch (_ap) { window.__bbShadowAutoPicks = []; } }
const persistableTrackedPicks = window.__bbShadowRun === true || window.__bbViewRun === true ? [] : _bbTrackablePicks;
engineDebug("run output prepared", {
lockIdx: lockIdx,
trackerRowsBuilt: trackedToSave.length,
persistableTrackedPicks: persistableTrackedPicks.length,
actionablePicks: actionablePicks.length,
intentionalNoPlayRows: finalPicksForDisplay.filter(p => p && p.pick === "NO PLAY").length,
trackerStateBeforeSave: getTrackerStateDebugScore(g_trackerState)
});
if (_bbRunAbandoned()) return;
if (persistableTrackedPicks.length) {
const _withPersistTimeout = (task, ms, label) => {
const operation = Promise.resolve().then(task);
return new Promise((resolve, reject) => {
let settled = false;
const timer = setTimeout(() => {
if (settled) return;
settled = true;
const error = new Error(label + " timed out after " + ms + "ms; retry withheld because the original write may still be running");
error.retrySafe = false;
operation.then(() => engineDebug("tracker persistence operation completed after timeout", label), lateError => engineDebug("tracker persistence operation failed after timeout", {
label: label,
error: String(lateError && lateError.message || lateError)
}));
reject(error);
}, ms);
operation.then(value => {
if (settled) return;
settled = true;
clearTimeout(timer);
resolve(value);
}, error => {
if (settled) return;
settled = true;
clearTimeout(timer);
reject(error);
});
});
};
const _persistTask = async () => {
await _withPersistTimeout(() => addTrackedPicks(persistableTrackedPicks), 8e3, "addTrackedPicks");
await _withPersistTimeout(() => saveTrackerStateToLocal(), 1e4, "saveTrackerStateToLocal");
/* Design: the picks are safe on the phone now. The upload goes on by itself, with its own time limits, retries and message; a slow connection is no failed save. */
Promise.resolve(forceTrackerSaveNow(persistableTrackedPicks)).catch(e => engineDebug("tracker upload after the run did not finish", String(e && e.message || e)));
const persistedPickKeys = getPersistedTrackerCoverageKeys(g_trackerState);
const missingTracked = persistableTrackedPicks.filter(p => {
const k = makeTrackerActiveMergeKey(p) || makeTrackedSignature(p);
return k && !persistedPickKeys.has(k) && !trackerHoldsMarket(p);
});
const activePickKeys = new Set((Array.isArray(g_trackerState?.activePicks) ? g_trackerState.activePicks : []).map(p => makeTrackerActiveMergeKey(p) || makeTrackedSignature(p)));
const archivedOnlyBlocked = persistableTrackedPicks.filter(p => {
const k = makeTrackerActiveMergeKey(p) || makeTrackedSignature(p);
return k && persistedPickKeys.has(k) && !activePickKeys.has(k);
});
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
