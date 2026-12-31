/* PART of index.html. */
function computeFTProjection({league: league, parsed: parsed, lines: lines, injMultA: injMultA = 1, injMultB: injMultB = 1, config: config = {}, contextData: contextData = null}) {
const _ctxRoot = contextData || (typeof AppState !== "undefined" ? AppState.context?.data : null) || {};
const _injuryConfigRaw = bbStrictFinite(config?.injuryMult) ? Number(config.injuryMult) : 1;
const _injuryConfigScale = clampNumber(_injuryConfigRaw, Number(TUNABLE_PARAM_REGISTRY.injuryMult.min), Number(TUNABLE_PARAM_REGISTRY.injuryMult.max));
injMultA = clampNumber(1 - (1 - clampNumber(bbStrictFinite(injMultA) ? Number(injMultA) : 1, .3, 1)) * _injuryConfigScale, .3, 1);
injMultB = clampNumber(1 - (1 - clampNumber(bbStrictFinite(injMultB) ? Number(injMultB) : 1, .3, 1)) * _injuryConfigScale, .3, 1);
const _requiredData = validateRequiredPredictionData(league, "ft", parsed, _ctxRoot);
if (!_requiredData.ok) {
if (typeof engineDebug === "function") engineDebug("NO PLAY: required full statistics unavailable", _requiredData);
return {
...noPlayProjectionResult("ft", _requiredData.reason),
ftSampleTier: "insufficient",
ftFullModel: false,
teamFullModel: false
};
}
const eb = getLeagueScoreBase(league);
const leagueBase = eb / 2;
const volLimit = getMarketVolLimit(league, "ft");
const aFTS = typeof resolveFtSeries === "function" ? resolveFtSeries("A", _ctxRoot, {
limit: 5,
manual: parsed?.aFTScored
}) : getOverallSeries("A", 5, _ctxRoot, parsed?.aFTScored);
const bFTS = typeof resolveFtSeries === "function" ? resolveFtSeries("B", _ctxRoot, {
limit: 5,
manual: parsed?.bFTScored
}) : getOverallSeries("B", 5, _ctxRoot, parsed?.bFTScored);
const aFTA = getManualAllowedSeries("A", "ft", parsed, _ctxRoot, null, 5);
const bFTA = getManualAllowedSeries("B", "ft", parsed, _ctxRoot, null, 5);
let ftSampleTier = getSampleTier(aFTS, bFTS, aFTA, bFTA);
if (ftSampleTier === "insufficient") {
return {
...noPlayProjectionResult("ft", "insufficient_sample"),
ftNote: "Insufficient sample",
ftSampleTier: ftSampleTier,
ftFullModel: false,
teamFullModel: false
};
}
const _provA = bbP3HistoryProvenance("A", _ctxRoot, "ft"), _provB = bbP3HistoryProvenance("B", _ctxRoot, "ft");
const aOverallAvg = getDateAwareOrFallbackAverage(aFTS, "A", "ft", _ctxRoot, league, config?.recencyWeights ?? null, "overall", "scored");
const bOverallAvg = getDateAwareOrFallbackAverage(bFTS, "B", "ft", _ctxRoot, league, config?.recencyWeights ?? null, "overall", "scored");
let aS_pre = aOverallAvg;
let bS_pre = bOverallAvg;
let aAllowed = getDateAwareOrFallbackAverage(aFTA, "A", "ft", _ctxRoot, league, config?.recencyWeights ?? null, "overall", "allowed");
let bAllowed = getDateAwareOrFallbackAverage(bFTA, "B", "ft", _ctxRoot, league, config?.recencyWeights ?? null, "overall", "allowed");
const _aAllowedCountFT = finiteCount(aFTA);
const _bAllowedCountFT = finiteCount(bFTA);
if (_aAllowedCountFT === 0) aAllowed = NaN;
if (_bAllowedCountFT === 0) bAllowed = NaN;
let aS, bS;
/* Design: The projected margin uses the full gap between the teams, so handicap picks are not pulled toward the
   underdog. */
/* Design: A team's points are its own scoring average plus the opponent's allowed average minus the league average. */
const _ftTeamBase = typeof bbLeagueTeamScoreBase === "function" ? bbLeagueTeamScoreBase(league, leagueBase) : leagueBase;
const _hcaA = bbHomeCourtSideAdjustment("A", _ctxRoot, league, "ft", 1);
const _hcaB = bbHomeCourtSideAdjustment("B", _ctxRoot, league, "ft", 1);
/* Design: A team on the second night of a back-to-back loses points from its projection. */
const _fatA = bbFatigueShift("A", _ctxRoot, league, "ft", 1), _fatB = bbFatigueShift("B", _ctxRoot, league, "ft", 1);
if ((_fatA.shift || _fatB.shift) && typeof engineDebug === "function") engineDebug("Fatigue applied (back-to-back)", { teamA: _fatA, teamB: _fatB });
const _ftFormula = bbFormulaInputs([ aS_pre, bAllowed, bS_pre, aAllowed ], _ftTeamBase, 30, _hcaA.shift + _fatA.shift, _hcaB.shift + _fatB.shift);
({a: aS, b: bS} = bbTeamPoints(_ftFormula));
const _advancedEligibilityFT = getAdvancedStatsEligibility(league, _ctxRoot.A, _ctxRoot.B, "ft", _ctxRoot);
let _advancedProjectionFT = {
eligible: false,
reason: _advancedEligibilityFT.reason || "advanced data unavailable"
};
if (_advancedEligibilityFT.eligible) {
/* Design: Advanced stats go live only through the evidence engine's own test. */
const _advFtProj = bbComputePaceAdjustedMatchupProjection(_advancedEligibilityFT.series.A, _advancedEligibilityFT.series.B, _advancedEligibilityFT.periodMinutes, _ctxRoot, "ft");
_advancedProjectionFT = _advFtProj && _advFtProj.eligible && bbStrictFinite(_advFtProj.projA) && bbStrictFinite(_advFtProj.projB) ? Object.assign({}, _advFtProj, {
eligible: true,
reason: "CHALLENGER_ONLY_NOT_SERVED"
}) : {
eligible: false,
reason: String(_advFtProj && _advFtProj.reason || "advanced projection unavailable")
};
}
if (typeof engineDebug === "function") engineDebug("FT projection source", {
league: league,
advancedReason: _advancedProjectionFT.reason || _advancedEligibilityFT.reason || "",
advancedSampleA: _advancedEligibilityFT.counts?.aOrtg || 0,
advancedSampleB: _advancedEligibilityFT.counts?.bOrtg || 0
});
/* before the adjustments: without the tired legs too */
const _bbPreInjA_FT = aS - _fatA.shift;
const _bbPreInjB_FT = bS - _fatB.shift;
const _aVolRatio = getCombinedOffDefVolatilityRatio(aFTS, bFTA, volLimit);
const _bVolRatio = getCombinedOffDefVolatilityRatio(bFTS, aFTA, volLimit);
const _aTotalSd = Number(_aVolRatio) * Number(volLimit);
const _bTotalSd = Number(_bVolRatio) * Number(volLimit);
const _ftVolInputsValid = Number.isFinite(_aVolRatio) && Number.isFinite(_bVolRatio) && Number.isFinite(volLimit) && volLimit > 0;
const _ftTotalVariance = _aTotalSd * _aTotalSd + _bTotalSd * _bTotalSd + 2 * BB_TEAM_SCORING_CORRELATION * _aTotalSd * _bTotalSd;
const _ftTotalSd = _ftVolInputsValid ? Math.sqrt(Math.max(0, _ftTotalVariance)) : NaN;
const _ftVolRatio = _ftVolInputsValid && Number.isFinite(_ftTotalSd) ? _ftTotalSd / volLimit : NaN;
let ftHasH2H = maybeReadH2HEnabled("ft", _ctxRoot?.h2hToggleSnapshot);
let projAFT = aS;
let projBFT = bS;
let _ftRealH2HWeight = 0;
let _ftPreAdjHw = 0, _ftPreAdjAvgA = NaN, _ftPreAdjAvgB = NaN;
