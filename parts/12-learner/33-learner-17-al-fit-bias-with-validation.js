/* PART of index.html. Inside installBBAutonomousLearner, piece 17 of 26. */
function bbALEstimateCorrection(model, sample) {
if (!model || !sample) return 0;
const mk = String(sample.marketKey || "").toLowerCase();
const [a, b] = bbALTeamKeys(sample);
let value = Number(model.globalBias) || 0;
value += Number(model.leagueBiases && model.leagueBiases[String(sample.league || "unknown")]?.value) || 0;
if (BB_AL_TOTAL_MARKETS.has(mk)) value += (Number(model.teamEffects && model.teamEffects[a]?.value) || 0) + (Number(model.teamEffects && model.teamEffects[b]?.value) || 0); else if (BB_AL_TEAM_MARKETS.has(mk)) value += Number(model.teamEffects && model.teamEffects[mk.endsWith("team_a") || mk === "team_a" ? a : b]?.value) || 0; else if (mk === "winner" || mk === "handicap") value += (Number(model.teamEffects && model.teamEffects[a]?.value) || 0) - (Number(model.teamEffects && model.teamEffects[b]?.value) || 0);
const pair = bbALPairKey(sample);
if (pair && model.matchupEffects && model.matchupEffects[pair]) value += Number(model.matchupEffects[pair].value) || 0;
return bbALClamp(value, -8, 8);
}
function bbALFitBiasWithValidation(marketKey) {
const rows = bbALAllTrainingRows(marketKey).map(r => {
const snap = r.batch.originalPredictionSnapshot, fm = bbALFrozenSnapshotMarket(r.batch, r.market);
if (!snap || !fm) return null;
return {
eventKey: snap.eventKey,
eventDateMs: snap.eventDateMs,
capturedAtMs: snap.capturedAtMs,
league: snap.league,
marketKey: String(fm.marketKey).toLowerCase(),
teamAName: snap.teamAName,
teamBName: snap.teamBName,
competitionId: snap.competitionId || null,
roleA: snap.roleA,
actualValue: Number(r.market.actualValue),
baseProjection: Number(fm.baseProjection),
result: r.market.result,
batchId: snap.batchId
};
}).filter(r => r && Number.isFinite(r.actualValue) && Number.isFinite(r.baseProjection));
if (rows.length < 60) return {
status: "GATHERING",
marketKey: marketKey,
n: rows.length,
required: 60,
reason: "Need 60 verified pre-game settled projections for this exact market before testing residual correction."
};
let cut = Math.max(1, Math.min(rows.length - 18, Math.floor(rows.length * .72)));
const sameStart = i => i > 0 && i < rows.length && Number(rows[i - 1].eventDateMs) === Number(rows[i].eventDateMs);
while (cut < rows.length - 18 && sameStart(cut)) cut++;
while (cut > 0 && sameStart(cut)) cut--;
const train = rows.slice(0, cut), test = rows.slice(cut);
if (test.length < 18 || train.length < 42) return {
status: "GATHERING",
marketKey: marketKey,
n: rows.length,
reason: "Need at least 18 chronological holdout records."
};
const candidate = bbALFitBias(train);
const diffs = test.map(r => {
const residual = r.actualValue - r.baseProjection;
const correction = bbALEstimateCorrection(candidate, r);
return Math.abs(residual) - Math.abs(residual - correction);
});
const ci = bbALBootCi(diffs, 500);
const baselineMae = bbALMean(test.map(r => Math.abs(r.actualValue - r.baseProjection)));
const correctedMae = bbALMean(test.map(r => Math.abs(r.actualValue - r.baseProjection - bbALEstimateCorrection(candidate, r))));
const valid = test.length >= 18 && ci.mean >= .25 && ci.low > 0;
let fullModel = null;
if (valid) {
fullModel = bbALFitBias(rows);
fullModel.enabled = true;
fullModel.marketKey = marketKey;
fullModel.validation = {
trainN: train.length,
holdoutN: test.length,
baselineMae: baselineMae,
correctedMae: correctedMae,
meanMaeImprovement: ci.mean,
ciLow: ci.low,
ciHigh: ci.high,
validatedAt: bbALNowIso(),
testMethod: "chronological 72/28 split + paired event bootstrap"
};
}
return {
status: valid ? "PROVEN" : "HOLDOUT_FAILED",
marketKey: marketKey,
n: rows.length,
trainN: train.length,
holdoutN: test.length,
baselineMae: baselineMae,
correctedMae: correctedMae,
meanMaeImprovement: ci.mean,
ciLow: ci.low,
ciHigh: ci.high,
reason: valid ? "Residual correction reduced absolute projection error on unseen, later-dated games; full fit ready for Guard." : "Correction did not beat the unadjusted model convincingly on the later holdout. No new correction activated.",
model: fullModel
};
}
function bbALBuildSampleFromPick(p, league, meta) {
const mk = String(p && p.marketKey || "").toLowerCase();
return {
marketKey: mk,
league: String(p && p.league || league || "unknown"),
competitionId: String(p && (p.competitionId || p.competitionID) || meta?.competitionId || ""),
teamAName: String(p && (p.teamAName || p.teamA || p.team_a) || meta?.teamAName || document.getElementById("teamAName")?.value || ""),
teamBName: String(p && (p.teamBName || p.teamB || p.team_b) || meta?.teamBName || document.getElementById("teamBName")?.value || ""),
roleA: function() {
try {
return typeof getFixtureSideRole === "function" ? getFixtureSideRole("A") : "unknown";
} catch (_e) {
return "unknown";
}
}()
};
}
function bbALRecalcProbability(p, league) {
try {
const mk = String(p.marketKey || "").toLowerCase();
const side = typeof getPickSideFromText === "function" ? getPickSideFromText(p.pick) : "";
if (!side || !bbALNum(p.edge)) return;
const isMargin = [ "winner", "handicap" ].includes(mk);
let authLine = null;
if (!isMargin) {
const shown = bbALNum(p.displayLineUsed), decided = bbALNum(p.line);
if (shown != null && decided != null && Math.abs(shown - decided) > 1e-9) {
p.probabilityRecalcStatus = "REJECTED_LINE_MISMATCH";
if (typeof forcePickNoPlayWithNote === "function") forcePickNoPlayWithNote(p, "LINE_MISMATCH — displayed line " + shown + " differs from decision line " + decided + "; probability not recalculated.");
return;
}
authLine = shown != null ? shown : decided;
}
const selectedEdge = typeof selectedSideEdgeForProbability === "function" ? selectedSideEdgeForProbability(Number(p.edge), side) : Number(p.edge);
const result = typeof bbSignalOutcomeProbabilities === "function" ? bbSignalOutcomeProbabilities(selectedEdge, p.league || league, mk, authLine, side) : null;
if (result && Number.isFinite(Number(result.win))) {
p.winProbability = Number(result.win);
p.pushProbability = Number(result.push) || 0;
p.lossProbability = Number(result.loss);
p.probabilitySource = result.source || "BBAL corrected projection recalibration";
const grade = typeof resolveConfidenceGradeFromWinProbability === "function" ? resolveConfidenceGradeFromWinProbability(bbConditionalWinProbability(p.winProbability, p.pushProbability), p.league || league, mk, p) : null;
bbSetFinalConfidenceGrade(p, grade && /^[ABC]$/.test(String(grade)) ? grade : null);
}
} catch (_e) {}
}
function bbALBuildPickForEdge(p, edge, roleA) {
const mk = String(p && p.marketKey || "").toLowerCase();
if (mk === "winner") {
if (roleA === "home") return edge >= 0 ? "HOME" : "AWAY";
if (roleA === "away") return edge >= 0 ? "AWAY" : "HOME";
return edge >= 0 ? "TEAM A" : "TEAM B";
}
if (mk === "handicap") {
const line = bbALNum(p && (p.displayLineUsed != null ? p.displayLineUsed : p.line));
if (line == null) return edge >= 0 ? "TEAM A" : "TEAM B";
return edge >= 0 ? "TEAM A " + (line > 0 ? "+" : "") + line : "TEAM B " + (line > 0 ? "-" : "+") + Math.abs(line);
}
return edge >= 0 ? "OVER" : "UNDER";
}
function bbALCanReviveNoPlay(p) {
const reason = bbALReason(p).toLowerCase();
const pick = String(p && (p.pick || p.displayPick || "NO PLAY")).toUpperCase();
const hardBlock = !!(p && (p.dataErrorSuspect || p.marketIntegrity?.status === "BLOCKED" || p.lockRestricted || p.gameVolatilityBlock));
if (hardBlock || pick === "NO PLAY" && !reason) return false;
if (/implausible|data error|integrity|contradiction|missing\/invalid|probability unavailable|not supported|unverified|insufficient data|sample|injur(?:y|ies)|volatility|blowout|feed|stale|safety|lock|disabled|not allowed|not eligible|unsupported|confidence|grade gate|price gate|line unavailable|period format/.test(reason)) return false;
return /edge|threshold|did not clear|below required|absolute margin|minimum edge/.test(reason);
}
/* Design: The brain veto only watches; it never removes a live pick. */
const BB_BRAIN_VETO_MODE = "SHADOW";
function bbBrShadowEvaluate(picks, league, meta) {
if (!Array.isArray(picks) || !picks.length) return;
const copies = picks.map(p => p && typeof p === "object" ? Object.assign({}, p) : p);
bbBrApply(copies, league, meta);
copies.forEach((c, i) => {
const p = picks[i];
if (!p || !c || typeof p !== "object") return;
if (c.bbBrainVeto) {
p.bbBrShadowVeto = String(c.bbBrainVeto);
p.bbBrShadowMode = BB_BRAIN_VETO_MODE;
} else {
delete p.bbBrShadowVeto;
delete p.bbBrShadowMode;
}
});
}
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
function bbALBuildInsights() {
if (bbALInsightsCache) return bbALInsightsCache;
const out = {
batches: g_bbAL.batches.length,
markets: 0,
settled: 0,
pending: 0,
unsettleable: 0,
plays: 0,
noPlays: 0,
wins: 0,
losses: 0,
pushes: 0,
observed: 0,
uniqueEvents: new Set,
leagueCounts: Object.create(null), marketCounts: Object.create(null), noIdCount: 0,
pregameEligible: 0,
trainingRows: 0,
changes: g_bbAL.changes.length,
activeCorrectionMarkets: 0,
activeThresholdBuckets: 0
};
g_bbAL.batches.forEach(b => {
out.uniqueEvents.add(b.eventKey);
if (!b.eventIdVerified) out.noIdCount++;
(b.markets || []).forEach(m => {
out.markets++;
if (m.decision === "PLAY") out.plays++; else out.noPlays++;
if (m.result) out.settled++; else if (m.settlementNote) out.unsettleable++; else out.pending++;
if (m.result === "WIN") out.wins++;
if (m.result === "LOSS") out.losses++;
if (m.result === "PUSH") out.pushes++;
if (m.result === "OBSERVED") out.observed++;
out.leagueCounts[b.league] = (out.leagueCounts[b.league] || 0) + 1;
out.marketCounts[m.marketKey] = out.marketCounts[m.marketKey] || {
logged: 0,
settled: 0,
wins: 0,
losses: 0,
noPlay: 0
};
out.marketCounts[m.marketKey].logged++;
if (m.result) out.marketCounts[m.marketKey].settled++;
if (m.result === "WIN") out.marketCounts[m.marketKey].wins++;
if (m.result === "LOSS") out.marketCounts[m.marketKey].losses++;
if (m.decision !== "PLAY") out.marketCounts[m.marketKey].noPlay++;
});
});
out.uniqueEvents = out.uniqueEvents.size;
out.trainingRows = out.pregameEligible = bbALAllTrainingRows().length;
out.activeCorrectionMarkets = Object.keys(g_bbAL.models).filter(k => g_bbAL.models[k] && g_bbAL.models[k].enabled).length;
out.activeThresholdBuckets = Object.keys(g_bbAL.thresholdMultipliers).filter(k => Math.abs((Number(g_bbAL.thresholdMultipliers[k]) || 1) - 1) > .001).length;
bbALInsightsCache = out;
return out;
}
