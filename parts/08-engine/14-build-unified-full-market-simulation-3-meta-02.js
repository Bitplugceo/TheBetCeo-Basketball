/* PART of index.html. Inside bbBuildUnifiedFullMarketSimulation, piece 3 of 3. */
sd: handicapP.forecastErrorSD || null,
scope: handicapP.scope || null
},
q1: {
n: q1TotalP.forecastErrorN || 0,
sd: q1TotalP.forecastErrorSD || null,
scope: q1TotalP.scope || null
},
q2: {
n: q2TotalP.forecastErrorN || 0,
sd: q2TotalP.forecastErrorSD || null,
scope: q2TotalP.scope || null
},
q3: {
n: q3TotalP.forecastErrorN || 0,
sd: q3TotalP.forecastErrorSD || null,
scope: q3TotalP.scope || null
},
q4: {
n: q4TotalP.forecastErrorN || 0,
sd: q4TotalP.forecastErrorSD || null,
scope: q4TotalP.scope || null
},
hq: {
n: hqP.forecastErrorN || 0,
sd: hqP.forecastErrorSD || null,
scope: hqP.scope || null
},
lq: {
n: lqP.forecastErrorN || 0,
sd: lqP.forecastErrorSD || null,
scope: lqP.scope || null
}
},
additionalMarketForecastErrors: Object.keys(qTeamParams).reduce(function(o, mk) {
o[mk] = {
source: qTeamParams[mk].source,
n: qTeamParams[mk].forecastErrorN || 0,
sd: qTeamParams[mk].forecastErrorSD || null,
scope: qTeamParams[mk].scope || null
};
return o;
}, {}),
independentH2Used: hasH2 === true,
independentQuarterSimulationUsed: quarterEnabled && !hasH1 && !hasH2,
q1P1ProjectionUsed: {
teamA: q1ProjectionUsedA,
teamB: q1ProjectionUsedB
},
periodScoreIdentity: {
h1PlusH2EqualsRegulationFT: useH1 || hasH2,
periodsIndependent: false,
crossMarketConsistency: "JOINT_STOCHASTIC_REGULATION_SCORE_ALLOCATION; H1_PLUS_H2_EQUALS_REGULATION_FT_PER_ROW",
h2UncertaintySource: "legacy_team_split_prior",
h2UncertaintySd: null,
quartersSumToRegulationFT: quarterEnabled,
quarterToHalfIdentity: quarterEnabled && (useH1 || hasH2),
h1TeamA: useH1 && hasH1,
h2ScoreSplitAvailable: hasH1 || hasH2,
fullGameIncludesOvertime: false
},
rawTeamCorrelation: rawRho,
rawHalfTeamCorrelation: rawH1Rho,
...function() {
var own = function(x) { return x && x.calibrationApplied === true && bbStrictFinite(x.bias) ? Number(x.bias) : 0; }, inp = forecastErrorMarketInputs;
return { analyticMeanTeamA: aMean + own(inp.team_a), analyticMeanTeamB: bMean + own(inp.team_b), analyticMeanTotal: aMean + bMean + own(inp.ft) };
}(),
meanTeamA: _bbSimMean(marketSamples.team_a || samples.team_a),
meanTeamB: _bbSimMean(marketSamples.team_b || samples.team_b),
meanRegulationTeamA: _bbSimMean(marketSamples.team_a || samples.regulation_team_a),
meanRegulationTeamB: _bbSimMean(marketSamples.team_b || samples.regulation_team_b),
baseTeamAProjection: baseAMean,
baseTeamBProjection: baseBMean,
meanFT: _bbSimMean(marketSamples.ft || samples.ft),
regulationMeanFT: _bbSimMean(marketSamples.ft || samples.ft),
overtimeAllowance: {
teamA: _otTeamA,
teamB: _otTeamB,
total: _otTotal,
formatKnown: _otFormatKnown,
method: _otFormatKnown ? "deterministic_competition_expected_points_allowance" : "UNAVAILABLE_UNKNOWN_REGULATION_FORMAT",
varianceEstimated: false,
scope: "FULL_GAME_TEAM_WINNER_HANDICAP_ONLY"
},
rawMarginMean: rawMarginMean,
marginTarget: Number.isFinite(marginTarget) ? marginTarget : null,
marginShift: marginShift,
marginIsScoreConsistent: true,
quarterTeamAShares: aShape,
quarterTeamBShares: bShape,
preSimulationMarketCorrections: {
hq: 0,
lq: 0,
scope: "NOT_APPLIED_INDEPENDENTLY_TO_PRESERVE_QUARTER_SCORE_IDENTITIES"
}
};
