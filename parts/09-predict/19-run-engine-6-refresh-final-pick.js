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
if (qxRes && qxRes.ok === true && _qxBaseSnapshot) {
let qxFinalRes = qxRes;
try {
if (marketAllowedForLeague("hq") || marketAllowedForLeague("lq") || marketAllowedForLeague("q1") || marketAllowedForLeague("q1_team_a") || marketAllowedForLeague("q1_team_b")) {
const _qxFinalBase = Object.assign({}, _qxBaseSnapshot, {
teamAProj: ftCalc.projAFT,
teamBProj: ftCalc.projBFT,
p1QuarterProjectionBundle: bbPaceAuditBuildQuarterProjectionBundle(league, AppState.context?.data || {}, ftCalc.projAFT, ftCalc.projBFT, "score_fallback")
});
qxFinalRes = bbQxModel(Object.assign({
ftProj: ftCalc.ftProj
}, _qxFinalBase));
}
} catch (_qxFinalErr) {
qxFinalRes = {
ok: false,
reason: "final quarter model error: " + String(_qxFinalErr && _qxFinalErr.message || _qxFinalErr)
};
}
if (!qxFinalRes || qxFinalRes.ok !== true) {
const _why = String(qxFinalRes && qxFinalRes.reason || "final quarter model unavailable");
[ [ "hq", hqQ ], [ "lq", lqQ ], [ "q1", qQ.q1 ], [ "q2", qQ.q2 ], [ "q3", qQ.q3 ], [ "q4", qQ.q4 ], [ "q1_team_a", q1TeamAQ ], [ "q1_team_b", q1TeamBQ ] ].forEach(([ k, r ]) => {
if (!r) return;
r.pick = "NO PLAY";
r.edge = NaN;
r.reason = _why;
_liveNoPlayReasons[k] = _why;
});
hqPick = lqPick = "NO PLAY";
hqEdge = lqEdge = NaN;
}
if (qxFinalRes && qxFinalRes.ok === true && qxFinalRes !== qxRes) {
qxRes = qxFinalRes;
hqQ = _qxRow("hq", finalLines.hqLine);
lqQ = _qxRow("lq", finalLines.lqLine);
[ "q1", "q2", "q3", "q4" ].forEach(k => {
qQ[k] = _qxRow(k, finalLines[k + "Line"]);
if (qQ[k].reason) _liveNoPlayReasons[k] = qQ[k].reason;
});
if (hqQ.reason) _liveNoPlayReasons.hq = hqQ.reason;
if (lqQ.reason) _liveNoPlayReasons.lq = lqQ.reason;
hqPick = hqQ.pick;
lqPick = lqQ.pick;
hqEdge = hqQ.edge;
lqEdge = lqQ.edge;
const _q1TeamA_final = _q1TeamMarket("q1_team_a", finalLines.q1aLine, "A");
const _q1TeamB_final = _q1TeamMarket("q1_team_b", finalLines.q1bLine, "B");
if (_q1TeamA_final && bbStrictFinite(_q1TeamA_final.proj)) {
Object.assign(q1TeamAQ, _q1TeamA_final);
q1TeamAQ.proj = Number(q1TeamAQ.proj) + Number(window.__bbP10QuarterTeamOutputDeltas && window.__bbP10QuarterTeamOutputDeltas.teamA[0] || 0);
q1TeamAQ.edge = bbStrictFinite(finalLines.q1aLine) ? q1TeamAQ.proj - Number(finalLines.q1aLine) : NaN;
q1TeamAQ.pick = bbStrictFinite(q1TeamAQ.edge) && Number(q1TeamAQ.vol) > 0 && !rangeBlocks("q1_team_a") ? getPickForLeague(q1TeamAQ.edge, finalLines.q1aLine, "q1_team_a", {
teamSc: q1TeamAQ.proj,
blowoutGap: ftCalc.blowoutGap,
_edgeAlreadyScaled: true
}) : "NO PLAY";
if (q1TeamAQ.reason) _liveNoPlayReasons.q1_team_a = q1TeamAQ.reason;
}
if (_q1TeamB_final && bbStrictFinite(_q1TeamB_final.proj)) {
Object.assign(q1TeamBQ, _q1TeamB_final);
q1TeamBQ.proj = Number(q1TeamBQ.proj) + Number(window.__bbP10QuarterTeamOutputDeltas && window.__bbP10QuarterTeamOutputDeltas.teamB[0] || 0);
q1TeamBQ.edge = bbStrictFinite(finalLines.q1bLine) ? q1TeamBQ.proj - Number(finalLines.q1bLine) : NaN;
q1TeamBQ.pick = bbStrictFinite(q1TeamBQ.edge) && Number(q1TeamBQ.vol) > 0 && !rangeBlocks("q1_team_b") ? getPickForLeague(q1TeamBQ.edge, finalLines.q1bLine, "q1_team_b", {
teamSc: q1TeamBQ.proj,
blowoutGap: ftCalc.blowoutGap,
_edgeAlreadyScaled: true
}) : "NO PLAY";
if (q1TeamBQ.reason) _liveNoPlayReasons.q1_team_b = q1TeamBQ.reason;
}
}
}
await bbRunYieldToBrowser(table, "Applying simulated probabilities and market gates…", _bbRunId);
if (_bbRunAbandoned()) return;
engineDebug("quarter extremes", {
ok: !!(qxRes && qxRes.ok),
reason: qxRes && qxRes.reason,
tier: qxRes && qxRes.tier,
meta: qxRes && qxRes.meta,
hq: {
line: finalLines.hqLine,
proj: hqQ.proj,
edge: hqQ.edge,
pick: hqQ.pick,
why: hqQ.reason
},
lq: {
line: finalLines.lqLine,
proj: lqQ.proj,
edge: lqQ.edge,
pick: lqQ.pick,
why: lqQ.reason
}
});
if (ftCalc.ftSampleTier === "insufficient") {
ftPick = "NO PLAY";
aPick = "NO PLAY";
bPick = "NO PLAY";
_liveNoPlayReasons.ft = _policyNoPlayReason("ft", _liveNoPlayReasons.ft);
_liveNoPlayReasons.team_a = _policyNoPlayReason("team_a", _liveNoPlayReasons.team_a);
_liveNoPlayReasons.team_b = _policyNoPlayReason("team_b", _liveNoPlayReasons.team_b);
ftCalc.ftProj = NaN;
ftCalc.ftEdge = NaN;
ftCalc.projAFT = NaN;
ftCalc.aEdge = NaN;
ftCalc.projBFT = NaN;
ftCalc.bEdge = NaN;
}
if (h1Calc.h1SampleTier === "insufficient") {
h1Pick = "NO PLAY";
h1aPick = "NO PLAY";
h1bPick = "NO PLAY";
_liveNoPlayReasons.h1 = _policyNoPlayReason("h1", _liveNoPlayReasons.h1);
_liveNoPlayReasons.h1_team_a = _policyNoPlayReason("h1_team_a", _liveNoPlayReasons.h1_team_a);
_liveNoPlayReasons.h1_team_b = _policyNoPlayReason("h1_team_b", _liveNoPlayReasons.h1_team_b);
h1Calc.h1Proj = NaN;
h1Calc.h1Edge = NaN;
}
const _refreshFinalPick = (marketKey, edge, line, forcedBlock, context) => {
if (forcedBlock) {
if (rangeBlocks(marketKey)) _liveNoPlayReasons[marketKey] = _policyNoPlayReason(marketKey, ""); else _liveNoPlayReasons[marketKey] = _policyNoPlayReason(marketKey, _liveNoPlayReasons[marketKey] || "");
return "NO PLAY";
}
delete _liveNoPlayReasons[marketKey];
return getPickForLeague(edge, line, marketKey, context);
};
if (ftCalc.ftSampleTier !== "insufficient") {
ftPick = _refreshFinalPick("ft", ftCalc.ftEdge, ftLine, !!ftCalc.volatilityBlock || rangeBlocks("ft"), {
aSc: ftCalc.aS,
bSc: ftCalc.bS,
aScScores: ftCalc.aScores,
bScScores: ftCalc.bScores,
blowoutGap: ftCalc.blowoutGap,
_edgeAlreadyScaled: true
});
aPick = _refreshFinalPick("team_a", ftCalc.aEdge, aLine, !!ftCalc.volatilityBlock || rangeBlocks("team_a"), {
teamSc: ftCalc.aS,
blowoutGap: ftCalc.blowoutGap,
_edgeAlreadyScaled: true
});
bPick = _refreshFinalPick("team_b", ftCalc.bEdge, bLine, !!ftCalc.volatilityBlock || rangeBlocks("team_b"), {
teamSc: ftCalc.bS,
blowoutGap: ftCalc.blowoutGap,
_edgeAlreadyScaled: true
});
}
if (h1Calc.h1SampleTier !== "insufficient") {
h1Pick = _refreshFinalPick("h1", h1Calc.h1Edge, h1Line, !Number.isFinite(_h1VolRatio) || rangeBlocks("h1"), {
aSc: h1Calc.aS1,
bSc: h1Calc.bS1,
blowoutGap: ftCalc.blowoutGap,
_edgeAlreadyScaled: true
});
h1aPick = _refreshFinalPick("h1_team_a", h1aEdge, finalLines.h1aLine, !Number.isFinite(_h1VolRatio) || rangeBlocks("h1_team_a"), {
teamSc: h1Calc.aS1,
blowoutGap: ftCalc.blowoutGap,
_edgeAlreadyScaled: true
});
h1bPick = _refreshFinalPick("h1_team_b", h1bEdge, finalLines.h1bLine, !Number.isFinite(_h1VolRatio) || rangeBlocks("h1_team_b"), {
teamSc: h1Calc.bS1,
blowoutGap: ftCalc.blowoutGap,
_edgeAlreadyScaled: true
});
}
engineDebug("pick decisions", {
ft: summarizePickDecisionForDebug("FT Total", ftPick, ftLine, ftCalc.ftEdge, "", ftCalc.ftNote || ftCalc.ftProjectionNote || null, false),
h1: summarizePickDecisionForDebug("1H Total", h1Pick, h1Line, h1Calc.h1Edge, "", h1Calc.h1Note || h1Calc.h1ProjectionNote || null, false),
teamA: summarizePickDecisionForDebug("Team A Total", aPick, aLine, ftCalc.aEdge, "", ftCalc.ftNote || ftCalc.ftProjectionNote || null, false),
teamB: summarizePickDecisionForDebug("Team B Total", bPick, bLine, ftCalc.bEdge, "", ftCalc.ftNote || ftCalc.ftProjectionNote || null, false)
});
const ftVolatilityForConf = bbStrictFinite(ftCalc.ftVolRatio) ? Number(ftCalc.ftVolRatio) * getMarketVolLimit(league, "ft") : null;
const ftTrapMeta = typeof detectTrapMeta === "function" ? detectTrapMeta(ftCalc.ftEdge, ftLine, ftPick, league, "ft", ftVolatilityForConf) : {
flag: detectTrap(ftCalc.ftEdge, ftLine, ftPick, league, "ft", ftVolatilityForConf),
kind: "vol_risk",
label: ""
};
let ftTrap = !!ftTrapMeta.flag;
