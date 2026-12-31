/* PART of index.html. Inside installBBAutonomousLearner, piece 17 of 26. */
function bbALApplyProjectionCorrections(picks, league, meta) {
bbALApplyProjectionCorrectionsCore(picks, league, meta);
try {
if (window.bbEvPromotions && typeof window.bbEvPromotions.postSim === "function") window.bbEvPromotions.postSim(picks, league, meta);
} catch (_evPostErr) {}
try {
bbBrShadowEvaluate(picks, league, meta);
} catch (_e) {}
const _p10Pre = window.__bbP10PreSimulationApplied || {};
if (Array.isArray(picks)) picks.forEach(function(p) {
if (!p || !p.marketKey) return;
const k = String(p.marketKey).toLowerCase(), m = _p10Pre[k];
delete p.bbP10Correction;
delete p.bbP10RawProjection;
if (p.learnerAdjustment && p.learnerAdjustment.priority10) { p.learnerAdjustment = Object.assign({}, p.learnerAdjustment); delete p.learnerAdjustment.priority10; }
p.bbP10Applied = true;
p.bbP10Status = m ? m.status : "NO_PRE_SIMULATION_MEAN";
p.bbP10Scope = m ? m.scope : "NO_PRE_SIMULATION_MEAN";
if (m) {
p.bbP10ModelVersion = m.modelVersion || null;
if (bbALNum(m.rawProjection) != null) p.bbP10RawProjection = bbALNum(m.rawProjection);
if (m.validation) p.bbP10Validation = m.validation;
if (m.configFingerprint && !p.configFingerprint) p.configFingerprint = m.configFingerprint;
if (Number.isFinite(Number(m.correction)) && Math.abs(Number(m.correction)) >= .05) {
p.bbP10Correction = Number(m.correction);
p.learnerAdjustment = Object.assign({}, p.learnerAdjustment || {}, {
priority10: {
version: "independent-ledger-calibration-v1",
correction: p.bbP10Correction,
scope: m.scope,
appliedBeforeSimulation: true
}
});
}
}
});
try { bbPricePass(picks, league); } catch (_price) { picks.forEach(function(p) { if (p && p.isMore !== true) { p.paid = null; bbPriceStop(p, NaN); } }); } /* prices that could not be read are no prices */
}
function bbALApplyProjectionCorrectionsCore(picks, league, meta) {
if (g_bbAL.mode !== "GUARD" || !Array.isArray(picks) || !picks.length) return;
picks.forEach(p => {
if (!p || typeof p !== "object") return;
if (p.fullMarketSimulation || p.simulationProbability != null || Number(p.simulationN) > 0 && p.simulationDistribution) {
p.bbALProjectionCorrectionStatus = "SKIPPED_SIMULATION_ALREADY_FINALIZED";
return;
}
const mk = String(p.marketKey || "").toLowerCase();
const projection = bbALNum((mk === "winner" || mk === "handicap") && p.marginProjection != null ? p.marginProjection : p.proj != null ? p.proj : p.projection);
if (projection == null || !(window.bbOmega && typeof window.bbOmega.blendDelta === "function")) return;
try {
const omegaMeta = window.bbOmega.blendDelta(p, league, meta, projection, bbALBuildSampleFromPick(p, league, meta));
if (omegaMeta) p.omega = Object.assign({}, p.omega || {}, {
blend: omegaMeta
});
} catch (_od) {}
});
}
