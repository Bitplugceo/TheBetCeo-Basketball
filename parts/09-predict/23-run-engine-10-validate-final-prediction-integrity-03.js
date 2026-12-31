/* PART of index.html. Inside bbRunEngineImpl, piece 10 of 14. */
const eventDateAvailable = !!(meta && meta.eventDate);
if (!eventDateAvailable) warnings.push("event timestamp/date unavailable; retained as null metadata");
return {
ok: errors.length === 0,
errors: errors,
warnings: warnings,
modelType: prov.modelType,
requiredResults: prov.requiredResults,
eventDateAvailable: eventDateAvailable
};
}
const _bbFmtIntegrityErrors = errs => (Array.isArray(errs) ? errs : []).map(e => e && typeof e === "object" ? String(e.marketKey || "unknown") + ":" + String(e.reason || "unknown") : String(e)).join(" | ");
await bbRunYieldToBrowser(table, "Checking final eligibility, H2H and prediction integrity…", _bbRunId);
if (_bbRunAbandoned()) return;
if (_runSnapshot && _runSnapshot.dataStamp !== undefined && _runSnapshot.dataStamp !== bbRunDataStamp()) {
engineDebug("the games changed while the run was going on; it was stopped");
table.innerHTML = bbNoDataResultsHtml("The games of a team changed while it was running. Press Run again.", league);
return;
}
try {
bbAttachPlayReasons(finalPicksForDisplay, league);
} catch (_bbL) {
if (typeof engineDebug === "function") engineDebug("bbAttachPlayReasons failed", {
error: _bbL?.message || String(_bbL)
});
}
const _finalIntegrity = validateFinalPredictionIntegrity(finalPicksForDisplay, fixtureMeta, league);
window.__lastPredictionIntegrity = _finalIntegrity;
if (typeof engineDebug === "function") {
if (!_finalIntegrity.ok) engineDebug("FINAL PREDICTION INTEGRITY FAILED", _finalIntegrity);
}
if (!_finalIntegrity.ok) {
const hitKeys = {}, hitRows = new Set;
(_finalIntegrity.errors || []).forEach(function(e) {
if (e && typeof e === "object" && Number.isInteger(e.rowIndex)) { hitRows.add(e.rowIndex); return; }
const k = e && typeof e === "object" ? String(e.marketKey || "") : String(e || "").split(":")[0].trim();
if (k) hitKeys[k] = true;
});
finalPicksForDisplay.forEach((p, rowIndex) => {
if (!p) return;
const mine = hitRows.has(rowIndex) || !!hitKeys[String(p.marketKey || "")];
if (!mine) {
p.validationStatus = "WARNING";
p.validationErrors = _finalIntegrity.errors.slice();
return;
}
forcePickNoPlayWithNote(p, "Validation error: " + _bbFmtIntegrityErrors(_finalIntegrity.errors));
p.displayPick = "NO PLAY";
p.bufferedPickText = "NO PLAY";
bbSetFinalConfidenceGrade(p, null);
p.isLock = false;
p.lockRestricted = true;
p.note = "Validation error: " + _bbFmtIntegrityErrors(_finalIntegrity.errors);
p.validationStatus = "ERROR";
p.validationErrors = _finalIntegrity.errors.slice();
});
} else {
finalPicksForDisplay.forEach(p => {
if (!p) return;
p.validationStatus = _finalIntegrity.warnings.length ? "WARNING" : "PASS";
p.validationWarnings = _finalIntegrity.warnings.slice();
});
}
finalPicksForDisplay.forEach(p => {
bbApplyGradeGate(p);
});
finalPicksForDisplay.forEach(p => {
try {
if (typeof window.bbApplyAutoPauseGate === "function") window.bbApplyAutoPauseGate(p, league);
} catch (_apErr) { bbGateFailed(p, "auto-pause"); }
});
try {
bbH2HFinalGate(finalPicksForDisplay, league);
} catch (_h2hFinalErr) {
finalPicksForDisplay.forEach(p => bbGateFailed(p, "head-to-head"));
if (typeof engineDebug === "function") engineDebug("H2H final gate failed", {
error: String(_h2hFinalErr && _h2hFinalErr.message || _h2hFinalErr)
});
}
/* the markets without a box of their own come last in the table; each one brings its own line, price and checks */
try {
finalPicksForDisplay.push(...bbMorePicks(league, { ftCalc: ftCalc }, fixtureMeta));
} catch (_moreErr) {
if (typeof engineDebug === "function") engineDebug("the markets without a box could not be predicted", { error: String(_moreErr && _moreErr.message || _moreErr) });
}
