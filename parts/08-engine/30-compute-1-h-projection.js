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
const _h1TotalVariance = _aTotalSd1 * _aTotalSd1 + _bTotalSd1 * _bTotalSd1 + 2 * BB_TEAM_SCORING_CORRELATION * _aTotalSd1 * _bTotalSd1;
const _h1TotalSd = _h1VolInputsValid ? Math.sqrt(Math.max(0, _h1TotalVariance)) : NaN;
const combinedVol = _h1VolInputsValid && Number.isFinite(_h1TotalSd) ? _h1TotalSd / volLimit : NaN;
let h1HasH2H = maybeReadH2HEnabled("h1", _ctxRoot?.h2hToggleSnapshot);
let _h1PreAdjHw = 0, _h1PreAdjAvgA = NaN, _h1PreAdjAvgB = NaN;
let _h1AppliedH2h = null;
if (h1HasH2H) {
const massacreH2H = getMassacreH2HSeries("h1", _ctxRoot.fixtureMeta || getCurrentFixtureMeta(), parsed, _ctxRoot);
const _verifiedH2HPair = massacreH2H.competitionVerified === true && massacreH2H.A.length >= BB_H2H_MIN_MEETINGS && massacreH2H.B.length === massacreH2H.A.length;
const decayH2HA = _verifiedH2HPair ? massacreH2H.A.slice(0, BB_H2H_WINDOW) : [];
const decayH2HB = _verifiedH2HPair ? massacreH2H.B.slice(0, BB_H2H_WINDOW) : [];
const _h1H2hRaw = bbStrictFinite(config?.h2hFactor) ? Number(config.h2hFactor) : Number(getParam("h2hFactor", league, "h1") ?? 1);
const _h1H2hFactor = clampNumber(_h1H2hRaw, Number(TUNABLE_PARAM_REGISTRY.h2hFactor.min), Number(TUNABLE_PARAM_REGISTRY.h2hFactor.max));
_h1AppliedH2h = _h1H2hFactor;
const _h1H2hW = Array.isArray(massacreH2H.weights) ? massacreH2H.weights.slice(0, decayH2HA.length) : massacreH2H.weights;
const avgH2HA = _h1H2hW && _h1H2hW.length === decayH2HA.length ? (() => {
let sv = 0, sw = 0;
for (let i = 0; i < decayH2HA.length; i++) {
const v = Number(decayH2HA[i]), w = Number(_h1H2hW[i]);
if (bbStrictFinite(v) && bbStrictFinite(w) && w > 0) {
sv += v * w;
sw += w;
}
}
return sw > 0 ? sv / sw : avgOrNaN(decayH2HA, _h1H2hW, league, "h1");
})() : avgOrNaN(decayH2HA, _h1H2hW, league, "h1");
const avgH2HB = _h1H2hW && _h1H2hW.length === decayH2HB.length ? (() => {
let sv = 0, sw = 0;
for (let i = 0; i < decayH2HB.length; i++) {
const v = Number(decayH2HB[i]), w = Number(_h1H2hW[i]);
if (bbStrictFinite(v) && bbStrictFinite(w) && w > 0) {
sv += v * w;
sw += w;
}
}
return sw > 0 ? sv / sw : avgOrNaN(decayH2HB, _h1H2hW, league, "h1");
})() : avgOrNaN(decayH2HB, _h1H2hW, league, "h1");
const _h2hDivergence1 = bbStrictFinite(avgH2HA) && bbStrictFinite(avgH2HB) && bbStrictFinite(projA1H) && bbStrictFinite(projB1H) ? Math.max(Math.abs(Number(avgH2HA) - Number(projA1H)), Math.abs(Number(avgH2HB) - Number(projB1H))) : 0;
const _hwCtx1 = {
marketKey: "h1",
sampleTier: h1SampleTier,
divergence: _h2hDivergence1,
league: league,
h2hFactor: _h1H2hFactor,
enabled: h1HasH2H,
injMultA: injMultA,
injMultB: injMultB,
volRatio: combinedVol,
blowoutGap: Math.abs(projA1H - projB1H),
temporalFactor: massacreH2H.temporalFactor,
contextContinuityFactor: massacreH2H.contextContinuityFactor
};
const _h1H2HInputs = bbH2HWeightInputs(decayH2HA.length, decayH2HB.length, _hwCtx1);
_h1Formula.h = _h1H2HInputs && [ avgH2HA, avgH2HB ].concat(_h1H2HInputs);
const hw = bbTeamPoints(_h1Formula).w;
h1HasH2H = hw > 0;
assertInvariant(bbStrictFinite(hw) && hw >= 0 && hw <= 1, "h1.h2hWeight out of [0,1]", {
hw: hw,
league: league,
decayHA: decayH2HA.length,
decayHB: decayH2HB.length
});
_h1PreAdjHw = getH2HWeight(decayH2HA.length, decayH2HB.length, {
..._hwCtx1,
injMultA: 1,
injMultB: 1
});
_h1PreAdjAvgA = avgH2HA;
_h1PreAdjAvgB = avgH2HB;
}
const _injOppBoostFactorH1 = bbStrictFinite(config?.injuryOppBoostFactor) ? Number(config.injuryOppBoostFactor) : getParam("injuryOppBoostFactor", league, "h1") ?? INJURY_OPPONENT_BOOST_FACTOR;
if (injMultA < 1 || injMultB < 1) _h1Formula.i = [ injMultA, injMultB, bbStrictFinite(_injOppBoostFactorH1) ? Number(_injOppBoostFactorH1) : 0 ];
const _absenceH1 = bbAbsencePoints(.5);
if (_absenceH1) _h1Formula.y = _absenceH1;
({a: projA1H, b: projB1H} = bbTeamPoints(_h1Formula));
let h1Proj = bbStrictFinite(projA1H) && bbStrictFinite(projB1H) ? projA1H + projB1H : NaN;
assertInvariant(bbStrictFinite(h1Proj) && h1Proj >= 0, "h1.h1Proj invalid", {
h1Proj: h1Proj,
projA1H: projA1H,
projB1H: projB1H,
league: league
});
const _preAdjH1 = bbPreAdjustmentPair(_bbPreInjA_H1 - bbFatigueShift("A", _ctxRoot, league, "h1", .5).shift, _bbPreInjB_H1 - bbFatigueShift("B", _ctxRoot, league, "h1", .5).shift, h1HasH2H ? _h1PreAdjHw : 0, _h1PreAdjAvgA, _h1PreAdjAvgB);
const h1Edge = bbStrictFinite(h1Proj) && bbStrictFinite(lines.h1Line) && lines.h1Line > 0 ? h1Proj - lines.h1Line : NaN;
return sanitizePredictionResult({
h1Proj: h1Proj,
appliedConfig: { h2hFactor: _h1AppliedH2h, injuryMult: _injuryConfigScale1H },
formula: _h1Formula,
homeCourtAdjustment: {
A: _hcaA1H,
B: _hcaB1H
},
preAdjustmentProjA1H: _preAdjH1.a,
preAdjustmentProjB1H: _preAdjH1.b,
preAdjustmentH1Proj: _preAdjH1.total,
h1Edge: h1Edge,
projA1H: projA1H,
projB1H: projB1H,
h1SampleTier: h1SampleTier,
historyProvenance: {
A: _provA1H,
B: _provB1H
},
h1HasH2H: h1HasH2H,
h1ProjectionOnly: false,
h1FullModel: h1SampleTier === "full",
advancedStats1HMeta: _advancedStatsH1Meta,
defensiveFloorFlag: bbStrictFinite(aAllowed) && aAllowed <= leagueBase1H * .92 || bbStrictFinite(bAllowed) && bAllowed <= leagueBase1H * .92,
aVol1: aVol1,
bVol1: bVol1,
h1VolRatio: combinedVol,
aS1: projA1H,
bS1: projB1H,

}, "h1");
}
const BB_H1_VOL_SCALE_PRIOR = Math.SQRT1_2;
const BB_H2_VOL_SCALE_PRIOR = Math.SQRT1_2;
function getMarketVolLimit(league, marketKey) {
const lk = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league) : String(league || "").toLowerCase().trim();
const baseRaw = typeof getLeagueVolLimit === "function" ? getLeagueVolLimit(lk) : NaN;
const base = Number(baseRaw);
if (!Number.isFinite(base) || base <= 0) return NaN;
const key = String(marketKey || "").toLowerCase();
if (key === "hq" || key === "lq") return base * Math.SQRT2 / BB_TOTAL_SD_FACTOR * BB_QX.volScale;
if (/^q[1-4]$/.test(key)) return base * Math.SQRT2 / BB_TOTAL_SD_FACTOR * BB_QX.volScale * BB_QX.singleQuarterSpread;
if (/^q1_team_[ab]$/.test(key)) return base / BB_TOTAL_SD_FACTOR * BB_QX.volScale * BB_QX.singleQuarterSpread;
if (key === "team_a" || key === "team_b") return base / BB_TOTAL_SD_FACTOR;
if (key === "h1" || key === "h1_team_a" || key === "h1_team_b") {
/* Design: First-half volatility uses the fixed square root of one half. */
const h1Scale = BB_H1_VOL_SCALE_PRIOR;
return key === "h1" ? base * h1Scale : base * h1Scale / BB_TOTAL_SD_FACTOR;
}
if (key === "h2") return base * BB_H2_VOL_SCALE_PRIOR;
if (key === "winner" || key === "handicap") return base * Math.sqrt((1 - BB_TEAM_SCORING_CORRELATION) / (1 + BB_TEAM_SCORING_CORRELATION));
return key === "ft" || key === "w_ou" ? base : NaN;
}
function getSeasonYearForDateAndLeague(dateObj, league) {
const year = dateObj.getUTCFullYear();
const month = dateObj.getUTCMonth();
const l = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league) : String(league || "").toLowerCase().trim();
const LEAGUE_SEASON_START_MONTH = BB_SEASON_START_MONTH;
if (Object.prototype.hasOwnProperty.call(LEAGUE_SEASON_START_MONTH, l)) {
const startMonth = LEAGUE_SEASON_START_MONTH[l];
return month >= startMonth ? year + 1 : year;
}
if ([ "wnba", "wnba_pre" ].includes(l) && month < 4) return year - 1;
if ([ "wnba", "wnba_pre" ].includes(l)) return year;
const singleYearLeagues = BB_SINGLE_YEAR_LEAGUES;
if (singleYearLeagues.includes(l)) return year;
return month < 8 ? year - 1 : year;
}
