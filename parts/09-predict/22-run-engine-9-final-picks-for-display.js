/* PART of index.html. Inside bbRunEngineImpl, piece 9 of 14. */
picks.forEach(p => {
if (!p || !p.marketKey) return;
p.lineSanityWarnings = Array.isArray(_extracted.lineSanityWarnings) ? _extracted.lineSanityWarnings.slice() : [];
const edgeValue = p.edge !== null && p.edge !== undefined && String(p.edge).trim() !== "" ? Number(p.edge) : NaN;
const side = typeof getPickSideFromText === "function" ? getPickSideFromText(p.pick) : "";
const selectedEdge = Number.isFinite(edgeValue) ? selectedSideEdgeForProbability(edgeValue, side) : NaN;
const outcome = p.pick && p.pick !== "NO PLAY" && Number.isFinite(selectedEdge) ? bbSignalOutcomeProbabilities(selectedEdge, p.league || league, p.marketKey, p.line, side) : null;
p.winProbability = outcome && Number.isFinite(outcome.win) ? outcome.win : null;
p.pushProbability = outcome && Number.isFinite(outcome.push) ? outcome.push : null;
p.lossProbability = outcome && Number.isFinite(outcome.loss) ? outcome.loss : null;
p.probabilitySource = outcome?.source || "unavailable";
p.probabilityFittedN = outcome && Number.isFinite(outcome.fittedN) ? outcome.fittedN : 0;
p.forecastErrorSD = outcome && bbStrictFinite(outcome.forecastErrorSD) ? Number(outcome.forecastErrorSD) : null;
p.probabilitySigma = outcome && bbStrictFinite(outcome.probabilitySD) ? Number(outcome.probabilitySD) : null;
p.forecastErrorN = outcome && bbStrictFinite(outcome.forecastErrorN) ? Number(outcome.forecastErrorN) : 0;
p.forecastErrorMarketN = outcome && bbStrictFinite(outcome.forecastErrorMarketN) ? Number(outcome.forecastErrorMarketN) : 0;
p.forecastErrorLeagueN = outcome && bbStrictFinite(outcome.forecastErrorLeagueN) ? Number(outcome.forecastErrorLeagueN) : 0;
p.forecastErrorCompetitionN = outcome && bbStrictFinite(outcome.forecastErrorCompetitionN) ? Number(outcome.forecastErrorCompetitionN) : 0;
p.forecastErrorTeamN = outcome && bbStrictFinite(outcome.forecastErrorTeamN) ? Number(outcome.forecastErrorTeamN) : 0;
p.forecastErrorMatchupN = outcome && bbStrictFinite(outcome.forecastErrorMatchupN) ? Number(outcome.forecastErrorMatchupN) : 0;
p.forecastErrorBias = outcome && bbStrictFinite(outcome.forecastErrorBias) ? Number(outcome.forecastErrorBias) : null;
p.forecastErrorMae = outcome && bbStrictFinite(outcome.forecastErrorMae) ? Number(outcome.forecastErrorMae) : null;
p.forecastErrorRmse = outcome && bbStrictFinite(outcome.forecastErrorRmse) ? Number(outcome.forecastErrorRmse) : null;
p.forecastErrorScope = outcome?.forecastErrorScope || null;
p.forecastErrorSource = outcome?.forecastErrorSource || null;
p.probabilityModel = "bbSignalProbability";
if (!/^[ABC]$/.test(String(p.confidence || ""))) bbSetFinalConfidenceGrade(p, null);
});
if (ftCalc.ftSampleTier === "insufficient") {
const _ftWipeKeys = new Set([ "ft", "team_a", "team_b", "hq", "lq", "q1", "q1_team_a", "q1_team_b", "q2", "q3", "q4" ]);
picks.forEach(p => {
const mk = String(p && p.marketKey || "").toLowerCase();
if (!_ftWipeKeys.has(mk)) return;
const _ftReason = _policyNoPlayReason(mk, _liveNoPlayReasons[mk]);
forcePickNoPlayWithNote(p, _ftReason);
p.edge = NaN;
bbSetFinalConfidenceGrade(p, null);
p.note = _ftReason;
p.lockStrength = 0;
});
}
picks.forEach(p => {
if (!p) return;
const proj = Number(p.proj != null ? p.proj : p.projection);
const edge = bbStrictFinite(p.edge) ? Number(p.edge) : NaN;
const needsNumericProj = String(p.marketKey || "") !== "winner";
if (p.pick && p.pick !== "NO PLAY" && (needsNumericProj && !Number.isFinite(proj) || !Number.isFinite(edge))) {
if (typeof forcePickNoPlayWithNote === "function") forcePickNoPlayWithNote(p, "non-finite projection/edge"); else {
p.pick = "NO PLAY";
p.noPlayReason = "non-finite projection/edge";
}
bbSetFinalConfidenceGrade(p, null);
}
p.modelStatus = {
fullModel: !!p.fullModel,
hardBlockReason: p.noPlayReason || null,
statusVersion: "model-status-v2"
};
p.fullModel = p.modelStatus.fullModel;
});
const finalPicks = picks.filter(p => marketAllowedForLeague(p && p.marketKey));
