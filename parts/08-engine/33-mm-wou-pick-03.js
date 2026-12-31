/* PART of index.html. */
function bbMmWouPick(ctx) {
var league = ctx.league, fc = ctx.ftCalc, p = bbMmBase("Winner & Total", "w_ou", league, ctx);
var mg = bbMmMargin(ctx);
if (mg.err) return bbMmNoPlay(p, mg.err);
var L = ctx.finalLines && bbStrictFinite(ctx.finalLines.ftLine) ? Number(ctx.finalLines.ftLine) : NaN;
if (!bbStrictFinite(L)) return bbMmNoPlay(p, "No bookmaker line loaded for this game, so there is no Winner & Over/Under line to compare with.");
var tEdge = bbStrictFinite(fc.ftEdge) ? Number(fc.ftEdge) : bbStrictFinite(fc.ftProj) ? Number(fc.ftProj) - L : NaN;
p.line = L;
p.proj = fc.ftProj;
p.edge = tEdge;
p.winnerMargin = mg.margin;
p.volLimit = getMarketVolLimit(league, "ft");
if (bbUnsupportedSplitSettlementLine(L)) return bbMmFinish(bbMmNoPlay(p, "Quarter-point total lines need split-stake settlement, which is not implemented."));
if (!bbStrictFinite(tEdge)) return bbMmFinish(bbMmNoPlay(p, "FT total projection unavailable."));
var wDec = getMarginPick(mg.margin, league, "winner");
var tPick = "NO PLAY", tWhy = "", ftCtx = null;
var elig = getLeagueMarketEligibility(league, "ft");
if (fc.volatilityBlock) tWhy = "FT volatility block";
else if (!elig.playable) tWhy = elig.reason;
else {
tPick = getPick(tEdge, L, league, "ft", ftCtx = {
aSc: fc.aS,
bSc: fc.bS,
aScScores: fc.aScores,
bScScores: fc.bScores,
blowoutGap: fc.blowoutGap,
_edgeAlreadyScaled: true
});
if (tPick === "NO PLAY") tWhy = "total edge " + (tEdge > 0 ? "+" : "") + tEdge.toFixed(1) + " vs " + L + " did not clear the FT threshold";
}
p.effectiveThreshold = ftCtx && bbStrictFinite(ftCtx.effectiveThreshold) ? Number(ftCtx.effectiveThreshold) : null;
if (bbStrictFinite(fc.blowoutGap)) p.gameBlowoutGap = Number(fc.blowoutGap);
if (wDec.pick === "NO PLAY" || tPick === "NO PLAY") {
return bbMmFinish(bbMmNoPlay(p, "Both legs must clear their gates. Winner: " + (wDec.pick === "NO PLAY" ? wDec.reason : "clears") + ". Over/Under " + L + ": " + (tPick === "NO PLAY" ? tWhy : "clears") + "."));
}
var side = wDec.pick === "HOME" ? "home" : "away", dir = /^UNDER/i.test(String(tPick)) ? "under" : "over";
var cw = bbMmComponent(mg.margin, side, league, "winner", null), ct = bbMmComponent(tEdge, dir, league, "ft", L);
if (!cw || !ct) return bbMmFinish(bbMmNoPlay(p, "Probability model unavailable for one leg."));
var joint = cw.win * ct.win, jointPush = cw.win * (ct.push || 0);
p.pick = (side === "home" ? "TEAM A" : "TEAM B") + " & " + dir.toUpperCase();
p.side = side;
p.wouDir = dir;
p.winnerMargin = mg.margin;
p.winProbability = joint;
p.pushProbability = jointPush;
p.lossProbability = Math.max(0, 1 - joint - jointPush);
p.probabilitySource = "winner leg x total leg (independent)";
p.probabilityFittedN = Math.min(cw.fittedN || 0, ct.fittedN || 0);
var gr = Math.min(bbMmGradeRank(cw.grade), bbMmGradeRank(ct.grade));
bbSetFinalConfidenceGrade(p, gr === 3 ? "A" : gr === 2 ? "B" : gr === 1 ? "C" : null);
p.whyPick = "Winner leg: model margin " + (mg.margin > 0 ? "+" : "") + mg.margin.toFixed(1) + ". Total leg: " + dir + " " + L + " (edge " + (tEdge > 0 ? "+" : "") + tEdge.toFixed(1) + "). Joint probability " + (joint * 100).toFixed(1) + "% (legs treated as independent).";
bbMmFinish(p);
bbApplyGradeGate(p);
return p;
}
function bbBuildMarginMarketPicks(ctx) {
var out = [];
[ [ "handicap", bbMmHandicapPick ], [ "w_ou", bbMmWouPick ] ].forEach(function(d) {
try {
if (typeof ctx.marketAllowed === "function" && !ctx.marketAllowed(d[0])) return;
out.push(d[1](ctx));
} catch (e) {
var b = bbMmBase(d[0] === "handicap" ? "FT Handicap" : "Winner & Total", d[0], ctx.league, ctx);
out.push(bbMmNoPlay(b, "Market could not be computed: " + String(e && e.message || e)));
}
});
return out;
}
