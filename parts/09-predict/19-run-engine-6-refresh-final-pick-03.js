/* PART of index.html. Inside bbRunEngineImpl, piece 6 of 14. */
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
