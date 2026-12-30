/* PART of index.html. Inside bbRunEngineImpl, piece 8 of 14. */
const _q1TeamAG = _q1TeamGrade("q1_team_a", q1TeamAQ, finalLines.q1aLine);
const _q1TeamBG = _q1TeamGrade("q1_team_b", q1TeamBQ, finalLines.q1bLine);
const _qG = {};
[ "q1", "q2", "q3", "q4" ].forEach(k => {
_qG[k] = _qxGrade(k, qQ[k], finalLines[k + "Line"]);
});
const phase2Activation = typeof getPhase2ActivationState === "function" ? getPhase2ActivationState() : null;
const netA = bbStrictFinite(ftCalc.synNetA) ? Number(ftCalc.synNetA) : NaN;
const netB = bbStrictFinite(ftCalc.synNetB) ? Number(ftCalc.synNetB) : NaN;
[ [ "ft", ftPick ], [ "h1", h1Pick ], ...marketAllowedForLeague("h2") ? [ [ "h2", h2Pick ] ] : [], [ "team_a", aPick ], [ "team_b", bPick ], [ "h1_team_a", h1aPick ], [ "h1_team_b", h1bPick ], [ "q1_team_a", q1TeamAQ.pick ], [ "q1_team_b", q1TeamBQ.pick ], [ "hq", hqPick ], [ "lq", lqPick ], [ "q1", qQ.q1.pick ], [ "q2", qQ.q2.pick ], [ "q3", qQ.q3.pick ], [ "q4", qQ.q4.pick ] ].forEach(([marketKey, pickValue]) => {
if (pickValue === "NO PLAY") _liveNoPlayReasons[marketKey] = _policyNoPlayReason(marketKey, _liveNoPlayReasons[marketKey]);
});
const picks = [ {
_idx: 0,
name: "FT Total",
marketKey: "ft",
marketType: "ft",
league: league,
context: {
aSc: ftCalc.aS,
bSc: ftCalc.bS
},
line: ftLine,
proj: ftCalc.ftProj,
edge: ftCalc.ftEdge,
pick: ftPick,
confidence: ftConfidence,
note: null,
fullModel: ftCalc.ftFullModel,
sampleTier: ftCalc.ftSampleTier,
hasH2H: ftCalc.ftHasH2H,
trap: ftTrap,
volatility: ftVolatilityForConf,
volLimit: getMarketVolLimit(league, "ft")
}, {
_idx: 1,
name: "1H Total",
marketKey: "h1",
marketType: "h1",
league: league,
context: {
aSc: h1Calc.aS1,
bSc: h1Calc.bS1
},
line: h1Line,
proj: h1Calc.h1Proj,
edge: h1Calc.h1Edge,
pick: h1Pick,
confidence: h1ConfidenceFinal,
note: null,
fullModel: h1Calc.h1FullModel,
sampleTier: h1Calc.h1SampleTier,
hasH2H: h1Calc.h1HasH2H,
trap: h1Trap,
volatility: h1VolatilityForConf,
volLimit: getMarketVolLimit(league, "h1")
}, ...marketAllowedForLeague("h2") ? [ {
_idx: 2,
name: "2H Total",
marketKey: "h2",
marketType: "h2",
league: league,
context: {
aSc: h2ProjA,
bSc: h2ProjB
},
line: h2Line,
proj: h2Proj,
edge: h2Edge,
pick: h2Pick,
confidence: h2Confidence,
note: null,
fullModel: !!h2Calc.fullModel,
sampleTier: h2Calc.sampleTier,
hasH2H: !!h2Calc.hasH2H,
trap: h2Trap,
volatility: h2VolatilityForConf,
volLimit: getMarketVolLimit(league, "h2")
} ] : [], {
_idx: 3,
name: "Team A Total",
marketKey: "team_a",
marketType: "team",
league: league,
context: {
teamSc: ftCalc.aS
},
line: aLine,
proj: ftCalc.projAFT,
edge: ftCalc.aEdge,
pick: aPick,
confidence: aConfidence,
note: null,
fullModel: ftCalc.teamFullModel,
sampleTier: ftCalc.ftSampleTier,
hasH2H: ftCalc.ftHasH2H,
trap: aTrap,
volatility: ftCalc.aVol,
volLimit: getMarketVolLimit(league, "team_a")
}, {
_idx: 4,
name: "Team B Total",
marketKey: "team_b",
marketType: "team",
league: league,
context: {
teamSc: ftCalc.bS
},
line: bLine,
proj: ftCalc.projBFT,
edge: ftCalc.bEdge,
pick: bPick,
confidence: bConfidence,
note: null,
fullModel: ftCalc.teamFullModel,
sampleTier: ftCalc.ftSampleTier,
hasH2H: ftCalc.ftHasH2H,
trap: bTrap,
volatility: ftCalc.bVol,
volLimit: getMarketVolLimit(league, "team_b")
}, {
_idx: 5,
name: "Team A 1H",
marketKey: "h1_team_a",
marketType: "h1",
league: league,
context: {
teamSc: h1Calc.aS1
},
line: finalLines.h1aLine,
proj: h1Calc.projA1H,
edge: h1aEdge,
pick: h1aPick,
confidence: h1aConfidence,
note: null,
fullModel: h1Calc.h1FullModel,
sampleTier: h1Calc.h1SampleTier,
hasH2H: h1Calc.h1HasH2H,
trap: h1aTrap,
volatility: h1aVolatilityForConf,
volLimit: getMarketVolLimit(league, "h1_team_a")
}, {
_idx: 6,
name: "Team B 1H",
marketKey: "h1_team_b",
marketType: "h1",
league: league,
context: {
teamSc: h1Calc.bS1
},
line: finalLines.h1bLine,
proj: h1Calc.projB1H,
edge: h1bEdge,
pick: h1bPick,
confidence: h1bConfidence,
note: null,
fullModel: h1Calc.h1FullModel,
sampleTier: h1Calc.h1SampleTier,
hasH2H: h1Calc.h1HasH2H,
trap: h1bTrap,
volatility: h1bVolatilityForConf,
volLimit: getMarketVolLimit(league, "h1_team_b")
}, {
_idx: 7,
name: "Team A Q1",
marketKey: "q1_team_a",
marketType: "quarter_team",
league: league,
context: {
teamSc: q1TeamAQ.proj
},
line: finalLines.q1aLine,
proj: q1TeamAQ.proj,
edge: q1TeamAQ.edge,
pick: q1TeamAQ.pick,
confidence: _q1TeamAG.conf,
note: null,
fullModel: !!(qxRes && qxRes.ok),
sampleTier: q1TeamAQ.tier,
hasH2H: false,
trap: _q1TeamAG.trap,
volatility: _q1TeamAG.volatility,
volLimit: getMarketVolLimit(league, "q1_team_a"),
quarterModel: q1TeamAQ.model,
gameBlowoutGap: ftCalc.blowoutGap
}, {
_idx: 8,
name: "Team B Q1",
marketKey: "q1_team_b",
marketType: "quarter_team",
league: league,
context: {
teamSc: q1TeamBQ.proj
},
line: finalLines.q1bLine,
proj: q1TeamBQ.proj,
edge: q1TeamBQ.edge,
pick: q1TeamBQ.pick,
confidence: _q1TeamBG.conf,
note: null,
fullModel: !!(qxRes && qxRes.ok),
sampleTier: q1TeamBQ.tier,
hasH2H: false,
trap: _q1TeamBG.trap,
volatility: _q1TeamBG.volatility,
volLimit: getMarketVolLimit(league, "q1_team_b"),
quarterModel: q1TeamBQ.model,
gameBlowoutGap: ftCalc.blowoutGap
}, {
_idx: 13,
name: "Highest Quarter O/U",
marketKey: "hq",
marketType: "quarter",
league: league,
context: {
blowoutGap: ftCalc.blowoutGap
},
line: finalLines.hqLine,
proj: hqQ.proj,
edge: hqEdge,
pick: hqPick,
confidence: _hqG.conf,
note: null,
fullModel: !!(qxRes && qxRes.ok),
sampleTier: hqQ.tier,
hasH2H: false,
trap: _hqG.trap,
volatility: hqQ.vol,
volLimit: getMarketVolLimit(league, "hq"),
quarterModel: hqQ.model,
gameBlowoutGap: ftCalc.blowoutGap
}, {
_idx: 14,
name: "Lowest Quarter O/U",
marketKey: "lq",
marketType: "quarter",
league: league,
context: {
blowoutGap: ftCalc.blowoutGap
},
line: finalLines.lqLine,
proj: lqQ.proj,
edge: lqEdge,
pick: lqPick,
confidence: _lqG.conf,
note: null,
fullModel: !!(qxRes && qxRes.ok),
sampleTier: lqQ.tier,
hasH2H: false,
trap: _lqG.trap,
volatility: lqQ.vol,
volLimit: getMarketVolLimit(league, "lq"),
quarterModel: lqQ.model,
gameBlowoutGap: ftCalc.blowoutGap
}, ...[ "q1", "q2", "q3", "q4" ].map((k, i) => ({
_idx: 9 + i,
name: k.toUpperCase() + " Total O/U",
marketKey: k,
marketType: "quarter",
league: league,
context: {
blowoutGap: ftCalc.blowoutGap
},
line: finalLines[k + "Line"],
proj: qQ[k].proj,
edge: qQ[k].edge,
pick: qQ[k].pick,
confidence: _qG[k].conf,
note: null,
fullModel: !!(qxRes && qxRes.ok),
sampleTier: qQ[k].tier,
hasH2H: false,
trap: _qG[k].trap,
volatility: qQ[k].vol,
volLimit: getMarketVolLimit(league, k),
quarterModel: qQ[k].model,
gameBlowoutGap: ftCalc.blowoutGap
})) ];
