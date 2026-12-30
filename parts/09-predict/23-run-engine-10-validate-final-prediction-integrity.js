/* PART of index.html. Inside bbRunEngineImpl, piece 10 of 14. */
if (_unifiedSimulationForRun && _unifiedSimulationForRun.ok === true) {
finalPicksForDisplay.forEach(p => {
try {
bbUnifiedSimSyncPickProjection(p, _unifiedSimulationForRun);
bbApplyUnifiedSimulationToPick(p, _unifiedSimulationForRun);
} catch (_simApplyErr) {
var _simErrMarket = String(p && p.marketKey || "").toLowerCase();
if (p && p.pick !== "NO PLAY" && [ "ft", "team_a", "team_b", "h1", "h2", "h1_team_a", "h1_team_b", "q1", "q2", "q3", "q4", "hq", "lq", "q1_team_a", "q1_team_b", "handicap", "w_ou", "winner" ].indexOf(_simErrMarket) >= 0) {
if (typeof forcePickNoPlayWithNote === "function") forcePickNoPlayWithNote(p, "Unified simulation application failed for this market; no old probability fallback was used.");
p.winProbability = null;
p.pushProbability = null;
p.lossProbability = null;
p.confidence = null;
}
if (typeof engineDebug === "function") engineDebug("unified simulation market handoff failed", {
market: p && p.marketKey,
error: _simApplyErr && _simApplyErr.message || String(_simApplyErr)
});
}
});
engineDebug("unified simulation market handoff", {
simulations: _unifiedSimulationForRun.simulations,
marketCount: finalPicksForDisplay.filter(function(p) {
return p && p.fullMarketSimulation;
}).length,
selectedCount: finalPicksForDisplay.filter(function(p) {
return p && p.pick !== "NO PLAY" && p.fullMarketSimulation;
}).length
});
} else {
finalPicksForDisplay.forEach(p => {
if (!p || p.pick === "NO PLAY") return;
var _mkSimFail = String(p.marketKey || "").toLowerCase();
if ([ "ft", "team_a", "team_b", "h1", "h2", "h1_team_a", "h1_team_b", "q1", "q2", "q3", "q4", "hq", "lq", "q1_team_a", "q1_team_b", "handicap", "w_ou", "winner" ].indexOf(_mkSimFail) >= 0) {
if (typeof forcePickNoPlayWithNote === "function") forcePickNoPlayWithNote(p, "Unified full-market simulation unavailable: " + String(_unifiedSimulationForRun && _unifiedSimulationForRun.reason || "missing team projections") + ". No generic-probability fallback was used.");
p.winProbability = null;
p.pushProbability = null;
p.lossProbability = null;
p.confidence = null;
}
});
engineDebug("unified simulation unavailable; selected supported markets blocked", {
reason: _unifiedSimulationForRun && _unifiedSimulationForRun.reason || "missing simulation"
});
}
{
finalPicksForDisplay.forEach(p => {
if (!p || String(p.marketKey || "").toLowerCase() !== "w_ou" || p.pick === "NO PLAY") return;
if (!bbStrictFinite(p.winProbability) || !bbStrictFinite(p.pushProbability) || !bbStrictFinite(p.lossProbability)) {
if (typeof forcePickNoPlayWithNote === "function") forcePickNoPlayWithNote(p, "Joint winner/total probability unavailable; independent-leg probability withheld.");
p.winProbability = null;
p.pushProbability = null;
p.lossProbability = null;
p.confidence = null;
return;
}
delete p.winProbabilityRaw;
});
}
finalPicksForDisplay.forEach(p => {
if (!p || p.pick === "NO PLAY") return;
if (!/^[ABC]/.test(String(p.confidence || ""))) {
const _g2 = bbStrictFinite(p.winProbability) && typeof resolveConfidenceGradeFromWinProbability === "function" ? resolveConfidenceGradeFromWinProbability(bbConditionalWinProbability(Number(p.winProbability), p.pushProbability), p.league || league, p.marketKey, p) : null;
bbSetFinalConfidenceGrade(p, _g2 && /^[ABC]$/.test(String(_g2)) ? _g2 : null);
} else if (p.confidenceFinalized !== true) {
bbSetFinalConfidenceGrade(p, p.confidence);
}
});
try { bbApplyMainLines(finalPicksForDisplay, league); } catch (_mainE) { console.warn("main line:", _mainE); }
const safely = (name, check) => {
try { check(); } catch (broken) {
engineDebug("check of the picks failed: " + name, { error: String(broken && broken.message || broken) });
finalPicksForDisplay.forEach(p => { if (p && p.pick !== "NO PLAY") forcePickNoPlayWithNote(p, "the check \"" + name + "\" failed"); });
}
};
safely("markets", () => { applyBBMarketGate(finalPicksForDisplay, rawMarketInputs, league, typeof parsed !== "undefined" ? parsed : null); });
safely("last ten", () => { bbApplyL10CompletenessGate(finalPicksForDisplay); });
safely("other markets", () => { applySiblingMarketContradictionGate(finalPicksForDisplay, rawMarketInputs); });
safely("team totals", () => { applyTeamMarginConsistencyGate(finalPicksForDisplay, rawMarketInputs); });
safely("integrity", () => { bbMergeT6IntoIntegrity(finalPicksForDisplay); });
const netADisplay = bbStrictFinite(netA) ? (netA >= 0 ? "+" : "") + netA.toFixed(1) : "NaN";
const netBDisplay = bbStrictFinite(netB) ? (netB >= 0 ? "+" : "") + netB.toFixed(1) : "NaN";
const netAColor = !bbStrictFinite(netA) ? "var(--muted)" : netA >= 0 ? "#3a9c35" : "#c91920";
const netBColor = !bbStrictFinite(netB) ? "var(--muted)" : netB >= 0 ? "#3a9c35" : "#c91920";
const _bbProjRows = finalPicksForDisplay.filter(p => p && p.marketKey), _bbProjCount = _bbProjRows.filter(p => bbStrictFinite(p.proj)).length, _bbFullModel = !!ftCalc.ftFullModel && _bbProjRows.length > 0 && _bbProjCount === _bbProjRows.length;
let dashHtml = `\n        <div style="background: #333; color: #ffd700; padding: 8px 10px; font-weight: 800; font-size: 11px; display: flex; justify-content: space-between; border-bottom: 1px solid var(--panel-border);">\n          <span>SYNDICATE INSIGHT (LEVEL 2)</span>\n          <span style="color: ${_bbFullModel ? "#4CAF50" : "#ffa500"}">${_bbFullModel ? "🟢 FULL MODEL" : "🟡 LIMITED DATA (" + _bbProjCount + " of " + _bbProjRows.length + " markets)"}</span>\n        </div>\n        <div style="display: grid; grid-template-columns: 1fr 1fr; padding: 12px; text-align: center; gap: 5px;">\n          <div><div style="font-size: 9px; color: var(--muted); margin-bottom: 3px; text-transform: uppercase;">Team A Recency-Weighted Point Differential</div><div style="font-size: 18px; font-weight: 900; color: ${netAColor}">${netADisplay}</div></div>\n          <div><div style="font-size: 9px; color: var(--muted); margin-bottom: 3px; text-transform: uppercase;">Team B Recency-Weighted Point Differential</div><div style="font-size: 18px; font-weight: 900; color: ${netBColor}">${netBDisplay}</div></div>\n        </div>`;
let existingDash = document.getElementById("syndicateDashboard");
if (!existingDash) {
existingDash = document.createElement("div");
existingDash.id = "syndicateDashboard";
existingDash.style.cssText = "background: var(--panel); border: 1px solid var(--panel-border); margin: 10px 0; padding: 0; box-shadow: var(--shadow); font-family: sans-serif; min-height: 85px;";
table.parentNode.insertBefore(existingDash, table);
}
existingDash.innerHTML = dashHtml;
if (window.__engineInvariantFailed) {
const inv = window.__engineInvariantFailure || {};
engineDebug("INVARIANT SAFETY GATE: forcing all picks to NO PLAY", inv);
finalPicksForDisplay.forEach(p => {
if (!p) return;
forcePickNoPlayWithNote(p, `Invariant safety gate: ${inv.label || "model invariant failed"}`);
p.displayPick = "NO PLAY";
p.bufferedPickText = "NO PLAY";
bbSetFinalConfidenceGrade(p, null);
p.isLock = false;
p.lockRestricted = true;
p.note = `Invariant safety gate: ${inv.label || "model invariant failed"}`;
});
}
/* a gate that could not be asked lets nothing through */
function bbGateFailed(p, name) {
if (!p || p.pick === "NO PLAY") return;
const why = "The " + name + " check did not work, so there is no pick.";
if (typeof forcePickNoPlayWithNote === "function") forcePickNoPlayWithNote(p, why);
p.pick = p.status = "NO PLAY";
p.noPlay = true;
p.noPlayReason = p.noPlayReason || why;
p.winProbability = null;
}
function validateFinalPredictionIntegrity(picks, meta, leagueKey) {
const errors = [];
const warnings = [];
const rows = Array.isArray(picks) ? picks : [];
const finite = v => bbStrictFinite(v);
const prov = getConfidenceModelProvenance(leagueKey, "ft");
if (!meta || !meta.homeTeam || !meta.awayTeam) {
warnings.push("teams/events not identified");
}
if (!leagueKey) warnings.push("league missing");
rows.forEach((p, rowIndex) => {
if (!p || !p.marketKey) return;
const key = String(p.marketKey);
if (p.pick === "NO PLAY") return;
const invalidProbability = !finite(p.winProbability) || Number(p.winProbability) < 0 || Number(p.winProbability) > 1;
const okChance = v => v == null || finite(v) && Number(v) >= 0 && Number(v) <= 1;
const badRow = key !== "winner" && p.line != null && !finite(p.line) || ![ p.pushProbability, p.lossProbability, p.decisiveWinProbability ].every(okChance) || finite(p.pushProbability) && finite(p.lossProbability) && !invalidProbability && Number(p.winProbability) + Number(p.pushProbability) + Number(p.lossProbability) > 1.02;
if (!finite(p.proj) || !finite(p.edge) || invalidProbability || badRow) {
const reason = invalidProbability ? "invalid_win_probability" : badRow ? "invalid_line_or_chances" : "non_finite_prediction_output";
errors.push({
marketKey: key,
rowIndex: rowIndex,
reason: reason
});
p.pick = "NO PLAY";
p.status = "NO PLAY";
p.noPlay = true;
p.noPlayReason = p.noPlayReason || reason;
p.winProbability = null;
bbSetFinalConfidenceGrade(p, null);
return;
}
const _modelType = String(p.modelType || "");
const _baseModelProvenanceOk = [ "logistic", "fallback", "bb_signal_probability", "calibrated", "ensemble" ].includes(_modelType);
const _simulationModelProvenance = _modelType === "unified_full_market_simulation" ? bbVerifyUnifiedSimulationProvenance(p) : {
ok: false,
reason: "not_a_simulation_model"
};
if (!_baseModelProvenanceOk && !_simulationModelProvenance.ok) {
const _provenanceReason = _modelType === "unified_full_market_simulation" ? "invalid_unified_simulation_provenance" : "unknown_model_provenance";
errors.push({
marketKey: key,
rowIndex: rowIndex,
reason: _provenanceReason,
modelType: p.modelType || null,
detail: _simulationModelProvenance.reason || null
});
p.pick = "NO PLAY";
p.status = "NO PLAY";
p.noPlay = true;
p.noPlayReason = p.noPlayReason || _provenanceReason;
p.winProbability = null;
bbSetFinalConfidenceGrade(p, null);
return;
}
if (p.modelType === "fallback" && !p.fallbackReason) p.fallbackReason = "default_priors_settled_not_required";
if (p.confidenceTrace && bbStrictFinite(p.winProbability) && bbStrictFinite(p.confidenceTrace.finalWinProbability) && Math.abs(Number(p.winProbability) - Number(p.confidenceTrace.finalWinProbability)) > .001) {
p.confidenceTrace.traceWinProbability = Number(p.confidenceTrace.finalWinProbability);
p.confidenceTrace.finalWinProbability = Number(p.winProbability);
}
if (p.confidenceTrace && p.modelType && p.confidenceTrace.modelType !== p.modelType) {
p.confidenceTrace.modelType = p.modelType;
}
});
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
