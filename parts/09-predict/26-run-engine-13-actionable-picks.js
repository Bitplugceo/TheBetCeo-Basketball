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
