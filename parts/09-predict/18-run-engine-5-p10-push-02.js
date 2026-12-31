/* PART of index.html. Inside bbRunEngineImpl, piece 5 of 14. */
const _p10Delta = mk => {
const v = _p10CandidateByKey[mk];
return _p10OnlyDelta(mk) + (v && bbStrictFinite(v.bbEvCorrection) ? Number(v.bbEvCorrection) : 0) + (v && bbStrictFinite(v.bbAdvCorrection) ? Number(v.bbAdvCorrection) : 0);
};
_p10PreSimCandidates.forEach(o => {
window.__bbP10PreSimulationApplied[o.marketKey] = {
status: o.bbP10Status || "NO_VALIDATED_CORRECTION",
scope: o.bbP10Scope || "STATIC_FALLBACK",
correction: _p10OnlyDelta(o.marketKey),
modelVersion: o.bbP10ModelVersion || o.modelVersion || _p10BaseVersion,
rawProjection: bbStrictFinite(o.bbP10RawProjection) ? Number(o.bbP10RawProjection) : Number(o.proj),
validation: o.bbP10Validation || null,
configFingerprint: o.configFingerprint || ""
};
});
const _hasP10H1 = !!(h1Calc && bbStrictFinite(h1Calc.projA1H) && bbStrictFinite(h1Calc.projB1H));
const _hasP10H2 = !!(h2Calc && h2Calc.ok && bbStrictFinite(h2Calc.projA) && bbStrictFinite(h2Calc.projB));
const _runCorrections = {};
_p10PreSimCandidates.forEach(o => {
const d = _p10Delta(o.marketKey);
if (d) _runCorrections[o.marketKey] = d;
});
/* Design: What proven settings add, and the halves scaled to the full game: done by the shared formula file. */
const _runNumbers = {
A: Number(ftCalc.projAFT),
B: Number(ftCalc.projBFT),
a1: _hasP10H1 ? Number(h1Calc.projA1H) : NaN,
b1: _hasP10H1 ? Number(h1Calc.projB1H) : NaN,
a2: _hasP10H2 ? Number(h2Calc.projA) : NaN,
b2: _hasP10H2 ? Number(h2Calc.projB) : NaN
};
const _fittedOwn = window.BBEvidence.fitGame(_runNumbers, _runCorrections);
/* Design: the better number, four parts ratings and one part last five. The game moves as a whole; without the switch, or without a rating, nothing moves. */
const _ownNumbers = { ft: _fittedOwn.A + _fittedOwn.B, team_a: _fittedOwn.A, team_b: _fittedOwn.B, handicap: _fittedOwn.A - _fittedOwn.B, winner: _fittedOwn.A - _fittedOwn.B, h1: _fittedOwn.a1 + _fittedOwn.b1, h2: _fittedOwn.a2 + _fittedOwn.b2, h1_team_a: _fittedOwn.a1, h1_team_b: _fittedOwn.b1 };
let _better = null;
try { _better = window.bbEvPromotions && typeof window.bbEvPromotions.better === "function" ? window.bbEvPromotions.better(_ownNumbers, league, _p10PreSimMeta, bbAbsencePoints(1)) : null; } catch (_betterErr) { window.__bbBetterNow = null; engineDebug("better number unavailable", { error: String(_betterErr && _betterErr.message || _betterErr) }); }
const _betterOn = !!(_better && _better.on), _betterFit = _better ? window.BBEvidence.betterGame(_fittedOwn, _better.shifts) : null, _fitted = _betterOn ? _betterFit : _fittedOwn;
if (_betterOn || _runCorrections.team_a || _runCorrections.team_b || _runCorrections.ft) {
ftCalc.projAFT = _fitted.A;
ftCalc.projBFT = _fitted.B;
ftCalc.aS = ftCalc.projAFT;
ftCalc.bS = ftCalc.projBFT;
ftCalc.ftProj = ftCalc.projAFT + ftCalc.projBFT;
ftCalc.ftEdge = bbStrictFinite(finalLines.ftLine) ? ftCalc.ftProj - Number(finalLines.ftLine) : NaN;
ftCalc.aEdge = bbStrictFinite(finalLines.aLine) ? ftCalc.projAFT - Number(finalLines.aLine) : NaN;
ftCalc.bEdge = bbStrictFinite(finalLines.bLine) ? ftCalc.projBFT - Number(finalLines.bLine) : NaN;
}
if (_hasP10H1 || _hasP10H2) {
const _ha = _fitted.a1, _hb = _fitted.b1, _h2a = _fitted.a2, _h2b = _fitted.b2;
if (_hasP10H1) {
h1Calc.projA1H = _ha;
h1Calc.projB1H = _hb;
h1Calc.h1Proj = _ha + _hb;
h1Calc.aS1 = _ha;
h1Calc.bS1 = _hb;
h1Calc.h1Edge = bbStrictFinite(h1Line) ? h1Calc.h1Proj - Number(h1Line) : NaN;
h1aEdge = bbStrictFinite(finalLines.h1aLine) ? _ha - Number(finalLines.h1aLine) : NaN;
h1bEdge = bbStrictFinite(finalLines.h1bLine) ? _hb - Number(finalLines.h1bLine) : NaN;
h1Pick = !Number.isFinite(_h1VolRatio) || rangeBlocks("h1") ? "NO PLAY" : getPickForLeague(h1Calc.h1Edge, h1Line, "h1", {
aSc: _ha,
bSc: _hb,
blowoutGap: ftCalc.blowoutGap,
_edgeAlreadyScaled: true
});
h1aPick = !Number.isFinite(_h1VolRatio) || rangeBlocks("h1_team_a") ? "NO PLAY" : getPickForLeague(h1aEdge, finalLines.h1aLine, "h1_team_a", {
teamSc: _ha,
blowoutGap: ftCalc.blowoutGap,
_edgeAlreadyScaled: true
});
h1bPick = !Number.isFinite(_h1VolRatio) || rangeBlocks("h1_team_b") ? "NO PLAY" : getPickForLeague(h1bEdge, finalLines.h1bLine, "h1_team_b", {
teamSc: _hb,
blowoutGap: ftCalc.blowoutGap,
_edgeAlreadyScaled: true
});
}
if (_hasP10H2) {
h2Calc.projA = _h2a;
h2Calc.projB = _h2b;
h2Calc.total = _h2a + _h2b;
h2ProjA = _h2a;
h2ProjB = _h2b;
h2Proj = h2Calc.total;
h2Edge = bbStrictFinite(h2Line) ? h2Proj - Number(h2Line) : NaN;
h2Pick = marketAllowedForLeague("h2") && !rangeBlocks("h2") && Number.isFinite(h2Edge) ? getPickForLeague(h2Edge, h2Line, "h2", {
aSc: _h2a,
bSc: _h2b,
blowoutGap: Math.abs(_h2a - _h2b),
_edgeAlreadyScaled: true
}) : "NO PLAY";
}
}
/* Design: the halves have moved already; each quarter only gets what is still missing, so a proven setting moves it by exactly what was tested. */
const _plain = window.BBEvidence.fitGame(_runNumbers, {});
