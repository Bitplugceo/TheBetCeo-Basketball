/* PART of index.html. */
function compute1HProjection({league: league, parsed: parsed, lines: lines, injMultA: injMultA = 1, injMultB: injMultB = 1, config: config = {}, contextData: contextData = null}) {
const _ctxRoot = contextData || (typeof AppState !== "undefined" ? AppState.context?.data : null) || {};
const _injuryConfigRaw1H = bbStrictFinite(config?.injuryMult) ? Number(config.injuryMult) : 1;
const _injuryConfigScale1H = clampNumber(_injuryConfigRaw1H, Number(TUNABLE_PARAM_REGISTRY.injuryMult.min), Number(TUNABLE_PARAM_REGISTRY.injuryMult.max));
injMultA = clampNumber(1 - (1 - clampNumber(bbStrictFinite(injMultA) ? Number(injMultA) : 1, .3, 1)) * _injuryConfigScale1H, .3, 1);
injMultB = clampNumber(1 - (1 - clampNumber(bbStrictFinite(injMultB) ? Number(injMultB) : 1, .3, 1)) * _injuryConfigScale1H, .3, 1);
const _requiredData1H = validateRequiredPredictionData(league, "h1", parsed, _ctxRoot);
if (!_requiredData1H.ok) {
if (typeof engineDebug === "function") engineDebug("NO PLAY: required H1 full statistics unavailable", _requiredData1H);
return {
...noPlayProjectionResult("h1", _requiredData1H.reason),
h1SampleTier: "insufficient",
h1ProjectionOnly: false,
h1FullModel: false,
aVol1: NaN,
bVol1: NaN,
aS1: NaN,
bS1: NaN
};
}
const eb = getLeagueScoreBase(league);
const volLimit = getMarketVolLimit(league, "h1");
let aS1 = getManualSeries("A", "h1", parsed, _ctxRoot, league, 5);
let bS1 = getManualSeries("B", "h1", parsed, _ctxRoot, league, 5);
let aA1 = getManualAllowedSeries("A", "h1", parsed, _ctxRoot, league, 5);
let bA1 = getManualAllowedSeries("B", "h1", parsed, _ctxRoot, league, 5);
const _dateAwareAvgA1 = getDateAwareOrFallbackAverage(aS1, "A", "h1", _ctxRoot, league, config?.recencyWeights ?? null);
const _dateAwareAvgB1 = getDateAwareOrFallbackAverage(bS1, "B", "h1", _ctxRoot, league, config?.recencyWeights ?? null);
const _provA1H = bbP3HistoryProvenance("A", _ctxRoot, "h1"), _provB1H = bbP3HistoryProvenance("B", _ctxRoot, "h1");
let h1SampleTier = getSampleTier(aS1, bS1, aA1, bA1);
if (h1SampleTier === "insufficient") {
return {
...noPlayProjectionResult("h1", "insufficient_sample"),
h1SampleTier: h1SampleTier,
historyProvenance: {
A: _provA1H,
B: _provB1H
},
h1HasH2H: false,
h1ProjectionOnly: true,
h1FullModel: false,
defensiveFloorFlag: false,
aVol1: NaN,
bVol1: NaN,
aS1: NaN,
bS1: NaN
};
}
const leagueBase1H = bbStrictFinite(eb) ? eb / 4 : 55;
let aS_pre = _dateAwareAvgA1;
let bS_pre = _dateAwareAvgB1;
let aAllowed = getDateAwareOrFallbackAverage(aA1, "A", "h1", _ctxRoot, league, config?.recencyWeights ?? null, "overall", "allowed");
let bAllowed = getDateAwareOrFallbackAverage(bA1, "B", "h1", _ctxRoot, league, config?.recencyWeights ?? null, "overall", "allowed");
const _aAllowedCount1H = finiteCount(aA1);
const _bAllowedCount1H = finiteCount(bA1);
if (_aAllowedCount1H === 0) aAllowed = NaN;
if (_bAllowedCount1H === 0) bAllowed = NaN;
let projA1H, projB1H;
/* Design: First-half team points work like the full game's. */
const _h1TeamBase = typeof bbLeagueTeamScoreBase === "function" ? bbLeagueTeamScoreBase(league, leagueBase1H, "h1") : leagueBase1H;
const _hcaA1H = bbHomeCourtSideAdjustment("A", _ctxRoot, league, "h1", .5);
const _hcaB1H = bbHomeCourtSideAdjustment("B", _ctxRoot, league, "h1", .5);
const _h1Formula = bbFormulaInputs([ aS_pre, bAllowed, bS_pre, aAllowed ], _h1TeamBase, 15, _hcaA1H.shift + bbFatigueShift("A", _ctxRoot, league, "h1", .5).shift, _hcaB1H.shift + bbFatigueShift("B", _ctxRoot, league, "h1", .5).shift);
({a: projA1H, b: projB1H} = bbTeamPoints(_h1Formula));
let _advancedStatsH1Meta = {
reason: "period-native possession observations unavailable; existing score/period model retained"
};
const _advancedEligibilityH1 = getAdvancedStatsEligibility(league, _ctxRoot.A, _ctxRoot.B, "h1", _ctxRoot);
if (_advancedEligibilityH1.eligible) {
const _advancedProjectionH1 = bbComputePaceAdjustedMatchupProjection(_advancedEligibilityH1.series.A, _advancedEligibilityH1.series.B, _advancedEligibilityH1.periodMinutes, _ctxRoot, "h1");
if (_advancedProjectionH1.eligible) {
_advancedStatsH1Meta = {
source: "challenger_only_not_served",
role: "CHALLENGER_ONLY_NOT_SERVED_PENDING_OUT_OF_SAMPLE_VALIDATION",
challengerProjection: {
teamA: _advancedProjectionH1.projA,
teamB: _advancedProjectionH1.projB
},
period: "h1",
periodMinutes: _advancedEligibilityH1.periodMinutes,
expectedPossessions: _advancedProjectionH1.expectedPossessions,
expectedPacePer48: _advancedProjectionH1.expectedPacePer48,
matchupOrtgA: _advancedProjectionH1.matchupOrtgA,
matchupOrtgB: _advancedProjectionH1.matchupOrtgB,
sampleA: _advancedProjectionH1.sampleA,
sampleB: _advancedProjectionH1.sampleB
};
} else _advancedStatsH1Meta = {
reason: _advancedProjectionH1.reason || "period-native H1 projection unavailable"
};
} else _advancedStatsH1Meta = {
reason: _advancedEligibilityH1.reason || "period-native H1 history unavailable"
};
const _bbPreInjA_H1 = projA1H;
const _bbPreInjB_H1 = projB1H;
const aVol1 = getCombinedOffDefVolatilityRatio(aS1, bA1, volLimit);
const bVol1 = getCombinedOffDefVolatilityRatio(bS1, aA1, volLimit);
const _aTotalSd1 = Number(aVol1) * Number(volLimit);
const _bTotalSd1 = Number(bVol1) * Number(volLimit);
const _h1VolInputsValid = Number.isFinite(aVol1) && Number.isFinite(bVol1) && Number.isFinite(volLimit) && volLimit > 0;
