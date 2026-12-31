/* PART of index.html. Inside bbRunEngineImpl, piece 7 of 14. */
const bConfidence = getConfidenceGrade({
pick: bPick,
note: null,
line: bLine,
edge: ftCalc.bEdge,
sampleTier: ftCalc.ftSampleTier,
projectionOnly: ftCalc.ftProjectionOnly,
fullModel: ftCalc.teamFullModel,
trap: bTrap,
hasH2H: ftCalc.ftHasH2H,
blowoutGap: ftCalc.blowoutGap,
volatility: _bVolTeamScale,
volLimit: _teamBVolLim,
injuryNotes: [],
marketKey: "team_b",
league: league,
injMultA: bbInjMult(g_injA),
injMultB: bbInjMult(g_injB),
injuryFetchFailed: !!(g_injA?.fetchFailed || g_injB?.fetchFailed || g_injA?.emptyFeed || g_injB?.emptyFeed)
});
const h1aVolatilityForConf = bbStrictFinite(_h1VolRatio) && bbStrictFinite(h1Calc.aVol1) ? Number(h1Calc.aVol1) * getMarketVolLimit(league, "h1") : null;
const h1aTrap = marketAllowedForLeague("h1_team_a") ? detectTrap(h1aEdge, finalLines.h1aLine, h1aPick, league, "h1_team_a", h1aVolatilityForConf) : false;
const h1aConfidence = marketAllowedForLeague("h1_team_a") ? getConfidenceGrade({
pick: h1aPick,
note: null,
line: finalLines.h1aLine,
edge: h1aEdge,
sampleTier: h1Calc.h1SampleTier,
projectionOnly: h1Calc.h1ProjectionOnly,
fullModel: h1Calc.h1FullModel,
trap: h1aTrap,
hasH2H: h1Calc.h1HasH2H,
volatility: h1aVolatilityForConf,
volLimit: getMarketVolLimit(league, "h1_team_a"),
blowoutGap: ftCalc.blowoutGap,
marketKey: "h1_team_a",
injMultA: bbInjMult(g_injA),
injMultB: bbInjMult(g_injB),
injuryFetchFailed: !!(g_injA?.fetchFailed || g_injB?.fetchFailed || g_injA?.emptyFeed || g_injB?.emptyFeed),
league: league
}) : "NaN";
const h1bVolatilityForConf = bbStrictFinite(_h1VolRatio) && bbStrictFinite(h1Calc.bVol1) ? Number(h1Calc.bVol1) * getMarketVolLimit(league, "h1") : null;
const h1bTrap = marketAllowedForLeague("h1_team_b") ? detectTrap(h1bEdge, finalLines.h1bLine, h1bPick, league, "h1_team_b", h1bVolatilityForConf) : false;
const h1bConfidence = marketAllowedForLeague("h1_team_b") ? getConfidenceGrade({
pick: h1bPick,
note: null,
line: finalLines.h1bLine,
edge: h1bEdge,
sampleTier: h1Calc.h1SampleTier,
projectionOnly: h1Calc.h1ProjectionOnly,
fullModel: h1Calc.h1FullModel,
trap: h1bTrap,
hasH2H: h1Calc.h1HasH2H,
volatility: h1bVolatilityForConf,
volLimit: getMarketVolLimit(league, "h1_team_b"),
blowoutGap: ftCalc.blowoutGap,
marketKey: "h1_team_b",
injMultA: bbInjMult(g_injA),
injMultB: bbInjMult(g_injB),
injuryFetchFailed: !!(g_injA?.fetchFailed || g_injB?.fetchFailed || g_injA?.emptyFeed || g_injB?.emptyFeed),
league: league
}) : "NaN";
const _qxGrade = (mk, q, line) => {
if (!marketAllowedForLeague(mk)) return {
trap: false,
conf: "NaN"
};
const trap = detectTrap(q.edge, line, q.pick, league, mk, q.vol);
const conf = getConfidenceGrade({
pick: q.pick,
note: null,
line: line,
edge: q.edge,
sampleTier: q.tier,
projectionOnly: !(qxRes && qxRes.ok),
fullModel: !!(qxRes && qxRes.ok),
trap: trap,
hasH2H: !!(qxRes && qxRes.meta && qxRes.meta.h2hBlend && qxRes.meta.h2hBlend[mk] && qxRes.meta.h2hBlend[mk].weight > 0),
volatility: q.vol,
volLimit: getMarketVolLimit(league, mk),
blowoutGap: ftCalc.blowoutGap,
marketKey: mk,
injMultA: bbInjMult(g_injA),
injMultB: bbInjMult(g_injB),
injuryFetchFailed: !!(g_injA?.fetchFailed || g_injB?.fetchFailed || g_injA?.emptyFeed || g_injB?.emptyFeed),
league: league
});
return {
trap: trap,
conf: conf
};
};
const _hqG = _qxGrade("hq", hqQ, finalLines.hqLine), _lqG = _qxGrade("lq", lqQ, finalLines.lqLine);
