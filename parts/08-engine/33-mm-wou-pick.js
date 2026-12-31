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
