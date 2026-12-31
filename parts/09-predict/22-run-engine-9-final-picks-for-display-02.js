/* PART of index.html. Inside bbRunEngineImpl, piece 9 of 14. */
const mktOrderMap = isWnbaRun ? {
ft: 1,
h1: 2,
h2: 3,
team_a: 4,
team_b: 5,
q1_team_a: 6,
q1_team_b: 7,
q1: 8,
q2: 9,
q3: 10,
q4: 11,
hq: 12,
lq: 13
} : {
ft: 1,
h1: 2,
h2: 3,
team_a: 4,
team_b: 5,
h1_team_a: 6,
h1_team_b: 7,
q1_team_a: 8,
q1_team_b: 9,
q1: 10,
q2: 11,
q3: 12,
q4: 13,
hq: 14,
lq: 15
};
finalPicks.forEach(pick => {
if (!pick || typeof pick !== "object") return;
let otAllowance = typeof bbOtAllowance === "function" ? Number(bbOtAllowance(league, pick.marketKey)) : 0;
const _usedOt = pick.marketKey === "ft" ? ftCalc?.otAllowFt : pick.marketKey === "team_a" ? ftCalc?.otAllowA : pick.marketKey === "team_b" ? ftCalc?.otAllowB : undefined;
if (bbStrictFinite(_usedOt)) {
otAllowance = Number(_usedOt);
}
if (pick.marketKey === "ft" || pick.marketKey === "team_a" || pick.marketKey === "team_b") pick.otAllowanceUsed = Number.isFinite(otAllowance) ? otAllowance : 0;
pick.rawEdge = bbStrictFinite(pick.edge) ? Number(pick.edge) - (Number.isFinite(otAllowance) ? otAllowance : 0) : null;
});
finalPicks.sort((a, b) => (mktOrderMap[a.marketKey] || 99) - (mktOrderMap[b.marketKey] || 99));
const finalPicksForDisplay = finalPicks.map(p => applySmartLineToPick(p, rawMarketInputs[p.marketKey], league, rangeStates[p.marketKey])).map(p => {
if (p && p.pick === "NO PLAY") {
p.noPlayReason = p.noPlayReason || _liveNoPlayReasons[p.marketKey] || p.whyPick || (p.proj != null && bbStrictFinite(p.proj) ? typeof bbEvalForPick === "function" && bbEvalForPick(p, league).reason || "did not clear the edge/threshold gate" : "no projection (missing inputs)");
p.note = null;
p.intelligenceNote = null;
p.reconNote = null;
p.whyPick = p.noPlayReason;
}
return p;
}).filter(Boolean);
try {
const _marginPicks = bbBuildMarginMarketPicks({
ftCalc: ftCalc,
league: league,
fixtureMeta: fixtureMeta,
finalLines: finalLines,
marketAllowed: marketAllowedForLeague
});
_marginPicks.forEach(_mmPick => {
if (!_mmPick) return;
_mmPick.modelStatus = {
fullModel: !!_mmPick.fullModel,
hardBlockReason: _mmPick.noPlayReason || null,
statusVersion: "model-status-v2"
};
finalPicksForDisplay.push(_mmPick);
});
} catch (_mmEarlyErr) {
engineDebug("[MARGIN-MARKETS] early market generation failed", {
error: _mmEarlyErr && _mmEarlyErr.message
});
}
finalPicksForDisplay.forEach(p => {
if (!p) return;
const mk = String(p.marketKey || "").toLowerCase();
const calcMap = {
ft: ftCalc,
h1: h1Calc,
team_a: ftCalc,
team_b: ftCalc,
h1_team_a: h1Calc,
h1_team_b: h1Calc
};
const c = calcMap[mk];
if (p.effectiveThreshold == null && Number.isFinite(_liveEffectiveThresholds[p.marketKey])) p.effectiveThreshold = _liveEffectiveThresholds[p.marketKey];
const _q1Now = qxRes && qxRes.q1 && qxRes.q1.mean, _q1Pre = _qxPreOf("q1");
p.preAdjustmentProj = bbQxIsKey(mk) ? _qxPreOf(mk) : mk === "h2" ? h2Calc && h2Calc.ok ? h2Calc.preAdjustmentTotal : null : /^q1_team_[ab]$/.test(mk) ? _q1Now > 0 && bbStrictFinite(_q1Pre) && bbStrictFinite(p.proj) ? p.proj * _q1Pre / _q1Now : null : bbPreAdjustmentForMarket(mk, c);
});
finalPicksForDisplay.forEach(p => {
p.smartLineNoPlay = p.displayPick === "NO PLAY" && p.pick !== "NO PLAY";
});
finalPicksForDisplay.forEach(p => {
if (p.pick === "NO PLAY") {
p.displayPick = "NO PLAY";
p.bufferedPickText = "NO PLAY";
}
});
applySoftTrackerInfluenceToPicks(finalPicksForDisplay);
