/* PART of index.html. Inside bbRunEngineImpl, piece 7 of 14. */
const _q1TeamGrade = (mk, q, line) => {
if (!marketAllowedForLeague(mk)) return {
trap: false,
conf: "NaN"
};
const volLim = getMarketVolLimit(league, mk);
const qVol = bbStrictFinite(q.vol) && bbStrictFinite(volLim) ? Number(q.vol) : null;
const trap = detectTrap(q.edge, line, q.pick, league, mk, qVol);
const conf = getConfidenceGrade({
pick: q.pick,
note: null,
line: line,
edge: q.edge,
sampleTier: q.tier,
projectionOnly: !(qxRes && qxRes.ok),
fullModel: !!(qxRes && qxRes.ok),
trap: trap,
hasH2H: false,
volatility: qVol,
volLimit: volLim,
blowoutGap: ftCalc.blowoutGap,
marketKey: mk,
league: league,
injMultA: bbInjMult(g_injA),
injMultB: bbInjMult(g_injB),
injuryFetchFailed: !!(g_injA?.fetchFailed || g_injB?.fetchFailed || g_injA?.emptyFeed || g_injB?.emptyFeed)
});
return {
trap: trap,
conf: conf,
volatility: qVol
};
};
