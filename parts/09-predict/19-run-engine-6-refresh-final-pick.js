/* PART of index.html. Inside bbRunEngineImpl, piece 6 of 14. */
engineDebug("unified full-market simulation", window.__bbUnifiedMarketSimulation && (window.__bbUnifiedMarketSimulation.meta || {
reason: window.__bbUnifiedMarketSimulation.reason
}) || {
ok: false,
reason: "no simulation result"
});
const _simAligned = window.__bbUnifiedMarketSimulation;
/* the learner keeps the last-five number with its own quarter shares, also when the better number is played */
const _formMeta = _simAligned && _simAligned.ok === true ? _simAligned.meta : null;
window.BBEvidence.finishRunForm(_runForm, _runCorrections, _fittedOwn, _formMeta && _formMeta.ownQuarterSplits ? Object.assign({}, _formMeta, { quarterSplits: _formMeta.ownQuarterSplits }) : _formMeta);
if (_better && _formMeta && _formMeta.betterQuarters) Object.assign(_better.shifts, _formMeta.betterQuarters);
if (_simAligned && _simAligned.ok === true && _simAligned.meta && bbStrictFinite(_simAligned.meta.meanTeamA) && bbStrictFinite(_simAligned.meta.meanTeamB) && bbStrictFinite(ftCalc.projAFT) && bbStrictFinite(ftCalc.projBFT)) {
const _simRegDeltaA = bbStrictFinite(_simAligned.meta.meanRegulationTeamA) ? Number(_simAligned.meta.meanRegulationTeamA) - Number(ftCalc.projAFT) : 0;
const _simRegDeltaB = bbStrictFinite(_simAligned.meta.meanRegulationTeamB) ? Number(_simAligned.meta.meanRegulationTeamB) - Number(ftCalc.projBFT) : 0;
ftCalc.projAFT = Number(bbStrictFinite(_simAligned.meta.analyticMeanTeamA) ? _simAligned.meta.analyticMeanTeamA : _simAligned.meta.meanTeamA);
ftCalc.projBFT = Number(bbStrictFinite(_simAligned.meta.analyticMeanTeamB) ? _simAligned.meta.analyticMeanTeamB : _simAligned.meta.meanTeamB);
ftCalc.aS = ftCalc.projAFT;
ftCalc.bS = ftCalc.projBFT;
ftCalc.aEdge = bbStrictFinite(aLine) ? ftCalc.projAFT - Number(aLine) : NaN;
ftCalc.bEdge = bbStrictFinite(bLine) ? ftCalc.projBFT - Number(bLine) : NaN;
aPick = ftCalc.volatilityBlock || rangeBlocks("team_a") ? "NO PLAY" : getPickForLeague(ftCalc.aEdge, aLine, "team_a", {
teamSc: ftCalc.aS,
blowoutGap: Math.abs(ftCalc.projAFT - ftCalc.projBFT),
_edgeAlreadyScaled: true
});
bPick = ftCalc.volatilityBlock || rangeBlocks("team_b") ? "NO PLAY" : getPickForLeague(ftCalc.bEdge, bLine, "team_b", {
teamSc: ftCalc.bS,
blowoutGap: Math.abs(ftCalc.projAFT - ftCalc.projBFT),
_edgeAlreadyScaled: true
});
if (h1Calc && bbStrictFinite(h1Calc.projA1H) && bbStrictFinite(h1Calc.projB1H)) {
h1Calc.projA1H += _simRegDeltaA / 2;
h1Calc.projB1H += _simRegDeltaB / 2;
h1Calc.aS1 = h1Calc.projA1H;
h1Calc.bS1 = h1Calc.projB1H;
h1Calc.h1Proj = h1Calc.projA1H + h1Calc.projB1H;
h1Calc.h1Edge = bbStrictFinite(h1Line) ? h1Calc.h1Proj - Number(h1Line) : NaN;
h1aEdge = bbStrictFinite(finalLines.h1aLine) ? h1Calc.projA1H - Number(finalLines.h1aLine) : NaN;
h1bEdge = bbStrictFinite(finalLines.h1bLine) ? h1Calc.projB1H - Number(finalLines.h1bLine) : NaN;
h1Pick = !Number.isFinite(_h1VolRatio) || rangeBlocks("h1") ? "NO PLAY" : getPickForLeague(h1Calc.h1Edge, h1Line, "h1", {
aSc: h1Calc.aS1,
bSc: h1Calc.bS1,
blowoutGap: ftCalc.blowoutGap,
_edgeAlreadyScaled: true
});
h1aPick = !Number.isFinite(_h1VolRatio) || rangeBlocks("h1_team_a") ? "NO PLAY" : getPickForLeague(h1aEdge, finalLines.h1aLine, "h1_team_a", {
teamSc: h1Calc.aS1,
blowoutGap: ftCalc.blowoutGap,
_edgeAlreadyScaled: true
});
h1bPick = !Number.isFinite(_h1VolRatio) || rangeBlocks("h1_team_b") ? "NO PLAY" : getPickForLeague(h1bEdge, finalLines.h1bLine, "h1_team_b", {
teamSc: h1Calc.bS1,
blowoutGap: ftCalc.blowoutGap,
_edgeAlreadyScaled: true
});
}
if (h2Calc && h2Calc.ok === true && bbStrictFinite(h2ProjA) && bbStrictFinite(h2ProjB)) {
h2ProjA += _simRegDeltaA / 2;
h2ProjB += _simRegDeltaB / 2;
h2Proj = h2ProjA + h2ProjB;
h2Calc.projA = h2ProjA;
h2Calc.projB = h2ProjB;
h2Calc.total = h2Proj;
h2Edge = bbStrictFinite(h2Line) ? h2Proj - Number(h2Line) : NaN;
h2Pick = marketAllowedForLeague("h2") && !rangeBlocks("h2") && Number.isFinite(h2Edge) ? getPickForLeague(h2Edge, h2Line, "h2", {
aSc: h2ProjA,
bSc: h2ProjB,
blowoutGap: Math.abs(h2ProjA - h2ProjB),
_edgeAlreadyScaled: true
}) : "NO PLAY";
}
ftCalc.ftProj = ftCalc.projAFT + ftCalc.projBFT;
ftCalc.ftEdge = bbStrictFinite(finalLines.ftLine) ? ftCalc.ftProj - Number(finalLines.ftLine) : NaN;
}
ftCalc.blowoutGap = bbStrictFinite(ftCalc.projAFT) && bbStrictFinite(ftCalc.projBFT) ? Math.abs(Number(ftCalc.projAFT) - Number(ftCalc.projBFT)) : NaN;
if (q1TeamAQ && bbStrictFinite(q1TeamAQ.proj)) {
q1TeamAQ.proj = Number(q1TeamAQ.proj) + Number(window.__bbP10QuarterTeamOutputDeltas && window.__bbP10QuarterTeamOutputDeltas.teamA[0] || 0);
q1TeamAQ.edge = bbStrictFinite(finalLines.q1aLine) ? q1TeamAQ.proj - Number(finalLines.q1aLine) : NaN;
q1TeamAQ.pick = bbStrictFinite(q1TeamAQ.edge) && Number(q1TeamAQ.vol) > 0 && !rangeBlocks("q1_team_a") ? getPickForLeague(q1TeamAQ.edge, finalLines.q1aLine, "q1_team_a", {
teamSc: q1TeamAQ.proj,
blowoutGap: ftCalc.blowoutGap,
_edgeAlreadyScaled: true
}) : "NO PLAY";
}
if (q1TeamBQ && bbStrictFinite(q1TeamBQ.proj)) {
q1TeamBQ.proj = Number(q1TeamBQ.proj) + Number(window.__bbP10QuarterTeamOutputDeltas && window.__bbP10QuarterTeamOutputDeltas.teamB[0] || 0);
q1TeamBQ.edge = bbStrictFinite(finalLines.q1bLine) ? q1TeamBQ.proj - Number(finalLines.q1bLine) : NaN;
q1TeamBQ.pick = bbStrictFinite(q1TeamBQ.edge) && Number(q1TeamBQ.vol) > 0 && !rangeBlocks("q1_team_b") ? getPickForLeague(q1TeamBQ.edge, finalLines.q1bLine, "q1_team_b", {
teamSc: q1TeamBQ.proj,
blowoutGap: ftCalc.blowoutGap,
_edgeAlreadyScaled: true
}) : "NO PLAY";
}
