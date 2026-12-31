/* PART of index.html. */
let winProb = _outcome && Number.isFinite(_outcome.win) ? _outcome.win : NaN;
if (params && typeof params === "object") {
params.pushProbability = _outcome && Number.isFinite(_outcome.push) ? _outcome.push : null;
params.probabilityFittedN = _outcome && Number.isFinite(_outcome.fittedN) ? _outcome.fittedN : 0;
params.probabilitySource = _outcome?.source || "unavailable";
params.forecastErrorSD = _outcome && bbStrictFinite(_outcome.forecastErrorSD) ? Number(_outcome.forecastErrorSD) : null;
params.probabilitySigma = _outcome && bbStrictFinite(_outcome.probabilitySD) ? Number(_outcome.probabilitySD) : null;
params.forecastErrorN = _outcome && bbStrictFinite(_outcome.forecastErrorN) ? Number(_outcome.forecastErrorN) : 0;
params.forecastErrorMarketN = _outcome && bbStrictFinite(_outcome.forecastErrorMarketN) ? Number(_outcome.forecastErrorMarketN) : 0;
params.forecastErrorLeagueN = _outcome && bbStrictFinite(_outcome.forecastErrorLeagueN) ? Number(_outcome.forecastErrorLeagueN) : 0;
params.forecastErrorCompetitionN = _outcome && bbStrictFinite(_outcome.forecastErrorCompetitionN) ? Number(_outcome.forecastErrorCompetitionN) : 0;
params.forecastErrorTeamN = _outcome && bbStrictFinite(_outcome.forecastErrorTeamN) ? Number(_outcome.forecastErrorTeamN) : 0;
params.forecastErrorMatchupN = _outcome && bbStrictFinite(_outcome.forecastErrorMatchupN) ? Number(_outcome.forecastErrorMatchupN) : 0;
params.forecastErrorBias = _outcome && bbStrictFinite(_outcome.forecastErrorBias) ? Number(_outcome.forecastErrorBias) : null;
params.forecastErrorMae = _outcome && bbStrictFinite(_outcome.forecastErrorMae) ? Number(_outcome.forecastErrorMae) : null;
params.forecastErrorRmse = _outcome && bbStrictFinite(_outcome.forecastErrorRmse) ? Number(_outcome.forecastErrorRmse) : null;
params.forecastErrorScope = _outcome?.forecastErrorScope || null;
params.forecastErrorSource = _outcome?.forecastErrorSource || null;
params._confidenceTrace = {
modelType: "bb_signal_probability",
fallbackReason: params.probabilityFittedN >= BB_SIGNAL_MIN_FIT_EVENTS ? null : "signal_model_not_fitted",
edgePoints: Number(edge),
edgePct: edgePct,
volatility: bbStrictFinite(volatility) ? Number(volatility) : null,
volLimit: bbStrictFinite(volLimit) ? Number(volLimit) : null,
volRatio: volRatio,
pushProbability: params.pushProbability,
fittedN: params.probabilityFittedN,
forecastError: {
sd: params.forecastErrorSD,
probabilitySigma: params.probabilitySigma,
n: params.forecastErrorN,
marketN: params.forecastErrorMarketN,
leagueN: params.forecastErrorLeagueN,
competitionN: params.forecastErrorCompetitionN,
teamN: params.forecastErrorTeamN,
matchupN: params.forecastErrorMatchupN,
bias: params.forecastErrorBias,
mae: params.forecastErrorMae,
rmse: params.forecastErrorRmse,
scope: params.forecastErrorScope,
source: params.forecastErrorSource
}
};
}
if (params && typeof params === "object" && params._confidenceTrace) {
params._confidenceTrace.finalWinProbability = Number.isFinite(winProb) ? Number(winProb) : null;
}
if (!Number.isFinite(winProb)) {
engineDebug("getConfidenceGrade: non-finite winProb, forcing NaN sentinel", {
league: league,
marketKey: params?.marketKey,
edgePct: edgePct,
volRatio: volRatio,
sampleTier: params?.sampleTier ?? null,
hasH2H: params?.hasH2H ?? null
});
return "NaN";
}
const _gradeCapMeta = {
pushProbability: params?.pushProbability,
probabilityFittedN: params?.probabilityFittedN ?? bbSignalModelParams(league, params?.marketKey || "ft").n,
line: line,
edge: edge,
pick: pick,
marketKey: params?.marketKey || "ft"
};
const _decisiveWinProb = bbConditionalWinProbability(winProb, _gradeCapMeta.pushProbability);
