/* PART of index.html. Inside bbRunEngineImpl, piece 5 of 14. */
const q1TeamAQ = _q1TeamMarket("q1_team_a", finalLines.q1aLine, "A");
const q1TeamBQ = _q1TeamMarket("q1_team_b", finalLines.q1bLine, "B");
if (q1TeamAQ.reason) _liveNoPlayReasons.q1_team_a = q1TeamAQ.reason;
if (q1TeamBQ.reason) _liveNoPlayReasons.q1_team_b = q1TeamBQ.reason;
await bbRunYieldToBrowser(table, "Running the unified market simulation…", _bbRunId);
if (_bbRunAbandoned()) return;
let _simHandicapLine = NaN;
const _rawSimHandicapLine = finalLines.hcpLine;
_simHandicapLine = bbStrictFinite(_rawSimHandicapLine) ? Number(_rawSimHandicapLine) : NaN;
const _simPeriodCount = typeof getLeagueRegulationPeriods === "function" ? Number(getLeagueRegulationPeriods(league)) : 0;
const _simFixtureId = fixtureMeta && (fixtureMeta.eventId || fixtureMeta.id) ? String(fixtureMeta.eventId || fixtureMeta.id) : "";
const _p10PreSimCandidates = [];
const _p10CandidateByKey = Object.create(null);
const _p10BaseVersion = function() {
try {
return String(typeof getCurrentPipelineCompatId === "function" ? getCurrentPipelineCompatId() : "").trim();
} catch (_e) {
return "";
}
}();
const _p10OTMargin = Number(ftCalc.projAFT) - Number(ftCalc.projBFT);
const _p10RegMinutes = typeof getLeagueRegulationMinutes === "function" ? Number(getLeagueRegulationMinutes(league)) : NaN;
const _p10OTFormatKnown = _p10RegMinutes === 40 || _p10RegMinutes === 48;
const _p10OTTeamA = _p10OTFormatKnown && typeof bbOtAllowance === "function" ? Number(bbOtAllowance(league, "team_a", _p10OTMargin)) || 0 : 0;
const _p10OTTeamB = _p10OTFormatKnown && typeof bbOtAllowance === "function" ? Number(bbOtAllowance(league, "team_b", _p10OTMargin)) || 0 : 0;
const _p10Push = (mk, proj, line, isMargin) => {
if (!marketAllowedForLeague(mk) || !bbStrictFinite(proj) || !isMargin && Number(proj) < 0) return null;
const o = {
marketKey: mk,
league: league,
modelVersion: _p10BaseVersion,
configFingerprint: typeof getLiveConfigFingerprint === "function" ? String(getLiveConfigFingerprint(league, mk) || "") : "",
proj: Number(proj),
projection: Number(proj),
bbP10RawProjection: Number(proj),
pick: "NO PLAY"
};
if (isMargin) o.marginProjection = Number(proj);
if (bbStrictFinite(line)) {
o.line = Number(line);
o.edge = Number(proj) + (isMargin ? Number(line) : -Number(line));
}
_p10CandidateByKey[mk] = o;
_p10PreSimCandidates.push(o);
return o;
};
if (_p10OTFormatKnown) {
_p10Push("ft", Number(ftCalc.projAFT) + Number(ftCalc.projBFT) + _p10OTTeamA + _p10OTTeamB, finalLines.ftLine, false);
_p10Push("team_a", Number(ftCalc.projAFT) + _p10OTTeamA, finalLines.aLine, false);
_p10Push("team_b", Number(ftCalc.projBFT) + _p10OTTeamB, finalLines.bLine, false);
}
_p10Push("h1", h1Calc && h1Calc.h1Proj, finalLines.h1Line, false);
_p10Push("h2", h2Calc && h2Calc.ok ? h2Calc.total : NaN, finalLines.h2Line, false);
_p10Push("h1_team_a", h1Calc && h1Calc.projA1H, finalLines.h1aLine, false);
_p10Push("h1_team_b", h1Calc && h1Calc.projB1H, finalLines.h1bLine, false);
[ "q1", "q2", "q3", "q4", "hq", "lq" ].forEach(_mk => _p10Push(_mk, qxRes && qxRes[_mk] && bbStrictFinite(qxRes[_mk].mean) ? Number(qxRes[_mk].mean) : NaN, finalLines[_mk + "Line"], false));
_p10Push("q1_team_a", q1TeamAQ && q1TeamAQ.model ? q1TeamAQ.proj : NaN, finalLines.q1aLine, false);
_p10Push("q1_team_b", q1TeamBQ && q1TeamBQ.model ? q1TeamBQ.proj : NaN, finalLines.q1bLine, false);
const _p10MarginBase = Number(ftCalc.projAFT) - Number(ftCalc.projBFT) + (_p10OTTeamA - _p10OTTeamB);
if (_p10OTFormatKnown) {
_p10Push("winner", _p10MarginBase, NaN, true);
_p10Push("handicap", _p10MarginBase, _simHandicapLine, true);
}
try {
const _advFt = ftCalc && ftCalc.advancedStatsChallengerFT, _advH1 = h1Calc && h1Calc.advancedStats1HMeta && h1Calc.advancedStats1HMeta.challengerProjection;
const _setAdv = (mk, v) => { const o = _p10CandidateByKey[mk]; if (o && bbStrictFinite(v) && Number(v) > 0) o.bbAdvProjection = Math.round(Number(v) * 1000) / 1000; };
if (_p10OTFormatKnown && _advFt && bbStrictFinite(_advFt.projA) && bbStrictFinite(_advFt.projB)) {
_setAdv("ft", Number(_advFt.projA) + Number(_advFt.projB) + _p10OTTeamA + _p10OTTeamB);
_setAdv("team_a", Number(_advFt.projA) + _p10OTTeamA);
_setAdv("team_b", Number(_advFt.projB) + _p10OTTeamB);
}
if (!(_advFt && bbStrictFinite(_advFt.projA)) && _p10CandidateByKey.ft && ftCalc && ftCalc.advancedStatsReason) _p10CandidateByKey.ft.bbAdvWhy = String(ftCalc.advancedStatsReason).slice(0, 600);
if (_advH1 && bbStrictFinite(_advH1.teamA) && bbStrictFinite(_advH1.teamB)) {
_setAdv("h1", Number(_advH1.teamA) + Number(_advH1.teamB));
_setAdv("h1_team_a", Number(_advH1.teamA));
_setAdv("h1_team_b", Number(_advH1.teamB));
}
} catch (_advErr) {}
const _p10PreSimMeta = fixtureMeta || (AppState.context && AppState.context.data && AppState.context.data.fixtureMeta || {});
window.__bbP10PreSimulationApplied = Object.create(null);
/* Design: The game's own inputs are kept, so the learner can work out the same numbers again. */
const _runForm = window.__bbEvRunForm = window.BBEvidence.formOfRun(ftCalc, h1Calc, h2Calc && h2Calc.ok ? h2Calc : null);
try {
if (_p10PreSimCandidates.length && window.bbEvPromotions && typeof window.bbEvPromotions.preSim === "function") window.bbEvPromotions.preSim(_p10PreSimCandidates, league, _p10PreSimMeta);
} catch (_evPreErr) {
engineDebug("Evidence promotion pre-simulation unavailable", {
error: String(_evPreErr && _evPreErr.message || _evPreErr)
});
}
const _p10OnlyDelta = mk => {
const v = _p10CandidateByKey[mk];
return v && bbStrictFinite(v.bbP10Correction) ? Number(v.bbP10Correction) : 0;
};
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
const _p10QuarterTeamCorrections = { teamA: [ 0, 0, 0, 0 ], teamB: [ 0, 0, 0, 0 ] };
[ [ "q1", "q2", "a1", "b1" ], [ "q3", "q4", "a2", "b2" ] ].forEach(([x, y, a, b], h) => {
const mx = Number(qxRes && qxRes[x] && qxRes[x].mean), my = Number(qxRes && qxRes[y] && qxRes[y].mean), s = mx > 0 && my > 0 ? mx / (mx + my) : .5;
const dA = Number(_fittedOwn[a]) - Number(_plain[a]) || 0, dB = Number(_fittedOwn[b]) - Number(_plain[b]) || 0, wx = _p10Delta(x), wy = _p10Delta(y);
const move = wx && wy ? (wx + dA + dB - wy) / 2 : wx ? wx : wy ? dA + dB - wy : NaN;
const both = Number.isFinite(move) ? (move - s * (dA + dB)) / 2 : 0;
[ [ "teamA", dA, "q1_team_a" ], [ "teamB", dB, "q1_team_b" ] ].forEach(([team, d, mk]) => {
const own = h === 0 ? _p10Delta(mk) : 0, v = own ? own - s * d : both;
_p10QuarterTeamCorrections[team][2 * h] = v;
_p10QuarterTeamCorrections[team][2 * h + 1] = -v;
});
});
window.__bbP10QuarterTeamOutputDeltas = {
teamA: _p10QuarterTeamCorrections.teamA.slice(),
teamB: _p10QuarterTeamCorrections.teamB.slice()
};
const _p10MarginDeltas = [ _p10Delta("winner"), _p10Delta("handicap") ].filter(v => Number.isFinite(v) && Math.abs(v) >= .05);
const _p10MarginApplied = _p10MarginDeltas.length ? _p10MarginDeltas.reduce((a, b) => a + b, 0) / _p10MarginDeltas.length : 0;
window.__bbP10PreSimulationApplied.__margin = {
status: _p10MarginDeltas.length ? "VALIDATED_PRE_SIMULATION" : "NO_VALIDATED_CORRECTION",
scope: "JOINT_MARGIN_MEAN",
correction: _p10MarginApplied,
modelVersion: _p10BaseVersion
};
window.__bbUnifiedMarketSimulation = null;
try {
window.__bbUnifiedMarketSimulation = await bbBuildUnifiedFullMarketSimulation({
shouldAbort: _bbRunAbandoned,
onProgress: function(progress) {
if (_bbRunAbandoned()) return;
var pct = Math.max(0, Math.min(100, Math.round(Number(progress && progress.fraction || 0) * 100)));
bbRunArmWatchdog(_bbRunId, "Unified market simulation " + pct + "%");
bbRunProgressRow(table, "Running the unified market simulation… " + pct + "%");
if (window.__bbLastRunTiming && window.__bbLastRunTiming.runId === _bbRunId) window.__bbLastRunTiming.simulationProgress = {
completed: Number(progress.completed || 0),
total: Number(progress.total || 0),
percent: pct
};
},
league: league,
seedKey: _simFixtureId,
teamAName: fixtureMeta && (fixtureMeta.teamAName || fixtureMeta.homeTeamName),
teamBName: fixtureMeta && (fixtureMeta.teamBName || fixtureMeta.awayTeamName),
asOf: typeof resolvePredictionAsOf === "function" ? resolvePredictionAsOf(null, AppState.context && AppState.context.data) : null,
periods: _simPeriodCount,
teamAFT: ftCalc.projAFT,
teamBFT: ftCalc.projBFT,
teamA1H: h1Calc && h1Calc.projA1H,
teamB1H: h1Calc && h1Calc.projB1H,
teamA2H: h2Calc && h2Calc.ok ? h2Calc.projA : NaN,
teamB2H: h2Calc && h2Calc.ok ? h2Calc.projB : NaN,
quarterModelOk: !!(qxRes && qxRes.ok),
quarterMeta: qxRes && qxRes.ok ? qxRes.meta : null,
q1TeamAProjection: q1TeamAQ.model && q1TeamAQ.model.p1OpponentAdjustedProjectionUsed === true ? q1TeamAQ.proj : NaN,
q1TeamBProjection: q1TeamBQ.model && q1TeamBQ.model.p1OpponentAdjustedProjectionUsed === true ? q1TeamBQ.proj : NaN,
marginMean: Number(ftCalc.projAFT) - Number(ftCalc.projBFT) + _p10MarginApplied,
overtimeTeamAAllowance: _p10OTTeamA,
overtimeTeamBAllowance: _p10OTTeamB,
quarterTeamCorrectionDeltas: _p10QuarterTeamCorrections,
better: _better ? { on: _betterOn, own: _fittedOwn, game: _betterFit, numbers: _better.numbers } : null,
handicapLine: _simHandicapLine,
lines: {
ft: finalLines.ftLine,
team_a: finalLines.aLine,
team_b: finalLines.bLine,
h1: finalLines.h1Line,
h2: finalLines.h2Line,
h1_team_a: finalLines.h1aLine,
h1_team_b: finalLines.h1bLine,
q1: finalLines.q1Line,
q2: finalLines.q2Line,
q3: finalLines.q3Line,
q4: finalLines.q4Line,
hq: finalLines.hqLine,
lq: finalLines.lqLine,
q1_team_a: finalLines.q1aLine,
q1_team_b: finalLines.q1bLine
}
});
} catch (_unifiedSimErr) {
window.__bbUnifiedMarketSimulation = {
ok: false,
reason: String(_unifiedSimErr && _unifiedSimErr.message || _unifiedSimErr),
simulations: 0,
markets: {},
samples: null,
meta: {}
};
}
