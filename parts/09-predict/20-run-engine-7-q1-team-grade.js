/* PART of index.html. Inside bbRunEngineImpl, piece 7 of 14. */
let ftConfidence = getConfidenceGrade({
pick: ftPick,
note: null,
line: ftLine,
edge: ftCalc.ftEdge,
sampleTier: ftCalc.ftSampleTier,
projectionOnly: ftCalc.ftProjectionOnly,
fullModel: ftCalc.ftFullModel,
trap: ftTrap,
trapKind: ftTrapMeta.kind || "",
trapLabel: ftTrapMeta.label || "",
hasH2H: ftCalc.ftHasH2H,
volatility: ftVolatilityForConf,
volLimit: getMarketVolLimit(league, "ft"),
injuryNotes: [],
injMultA: bbInjMult(g_injA),
injMultB: bbInjMult(g_injB),
injuryFetchFailed: !!(g_injA?.fetchFailed || g_injB?.fetchFailed || g_injA?.emptyFeed || g_injB?.emptyFeed),
defensiveFloorFlag: ftCalc.defensiveFloorFlag,
blowoutGap: ftCalc.blowoutGap,
marketKey: "ft",
league: league
});
const h1VolatilityForConf = bbStrictFinite(_h1VolRatio) ? _h1VolRatio * getMarketVolLimit(league, "h1") : null;
const h2VolatilityForConf = h2Calc.ok && bbStrictFinite(h2Calc.volatility) ? Number(h2Calc.volatility) : null;
const h2Trap = marketAllowedForLeague("h2") && h2Pick !== "NO PLAY" ? detectTrap(h2Edge, h2Line, h2Pick, league, "h2", h2VolatilityForConf) : false;
const h2Confidence = marketAllowedForLeague("h2") ? getConfidenceGrade({
pick: h2Pick,
note: null,
line: h2Line,
edge: h2Edge,
sampleTier: h2Calc.sampleTier,
projectionOnly: !h2Calc.fullModel,
fullModel: !!h2Calc.fullModel,
trap: h2Trap,
hasH2H: !!h2Calc.hasH2H,
volatility: h2VolatilityForConf,
volLimit: getMarketVolLimit(league, "h2"),
blowoutGap: Math.abs(h2ProjA - h2ProjB),
marketKey: "h2",
league: league,
injMultA: bbInjMult(g_injA),
injMultB: bbInjMult(g_injB),
injuryFetchFailed: !!(g_injA?.fetchFailed || g_injB?.fetchFailed || g_injA?.emptyFeed || g_injB?.emptyFeed)
}) : "NaN";
let h1Trap = detectTrap(h1Calc.h1Edge, h1Line, h1Pick, league, "h1", h1VolatilityForConf);
const h1Confidence = getConfidenceGrade({
pick: h1Pick,
note: null,
line: h1Line,
edge: h1Calc.h1Edge,
sampleTier: h1Calc.h1SampleTier,
projectionOnly: h1Calc.h1ProjectionOnly,
fullModel: h1Calc.h1FullModel,
trap: h1Trap,
hasH2H: h1Calc.h1HasH2H,
blowoutGap: ftCalc.blowoutGap,
defensiveFloorFlag: h1Calc.defensiveFloorFlag,
volatility: h1VolatilityForConf,
volLimit: getMarketVolLimit(league, "h1"),
marketKey: "h1",
injMultA: bbInjMult(g_injA),
injMultB: bbInjMult(g_injB),
injuryFetchFailed: !!(g_injA?.fetchFailed || g_injB?.fetchFailed || g_injA?.emptyFeed || g_injB?.emptyFeed),
league: league
});
let h1ConfidenceFinal = h1Confidence;
const _teamAVolLim = getMarketVolLimit(league, "team_a");
const _teamBVolLim = getMarketVolLimit(league, "team_b");
const _aVolTeamScale = Number.isFinite(ftCalc.aVol) ? ftCalc.aVol : NaN;
const _bVolTeamScale = Number.isFinite(ftCalc.bVol) ? ftCalc.bVol : NaN;
const aTrap = detectTrap(ftCalc.aEdge, aLine, aPick, league, "team_a", _aVolTeamScale);
const aConfidence = getConfidenceGrade({
pick: aPick,
note: null,
line: aLine,
edge: ftCalc.aEdge,
sampleTier: ftCalc.ftSampleTier,
projectionOnly: ftCalc.ftProjectionOnly,
fullModel: ftCalc.teamFullModel,
trap: aTrap,
hasH2H: ftCalc.ftHasH2H,
blowoutGap: ftCalc.blowoutGap,
volatility: _aVolTeamScale,
volLimit: _teamAVolLim,
injuryNotes: [],
marketKey: "team_a",
league: league,
injMultA: bbInjMult(g_injA),
injMultB: bbInjMult(g_injB),
injuryFetchFailed: !!(g_injA?.fetchFailed || g_injB?.fetchFailed || g_injA?.emptyFeed || g_injB?.emptyFeed)
});
const bTrap = detectTrap(ftCalc.bEdge, bLine, bPick, league, "team_b", _bVolTeamScale);
