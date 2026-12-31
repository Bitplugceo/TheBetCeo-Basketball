/* PART of index.html. */
function bbMmHandicapPick(ctx) {
var league = ctx.league, p = bbMmBase("FT Handicap", "handicap", league, ctx);
p.volLimit = getMarketVolLimit(league, "handicap");
var mg = bbMmMargin(ctx);
if (mg.err) return bbMmNoPlay(p, mg.err);
var L = bbMmHandicapLineFromInput();
if (!bbStrictFinite(L) && String((document.getElementById("hcpMarket") || {}).value || "").trim()) return bbMmNoPlay(p, "The handicap line is not a number: type it like -5.5.");
if (!bbStrictFinite(L)) return bbMmNoPlay(p, "No bookmaker line loaded for this game, so there is no handicap line to compare with.");
p.line = L;
p.proj = mg.margin;
p.marginProjection = mg.margin;
p.edge = mg.margin + L;
p.rawEdge = p.edge;
if (Math.abs(p.edge) > 30) return bbMmFinish(bbMmNoPlay(p, "Handicap " + (L > 0 ? "+" : "") + L + " is more than 30 points away from the predicted margin: the line is taken for a data error."));
if (bbUnsupportedSplitSettlementLine(L)) return bbMmFinish(bbMmNoPlay(p, "Quarter-point handicap lines need split-stake settlement, which is not implemented."));
var dec = getMarginPick(p.edge, league, "handicap");
p.effectiveThreshold = dec.threshold;
if (dec.pick === "NO PLAY") return bbMmFinish(bbMmNoPlay(p, "Handicap " + (L > 0 ? "+" : "") + L + ": " + dec.reason));
var side = dec.pick === "HOME" ? "home" : "away";
p.pick = side === "home" ? "TEAM A " + (L > 0 ? "+" : "") + L : "TEAM B " + (L > 0 ? "-" : "+") + Math.abs(L);
p.side = side;
var oc = bbSignalOutcomeProbabilities(selectedSideEdgeForProbability(p.edge, side), league, "handicap", p.line, side);
if (oc && Number.isFinite(oc.win)) {
p.winProbability = oc.win;
p.pushProbability = oc.push || 0;
p.lossProbability = oc.loss;
p.probabilitySource = oc.source;
p.probabilityFittedN = oc.fittedN;
}
var g = getConfidenceGrade({
pick: p.pick,
line: p.line,
edge: p.edge,
volatility: null,
volLimit: null,
marketKey: "handicap",
league: league,
sampleTier: p.sampleTier,
fullModel: p.fullModel,
hasH2H: p.hasH2H,
pushProbability: p.pushProbability,
probabilityFittedN: p.probabilityFittedN
});
bbSetFinalConfidenceGrade(p, g);
p.whyPick = "Model margin " + (mg.margin > 0 ? "+" : "") + mg.margin.toFixed(1) + " (Team A) vs handicap " + (L > 0 ? "+" : "") + L + "; cover edge " + (p.edge > 0 ? "+" : "") + p.edge.toFixed(1) + " pts.";
bbMmFinish(p);
bbApplyGradeGate(p);
return p;
}
