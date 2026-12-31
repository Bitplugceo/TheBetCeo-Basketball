/* PART of index.html. Inside bbRunEngineImpl, piece 8 of 14. */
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
