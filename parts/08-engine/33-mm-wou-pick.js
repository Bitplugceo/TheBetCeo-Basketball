/* PART of index.html. */
function bbMmNoPlay(p, why) {
p.pick = "NO PLAY";
p.displayPick = "NO PLAY";
p.bufferedPickText = "NO PLAY";
p.noPlayReason = why;
p.whyPick = why;
p.note = null;
p.winProbability = null;
p.isLock = false;
try {
bbSetFinalConfidenceGrade(p, null);
} catch (_g) {}
return p;
}
function bbMmBase(name, key, league, ctx) {
var fc = ctx.ftCalc || {};
return {
_idx: key === "handicap" ? 90 : 91,
name: name,
marketKey: key,
marketType: key,
league: league,
context: {
aSc: fc.aS,
bSc: fc.bS
},
line: NaN,
proj: NaN,
edge: NaN,
pick: "NO PLAY",
confidence: null,
note: null,
fullModel: !!fc.ftFullModel,
sampleTier: fc.ftSampleTier,
hasH2H: !!fc.ftHasH2H,
trap: false,
volatility: null,
volLimit: NaN,
lineSanityWarnings: []
};
}
function bbMmMargin(ctx) {
var fc = ctx.ftCalc;
if (fc.ftSampleTier === "insufficient") return {
err: "Insufficient FT sample for a margin projection."
};
var m = bbStrictFinite(fc.projAFT) && bbStrictFinite(fc.projBFT) ? Number(fc.projAFT) - Number(fc.projBFT) : NaN;
return Number.isFinite(m) ? {
margin: m
} : {
err: "Margin projection unavailable (team projections missing)."
};
}
function bbMmFinish(p) {
p.decisionLine = p.line;
p.trackerLine = p.line;
p.displayLineUsed = p.line;
p.displayEdge = p.edge;
if (bbStrictFinite(p.winProbability) && bbStrictFinite(p.pushProbability)) p.decisiveWinProbability = bbConditionalWinProbability(Number(p.winProbability), Number(p.pushProbability));
else p.decisiveWinProbability = NaN;
if (p.pick !== "NO PLAY") {
p.displayPick = p.pick;
p.bufferedPickText = p.pick;
}
return p;
}
function bbMmGradeRank(g) {
return {
A: 3,
B: 2,
C: 1
}[String(g)] || 0;
}
function bbMmComponent(edge, side, league, mk, line) {
var sel = selectedSideEdgeForProbability(edge, side);
var o = bbSignalOutcomeProbabilities(sel, league, mk, line, side);
if (!o || !Number.isFinite(o.win)) return null;
var cond = bbConditionalWinProbability(o.win, o.push);
var grade = resolveConfidenceGradeFromWinProbability(cond, league, mk, {
pushProbability: o.push,
probabilityFittedN: o.fittedN
});
return {
win: o.win,
push: o.push || 0,
cond: cond,
grade: grade,
fittedN: o.fittedN,
source: o.source
};
}
function bbMmHandicapLineFromInput() {
try {
const _el = document.getElementById("hcpMarket");
const _v = _el ? String(_el.value || "").trim() : "";
return /^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(_v) ? bbHalfLine(Number(_v)) : NaN;
} catch (_he) {
return NaN;
}
}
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
