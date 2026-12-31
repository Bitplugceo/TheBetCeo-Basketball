/* PART of index.html. Inside bbRunEngineImpl, piece 10 of 14. */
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
