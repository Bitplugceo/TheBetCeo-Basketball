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
let _ftAppliedH2h = null;
if (ftHasH2H) {
const massacreH2H = getMassacreH2HSeries("ft", _ctxRoot.fixtureMeta || getCurrentFixtureMeta(), parsed, _ctxRoot);
const _verifiedH2HPair = massacreH2H.competitionVerified === true && massacreH2H.A.length >= BB_H2H_MIN_MEETINGS && massacreH2H.B.length === massacreH2H.A.length;
const decayH2HA = _verifiedH2HPair ? massacreH2H.A.slice(0, BB_H2H_WINDOW) : [];
const decayH2HB = _verifiedH2HPair ? massacreH2H.B.slice(0, BB_H2H_WINDOW) : [];
const _ftH2hRaw = bbStrictFinite(config?.h2hFactor) ? Number(config.h2hFactor) : Number(getParam("h2hFactor", league, "ft") ?? 1);
const _ftH2hFactor = clampNumber(_ftH2hRaw, Number(TUNABLE_PARAM_REGISTRY.h2hFactor.min), Number(TUNABLE_PARAM_REGISTRY.h2hFactor.max));
_ftAppliedH2h = _ftH2hFactor;
const _ftH2hW = Array.isArray(massacreH2H.weights) ? massacreH2H.weights.slice(0, decayH2HA.length) : massacreH2H.weights;
const avgH2HA = _ftH2hW && _ftH2hW.length === decayH2HA.length ? (() => {
let sv = 0, sw = 0;
for (let i = 0; i < decayH2HA.length; i++) {
const v = Number(decayH2HA[i]), w = Number(_ftH2hW[i]);
if (bbStrictFinite(v) && bbStrictFinite(w) && w > 0) {
sv += v * w;
sw += w;
}
}
return sw > 0 ? sv / sw : avgOrNaN(decayH2HA, _ftH2hW, league, "ft");
})() : avgOrNaN(decayH2HA, _ftH2hW, league, "ft");
const avgH2HB = _ftH2hW && _ftH2hW.length === decayH2HB.length ? (() => {
let sv = 0, sw = 0;
for (let i = 0; i < decayH2HB.length; i++) {
const v = Number(decayH2HB[i]), w = Number(_ftH2hW[i]);
if (bbStrictFinite(v) && bbStrictFinite(w) && w > 0) {
sv += v * w;
sw += w;
}
}
return sw > 0 ? sv / sw : avgOrNaN(decayH2HB, _ftH2hW, league, "ft");
})() : avgOrNaN(decayH2HB, _ftH2hW, league, "ft");
const _h2hDivergence = bbStrictFinite(avgH2HA) && bbStrictFinite(avgH2HB) && bbStrictFinite(aS) && bbStrictFinite(bS) ? Math.max(Math.abs(Number(avgH2HA) - Number(aS)), Math.abs(Number(avgH2HB) - Number(bS))) : 0;
const _hwCtx = {
marketKey: "ft",
sampleTier: ftSampleTier,
divergence: _h2hDivergence,
league: league,
h2hFactor: _ftH2hFactor,
injMultA: injMultA,
injMultB: injMultB,
volRatio: _ftVolRatio,
blowoutGap: Math.abs(aS - bS),
temporalFactor: massacreH2H.temporalFactor,
contextContinuityFactor: massacreH2H.contextContinuityFactor,
enabled: ftHasH2H
};
const _ftH2HInputs = bbH2HWeightInputs(decayH2HA.length, decayH2HB.length, _hwCtx);
_ftFormula.h = _ftH2HInputs && [ avgH2HA, avgH2HB ].concat(_ftH2HInputs);
const {a: _ftTiltedA, b: _ftTiltedB, w: hw} = bbTeamPoints(_ftFormula);
ftHasH2H = hw > 0;
assertInvariant(bbStrictFinite(hw) && hw >= 0 && hw <= 1, "ft.h2hWeight out of [0,1]", {
hw: hw,
league: league,
decayHA: decayH2HA.length,
decayHB: decayH2HB.length
});
projAFT = _ftTiltedA;
projBFT = _ftTiltedB;
_ftRealH2HWeight = hw;
_ftPreAdjHw = getH2HWeight(decayH2HA.length, decayH2HB.length, {
..._hwCtx,
injMultA: 1,
injMultB: 1
});
_ftPreAdjAvgA = avgH2HA;
_ftPreAdjAvgB = avgH2HB;
}
const _injOppBoostFactor = bbStrictFinite(config?.injuryOppBoostFactor) ? Number(config.injuryOppBoostFactor) : getParam("injuryOppBoostFactor", league, "ft") ?? INJURY_OPPONENT_BOOST_FACTOR;
if (injMultA < 1 || injMultB < 1) _ftFormula.i = [ injMultA, injMultB, bbStrictFinite(_injOppBoostFactor) ? Number(_injOppBoostFactor) : 0 ];
const _absence = bbAbsencePoints(1);
if (_absence) _ftFormula.y = _absence;
({a: projAFT, b: projBFT} = bbTeamPoints(_ftFormula));
aS = projAFT;
bS = projBFT;
let ftProj = bbStrictFinite(projAFT) && bbStrictFinite(projBFT) ? projAFT + projBFT : NaN;
assertInvariant(bbStrictFinite(ftProj) && ftProj >= 0, "ft.ftProj invalid", {
ftProj: ftProj,
projAFT: projAFT,
projBFT: projBFT,
league: league
});
const _preAdjFT = bbPreAdjustmentPair(_bbPreInjA_FT, _bbPreInjB_FT, ftHasH2H ? _ftPreAdjHw : 0, _ftPreAdjAvgA, _ftPreAdjAvgB);
const _rawAllowedAvgA = getDateAwareOrFallbackAverage(aFTA, "A", "ft", _ctxRoot, league, config?.recencyWeights ?? null, "overall", "allowed");
const _rawAllowedAvgB = getDateAwareOrFallbackAverage(bFTA, "B", "ft", _ctxRoot, league, config?.recencyWeights ?? null, "overall", "allowed");
const synNetA = bbStrictFinite(aOverallAvg) && bbStrictFinite(_rawAllowedAvgA) ? Number(aOverallAvg) - Number(_rawAllowedAvgA) : NaN;
const synNetB = bbStrictFinite(bOverallAvg) && bbStrictFinite(_rawAllowedAvgB) ? Number(bOverallAvg) - Number(_rawAllowedAvgB) : NaN;
const _otMargin = bbStrictFinite(projAFT) && bbStrictFinite(projBFT) ? Number(projAFT) - Number(projBFT) : null;
const otAllow = typeof bbOtAllowance === "function" ? bbOtAllowance(league, "ft", _otMargin) : 0;
const _otAllowA = typeof bbOtAllowance === "function" ? bbOtAllowance(league, "team_a", _otMargin) : 0;
const _otAllowB = typeof bbOtAllowance === "function" ? bbOtAllowance(league, "team_b", _otMargin) : 0;
const ftEdge = bbStrictFinite(ftProj) && bbStrictFinite(lines.ftLine) && lines.ftLine > 0 ? ftProj - lines.ftLine + otAllow : NaN;
const aEdge = bbStrictFinite(projAFT) && bbStrictFinite(lines.aLine) && lines.aLine > 0 ? projAFT - lines.aLine + _otAllowA : NaN;
const bEdge = bbStrictFinite(projBFT) && bbStrictFinite(lines.bLine) && lines.bLine > 0 ? projBFT - lines.bLine + _otAllowB : NaN;
return sanitizePredictionResult({
eb: eb,
appliedConfig: { h2hFactor: _ftAppliedH2h, injuryMult: _injuryConfigScale },
formula: _ftFormula,
projAFT: projAFT,
projBFT: projBFT,
ftProj: ftProj,
homeCourtAdjustment: {
A: _hcaA,
B: _hcaB
},
preAdjustmentProjAFT: _preAdjFT.a,
preAdjustmentProjBFT: _preAdjFT.b,
preAdjustmentFtProj: _preAdjFT.total,
ftSampleTier: ftSampleTier,
ftHasH2H: ftHasH2H,
ftEdge: ftEdge,
otAllowFt: otAllow,
otAllowA: _otAllowA,
otAllowB: _otAllowB,
aEdge: aEdge,
bEdge: bEdge,
marginVol: _ftVolInputsValid ? Math.sqrt(Math.max(0, _aTotalSd * _aTotalSd + _bTotalSd * _bTotalSd - 2 * BB_TEAM_SCORING_CORRELATION * _aTotalSd * _bTotalSd)) : NaN,
ftFullModel: ftSampleTier === "full",
teamFullModel: ftSampleTier === "full",
ftProjectionOnly: false,
blowoutGap: Number.isFinite(projAFT) && Number.isFinite(projBFT) ? Math.abs(projAFT - projBFT) : NaN,
aS: aS,
bS: bS,
aScores: aFTS,
bScores: bFTS,
historyProvenance: {
A: _provA,
B: _provB
},
defensiveFloorFlag: bbStrictFinite(aAllowed) && aAllowed <= leagueBase * .92 || bbStrictFinite(bAllowed) && bAllowed <= leagueBase * .92,
synNetA: synNetA,
synNetB: synNetB,
aVol: _aVolRatio * volLimit,
bVol: _bVolRatio * volLimit,
ftVolRatio: _ftVolRatio,
ftH2HWeight: bbStrictFinite(_ftRealH2HWeight) ? _ftRealH2HWeight : 0,
advancedStatsEligibleFT: _advancedProjectionFT.eligible === true,
advancedStatsRoleFT: _advancedProjectionFT.eligible === true ? "CHALLENGER_ONLY_NOT_SERVED_PENDING_OUT_OF_SAMPLE_VALIDATION" : "UNAVAILABLE",
advancedStatsChallengerFT: _advancedProjectionFT.eligible === true ? {
projA: _advancedProjectionFT.projA,
projB: _advancedProjectionFT.projB,
expectedPacePer48: _advancedProjectionFT.expectedPacePer48,
expectedPossessions: _advancedProjectionFT.expectedPossessions,
sampleA: _advancedProjectionFT.sampleA,
sampleB: _advancedProjectionFT.sampleB,
efficiencyMethod: _advancedProjectionFT.efficiencyMethod || null
} : null,
advancedStatsReason: _advancedProjectionFT.eligible ? "Advanced possession projection is eligible but challenger-only; baseline remains served until chronological out-of-sample superiority is demonstrated." : String(_advancedProjectionFT.reason || _advancedEligibilityFT.reason || "Advanced observations unavailable; existing score-input projection retained."),

}, "ft");
}
