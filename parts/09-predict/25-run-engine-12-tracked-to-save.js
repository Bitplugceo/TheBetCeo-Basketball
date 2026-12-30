/* PART of index.html. Inside bbRunEngineImpl, piece 12 of 14. */
const trackedToSave = buildResultRows({
table: table,
finalPicks: finalPicksForDisplay,
lockIdx: lockIdx,
fixtureMeta: fixtureMeta,
finalLines: finalLines,
league: league,
diagnostics: {
phase2Activation: phase2Activation,
ftSampleTier: ftCalc.ftSampleTier,
h1SampleTier: h1Calc.h1SampleTier,
recencyWeightsByMarket: {
ft: _runFTWeights.slice(),
team_a: _runFTWeights.slice(),
team_b: _runFTWeights.slice(),
winner: _runFTWeights.slice(),
hq: _runFTWeights.slice(),
lq: _runFTWeights.slice(),
q1: _runFTWeights.slice(),
q2: _runFTWeights.slice(),
q3: _runFTWeights.slice(),
q4: _runFTWeights.slice(),
h1: _runH1Weights.slice(),
h1_team_a: _runH1Weights.slice(),
h1_team_b: _runH1Weights.slice()
},
appliedConfig: {
ft: _appliedCfg(ftCalc && ftCalc.appliedConfig),
h1: _appliedCfg(h1Calc && h1Calc.appliedConfig)
},
ftProjectionOnly: ftCalc.ftProjectionOnly,
h1ProjectionOnly: h1Calc.h1ProjectionOnly,
ftHasH2H: ftCalc.ftHasH2H,
h1HasH2H: h1Calc.h1HasH2H,
defensiveFloorFlag: ftCalc.defensiveFloorFlag,
h1DefensiveFloorFlag: h1Calc.defensiveFloorFlag,
blowoutGap: ftCalc.blowoutGap,
volatilityBlock: ftCalc.volatilityBlock,
trap: ftTrap,
h1Trap: h1Trap,
aVol: ftCalc.aVol,
bVol: ftCalc.bVol,
aVol1: h1Calc.aVol1,
bVol1: h1Calc.bVol1,
netA: typeof netA !== "undefined" ? Number(netA) : null,
netB: typeof netB !== "undefined" ? Number(netB) : null,
injMultA: bbInjMult(g_injA),
injMultB: bbInjMult(g_injB),
injuryAdjustment: function() {
const s = i => !i ? "none" : i.fetchFailed ? "failed_no_haircut" : i.emptyFeed ? "empty_feed_no_haircut" : Number(i.scoringMult) < .999 ? "told_not_applied" : i.countsConfirmed ? "confirmed_none" : "none";
const m = i => i && bbStrictFinite(i.scoringMult) ? Number(i.scoringMult).toFixed(3) : "1.000";
return "A:" + s(g_injA) + "(" + m(g_injA) + ")|B:" + s(g_injB) + "(" + m(g_injB) + ")";
}(),
ftFullModel: ftCalc.ftFullModel,
h1FullModel: h1Calc.h1FullModel,
teamFullModel: ftCalc.teamFullModel,
ftNoPlayReason: ftCalc.noPlayReason || null,
h1NoPlayReason: h1Calc.noPlayReason || null,
ftInputCheck: validateRequiredPredictionData(league, "ft", parsed, AppState.context?.data || null),
h1InputCheck: validateRequiredPredictionData(league, "h1", parsed, AppState.context?.data || null),
ftProjectionDiagnostic: ftCalc.projectionDiagnostic || null,
h1ProjectionDiagnostic: h1Calc.projectionDiagnostic || null,
ftHomeCourtAdjustment: ftCalc.homeCourtAdjustment || null,
h1HomeCourtAdjustment: h1Calc.homeCourtAdjustment || null
}
});
