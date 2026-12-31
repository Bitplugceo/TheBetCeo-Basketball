/* PART of index.html. Inside bbRunEngineImpl, piece 5 of 14. */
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
