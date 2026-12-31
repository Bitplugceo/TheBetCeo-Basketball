/* PART of index.html. */
var directionSupported = mk === "w_ou" ? Number.isFinite(winnerLower) && winnerLower > .5 + BB_UNIFIED_SIM_CONFIG.probabilityTolerance && Number.isFinite(totalLower) && totalLower > .5 + BB_UNIFIED_SIM_CONFIG.probabilityTolerance && Number.isFinite(cond) && (_byPrice || Number(cond) >= window.BB_MIN_WIN_RATE) : Number.isFinite(cond) && Number.isFinite(conditionalLower) && conditionalLower > .5 + BB_UNIFIED_SIM_CONFIG.probabilityTolerance && Number.isFinite(Number(selected)) && Number(selected) > Number(opposite || 0);
p.fullMarketSimulation = {
version: sim.version,
marketKey: mk,
line: bbStrictFinite(p.line) ? Number(p.line) : null,
side: String(p.side || ""),
direction: String(p.wouDir || ""),
way: (/^(OVER|UNDER)\b/.exec(String(p.pick || "").toUpperCase()) || [ "" ])[0],
simulations: sim.simulations,
validSimulations: Number(sim.meta && sim.meta.validSimulations) || 0,
mean: bbStrictFinite(profile.mean) ? Number(profile.mean) : null,
sd: bbStrictFinite(profile.sd) ? Number(profile.sd) : null,
pOver: bbStrictFinite(profile.over) ? Number(profile.over) : null,
pUnder: bbStrictFinite(profile.under) ? Number(profile.under) : null,
pPush: bbStrictFinite(profile.push) ? Number(profile.push) : 0,
selectedWin: bbStrictFinite(selected) ? Number(selected) : null,
selectedConditionalWin: bbStrictFinite(cond) ? Number(cond) : null,
conditionalWilsonLower95: bbStrictFinite(conditionalLower) ? conditionalLower : null,
winnerWilsonLower95: bbStrictFinite(winnerLower) ? winnerLower : null,
totalWilsonLower95: bbStrictFinite(totalLower) ? totalLower : null,
decisiveSampleN: decisiveN,
probabilitySE: bbStrictFinite(conditionalSE) ? conditionalSE : null,
winnerConditionalSE: bbStrictFinite(winnerSE) ? winnerSE : null,
totalConditionalSE: bbStrictFinite(totalSE) ? totalSE : null,
pOverSE: bbStrictFinite(profile.overSE) ? Number(profile.overSE) : null,
pUnderSE: bbStrictFinite(profile.underSE) ? Number(profile.underSE) : null,
pPushSE: bbStrictFinite(profile.pushSE) ? Number(profile.pushSE) : null,
source: source,
uncertaintySource: sim.meta.uncertaintySource,
settlementStatus: p.simulationSettlementStatus || null,
quarterMarketsEnabled: !!sim.meta.quarterMarketsEnabled,
periodCount: sim.meta.periodCount,
forecastErrorInputs: sim.meta.forecastErrorInputs || {},
forecastErrorSampleDetails: sim.meta.forecastErrorSampleDetails || {},
forecastErrorInput: mk === "w_ou" ? {
ft: (sim.meta.forecastErrorMarketInputs || {}).ft || null,
team_a: (sim.meta.forecastErrorMarketInputs || {}).team_a || null,
team_b: (sim.meta.forecastErrorMarketInputs || {}).team_b || null,
joint: true,
calibrationApplied: false,
calibrationNote: "joint winner/total uses canonical same-game samples; marginal bias/SD rescale is not applied"
} : (sim.meta.forecastErrorMarketInputs || {})[mk] || null
};
p.simulationProbability = bbStrictFinite(cond) ? Number(cond) : null;
p.simulationN = sim.simulations;
p.simulationSource = source;
p.simulationVersion = sim.version;
if (p.pick === "NO PLAY") return p;
if (!directionSupported) {
var failReason = "Unified full-game simulations did not support the selected direction";
if (mk === "w_ou") failReason += " (winner-leg " + (Number(profile.winnerConditional) * 100).toFixed(1) + "%, total-leg " + (Number(profile.totalConditional) * 100).toFixed(1) + "%, both together " + (Number(cond) * 100).toFixed(1) + "%, needed " + (window.BB_MIN_WIN_RATE * 100).toFixed(0) + "%)"; else if (Number.isFinite(cond)) failReason += " (conditional simulated win probability " + (cond * 100).toFixed(1) + "%)";
if (mk !== "w_ou" && Number.isFinite(conditionalSE)) failReason += " ±" + (conditionalSE * 100).toFixed(2) + "% SE";
if (typeof forcePickNoPlayWithNote === "function") forcePickNoPlayWithNote(p, failReason); else {
p.pick = "NO PLAY";
p.noPlayReason = failReason;
}
p.winProbability = null;
p.pushProbability = null;
p.lossProbability = null;
p.confidence = null;
p.confidenceFinalized = false;
return p;
}
p.winProbability = Number(selected);
p.pushProbability = Number(push) || 0;
p.lossProbability = Math.max(0, 1 - p.winProbability - p.pushProbability);
p.decisiveWinProbability = cond;
p.probabilitySource = source;
p.probabilityModel = "unified_full_market_simulation";
p.modelType = "unified_full_market_simulation";
p.probabilityFittedN = 0;
p.confidenceFinalized = false;
p.confidence = null;
if (!p.confidenceTrace || typeof p.confidenceTrace !== "object") p.confidenceTrace = {};
p.confidenceTrace.finalWinProbability = p.winProbability;
p.confidenceTrace.simulationConditionalWin = cond;
p.confidenceTrace.simulationN = sim.simulations;
return p;
}
