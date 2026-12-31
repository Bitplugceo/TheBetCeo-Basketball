/* PART of index.html. Inside bbRunEngineImpl, piece 1 of 14. */
const {ftLine: ftLine, h1Line: h1Line, h2Line: h2Line, aLine: aLine, bLine: bLine} = finalLines;
engineDebug("projection pass 2", {
ft: summarizeCalcForDebug(ftCalc),
h1: summarizeCalcForDebug(h1Calc)
});
await bbRunYieldToBrowser(table, "Building H2 and quarter projections…", _bbRunId);
if (_bbRunAbandoned()) return;
_currentRunMarket = "ft";
let ftPick = ftCalc.volatilityBlock ? "NO PLAY" : rangeBlocks("ft") ? "NO PLAY" : getPickForLeague(ftCalc.ftEdge, ftLine, "ft", {
aSc: ftCalc.aS,
bSc: ftCalc.bS,
aScScores: ftCalc.aScores,
bScScores: ftCalc.bScores,
blowoutGap: ftCalc.blowoutGap,
_edgeAlreadyScaled: true
});
if (ftPick === "NO PLAY") _liveNoPlayReasons.ft = _policyNoPlayReason("ft", _liveNoPlayReasons.ft);
_currentRunMarket = "h1";
let h1Pick = !Number.isFinite(_h1VolRatio) ? "NO PLAY" : rangeBlocks("h1") ? "NO PLAY" : getPickForLeague(h1Calc.h1Edge, h1Line, "h1", {
aSc: h1Calc.aS1,
bSc: h1Calc.bS1,
blowoutGap: ftCalc.blowoutGap,
_edgeAlreadyScaled: true
});
if (h1Pick === "NO PLAY") _liveNoPlayReasons.h1 = _policyNoPlayReason("h1", _liveNoPlayReasons.h1);
const h2Calc = bbComputeSecondHalfProjection(league, parsed, AppState.context?.data || null, bbInjMult(g_injA), bbInjMult(g_injB));
let h2ProjA = h2Calc.ok ? h2Calc.projA : NaN;
let h2ProjB = h2Calc.ok ? h2Calc.projB : NaN;
let h2Proj = h2Calc.ok ? h2Calc.total : NaN;
let h2Edge = bbStrictFinite(h2Line) && Number(h2Line) > 0 && Number.isFinite(h2Proj) ? h2Proj - Number(h2Line) : NaN;
let h2Pick = marketAllowedForLeague("h2") && h2Calc.ok && !rangeBlocks("h2") && Number.isFinite(h2Edge) && h2ProjA >= 0 && h2ProjB >= 0 ? getPickForLeague(h2Edge, h2Line, "h2", {
aSc: h2ProjA,
bSc: h2ProjB,
blowoutGap: Math.abs(h2ProjA - h2ProjB),
_edgeAlreadyScaled: true
}) : "NO PLAY";
if (h2Pick === "NO PLAY" && marketAllowedForLeague("h2")) _liveNoPlayReasons.h2 = _policyNoPlayReason("h2", _liveNoPlayReasons.h2);
_currentRunMarket = "team_a";
let aPick = ftCalc.volatilityBlock ? "NO PLAY" : rangeBlocks("team_a") ? "NO PLAY" : getPickForLeague(ftCalc.aEdge, aLine, "team_a", {
teamSc: ftCalc.aS,
blowoutGap: ftCalc.blowoutGap,
_edgeAlreadyScaled: true
});
if (aPick === "NO PLAY") _liveNoPlayReasons.team_a = _policyNoPlayReason("team_a", _liveNoPlayReasons.team_a);
_currentRunMarket = "team_b";
let bPick = ftCalc.volatilityBlock ? "NO PLAY" : rangeBlocks("team_b") ? "NO PLAY" : getPickForLeague(ftCalc.bEdge, bLine, "team_b", {
teamSc: ftCalc.bS,
blowoutGap: ftCalc.blowoutGap,
_edgeAlreadyScaled: true
});
if (bPick === "NO PLAY") _liveNoPlayReasons.team_b = _policyNoPlayReason("team_b", _liveNoPlayReasons.team_b);
let h1aEdge = marketAllowedForLeague("h1_team_a") && bbStrictFinite(h1Calc.projA1H) && bbStrictFinite(finalLines.h1aLine) && finalLines.h1aLine > 0 ? h1Calc.projA1H - finalLines.h1aLine : NaN;
let h1bEdge = marketAllowedForLeague("h1_team_b") && bbStrictFinite(h1Calc.projB1H) && bbStrictFinite(finalLines.h1bLine) && finalLines.h1bLine > 0 ? h1Calc.projB1H - finalLines.h1bLine : NaN;
let h1aPick = !Number.isFinite(_h1VolRatio) ? "NO PLAY" : rangeBlocks("h1_team_a") ? "NO PLAY" : getPickForLeague(h1aEdge, finalLines.h1aLine, "h1_team_a", {
teamSc: h1Calc.aS1,
blowoutGap: ftCalc.blowoutGap,
_edgeAlreadyScaled: true
});
let h1bPick = !Number.isFinite(_h1VolRatio) ? "NO PLAY" : rangeBlocks("h1_team_b") ? "NO PLAY" : getPickForLeague(h1bEdge, finalLines.h1bLine, "h1_team_b", {
teamSc: h1Calc.bS1,
blowoutGap: ftCalc.blowoutGap,
_edgeAlreadyScaled: true
});
if (h1aPick === "NO PLAY") _liveNoPlayReasons.h1_team_a = _policyNoPlayReason("h1_team_a", _liveNoPlayReasons.h1_team_a);
if (h1bPick === "NO PLAY") _liveNoPlayReasons.h1_team_b = _policyNoPlayReason("h1_team_b", _liveNoPlayReasons.h1_team_b);
let qxRes = null, qxPre = null, _qxBaseSnapshot = null;
const _qxIds = bbQxTeamIds();
