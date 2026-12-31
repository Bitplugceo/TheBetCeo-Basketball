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
