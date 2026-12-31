/* PART of index.html. */
var _advancedEligibilityH2 = getAdvancedStatsEligibility(league, root.A, root.B, "h2", root);
if (_advancedEligibilityH2.eligible) {
var _advancedProjectionH2 = bbComputePaceAdjustedMatchupProjection(_advancedEligibilityH2.series.A, _advancedEligibilityH2.series.B, _advancedEligibilityH2.periodMinutes, root, "h2");
if (_advancedProjectionH2.eligible) {
_advancedStatsH2Meta = {
source: "challenger_only_not_served",
role: "CHALLENGER_ONLY_NOT_SERVED_PENDING_OUT_OF_SAMPLE_VALIDATION",
challengerProjection: {
teamA: _advancedProjectionH2.projA,
teamB: _advancedProjectionH2.projB
},
period: "h2",
periodMinutes: _advancedEligibilityH2.periodMinutes,
expectedPossessions: _advancedProjectionH2.expectedPossessions,
expectedPacePer48: _advancedProjectionH2.expectedPacePer48,
matchupOrtgA: _advancedProjectionH2.matchupOrtgA,
matchupOrtgB: _advancedProjectionH2.matchupOrtgB,
sampleA: _advancedProjectionH2.sampleA,
sampleB: _advancedProjectionH2.sampleB
};
} else _advancedStatsH2Meta = {
reason: _advancedProjectionH2.reason || "period-native H2 projection unavailable"
};
} else _advancedStatsH2Meta = {
reason: _advancedEligibilityH2.reason || "period-native H2 history unavailable"
};
var volLimit = Number(getMarketVolLimit(league, "h2"));
var aVolRatio = getCombinedOffDefVolatilityRatio(aScored, bAllowed, volLimit);
var bVolRatio = getCombinedOffDefVolatilityRatio(bScored, aAllowed, volLimit);
var h2VolRatio = bbCombineCorrelatedTotalVolatilityRatio(aVolRatio, bVolRatio);
var h2Volatility = Number.isFinite(h2VolRatio) && Number.isFinite(volLimit) ? h2VolRatio * volLimit : NaN;
var h2h = getMassacreH2HSeries("h2", root.fixtureMeta || (typeof getCurrentFixtureMeta === "function" ? getCurrentFixtureMeta() : null), parsed, root);
var h2hA = h2h && h2h.competitionVerified === true && Array.isArray(h2h.A) ? h2h.A.slice(0, BB_H2H_WINDOW).filter(function(v) {
return bbStrictFinite(v) && Number(v) >= 0;
}).map(Number) : [];
var h2hB = h2h && h2h.competitionVerified === true && Array.isArray(h2h.B) ? h2h.B.slice(0, BB_H2H_WINDOW).filter(function(v) {
return bbStrictFinite(v) && Number(v) >= 0;
}).map(Number) : [];
var h2hWeights = h2h && Array.isArray(h2h.weights) ? h2h.weights.slice(0, h2hA.length) : null;
var h2hMean = function(arr) {
if (!h2hWeights || h2hWeights.length !== arr.length) return mean(arr);
var sv = 0, sw = 0;
arr.forEach(function(v, i) {
var w = Number(h2hWeights[i]);
if (Number.isFinite(w) && w > 0) {
sv += v * w;
sw += w;
}
});
return sw > 0 ? sv / sw : mean(arr);
};
var hasH2H = h2hA.length >= Number(BB_PROTECTED_EDGE_POLICY.h2h.minValid) && h2hB.length === h2hA.length;
var h2hWeight = 0;
if (hasH2H) {
var _h2H2HInputs = bbH2HWeightInputs(h2hA.length, h2hB.length, {
marketKey: "h2",
sampleTier: tier,
league: league,
enabled: true,
volRatio: Number.isFinite(h2VolRatio) ? Math.max(1, h2VolRatio) : 1,
injMultA: injMultA,
injMultB: injMultB,
temporalFactor: h2h.temporalFactor,
contextContinuityFactor: h2h.contextContinuityFactor
});
_h2Formula.h = _h2H2HInputs && [ h2hMean(h2hA), h2hMean(h2hB) ].concat(_h2H2HInputs);
h2hWeight = bbTeamPoints(_h2Formula).w;
}
var _hcaA2H = bbHomeCourtSideAdjustment("A", root, league, "h2", .5);
var _h2Rest = [ "A", "B" ].map(function(s) { return bbFatigueShift(s, root, league, "h2", .5).shift; });
var _hcaB2H = bbHomeCourtSideAdjustment("B", root, league, "h2", .5);
var _absenceH2 = bbAbsencePoints(.5) || [ 0, 0 ];
_h2Formula.y = [ (Number(_hcaA2H.shift) || 0) + _h2Rest[0] + _absenceH2[0], (Number(_hcaB2H.shift) || 0) + _h2Rest[1] + _absenceH2[1] ];
var _injuryConfigRawH2 = typeof getParam === "function" && bbStrictFinite(getParam("injuryMult", league, "h2")) ? Number(getParam("injuryMult", league, "h2")) : 1;
if (typeof TUNABLE_PARAM_REGISTRY !== "undefined" && TUNABLE_PARAM_REGISTRY.injuryMult) {
_injuryConfigRawH2 = clampNumber(_injuryConfigRawH2, Number(TUNABLE_PARAM_REGISTRY.injuryMult.min), Number(TUNABLE_PARAM_REGISTRY.injuryMult.max));
}
var injA = clampNumber(1 - (1 - clampNumber(bbStrictFinite(injMultA) ? Number(injMultA) : 1, .3, 1)) * _injuryConfigRawH2, .3, 1);
var injB = clampNumber(1 - (1 - clampNumber(bbStrictFinite(injMultB) ? Number(injMultB) : 1, .3, 1)) * _injuryConfigRawH2, .3, 1);
var injuryFactor = Number(getParam("injuryOppBoostFactor", league, "h2"));
if (!Number.isFinite(injuryFactor)) injuryFactor = INJURY_OPPONENT_BOOST_FACTOR;
if (injA < 1 || injB < 1) _h2Formula.i = [ injA, injB, injuryFactor ];
var _h2Pre = bbTeamPoints(Object.assign({}, _h2Formula, { y: null, i: null }));
_h2Points = bbTeamPoints(_h2Formula);
projA = _h2Points.a;
projB = _h2Points.b;
