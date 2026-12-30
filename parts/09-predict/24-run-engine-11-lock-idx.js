/* PART of index.html. Inside bbRunEngineImpl, piece 11 of 14. */
finalPicksForDisplay.forEach(p => {
if (!p || p.pick === "NO PLAY" || !bbStrictFinite(p.edge) || !p.marketKey) return;
const _heBase = getLeagueEdgePointThreshold(p.league || league, p.marketKey);
const threshold = bbStrictFinite(p.effectiveThreshold) && Number(p.effectiveThreshold) > 0 ? Number(p.effectiveThreshold) : _heBase;
if (!bbStrictFinite(threshold) || threshold <= 0) return;
const edgeMultiple = Math.abs(Number(p.edge)) / threshold;
const _heGrade = /^[ABC]/.test(String(p.confidence || "")) ? p.confidence : "UNRATED";
p.highEdgeFlag = edgeMultiple >= 1.5;
p.highEdgeMultiple = Number(edgeMultiple.toFixed(2));
const _strongThr = bbLeagueEdgeTierValue(p.league || league, p.marketKey, "strong");
p.strongThreshold = Number.isFinite(_strongThr) ? _strongThr : null;
p.strongEdge = Number.isFinite(_strongThr) && Math.abs(Number(p.edge)) + 1e-9 >= _strongThr;
p.highEdgeFlagReason = p.highEdgeFlag ? `Edge (${Number(p.edge).toFixed(1)}) is ${p.highEdgeMultiple}x the ${Number(threshold.toFixed(2))} pt threshold for this market — verify the line before staking. Grade (${_heGrade}) reflects calibrated history, not this flag.` : null;
});
let lockIdx = selectLock(finalPicksForDisplay.map(p => bbLockSelectorCandidateFromPick(p, league)));
lockIdx = bbLockRankChoose(finalPicksForDisplay, lockIdx, league);
finalPicksForDisplay.forEach(p => {
if (p && typeof p === "object") p.isLock = false;
});
if (Number.isFinite(lockIdx) && lockIdx >= 0 && finalPicksForDisplay[lockIdx] && finalPicksForDisplay[lockIdx].pick !== "NO PLAY" && finalPicksForDisplay[lockIdx].pick !== "NaN") {
finalPicksForDisplay[lockIdx].isLock = true;
}
if (_bbRunAbandoned()) {
engineDebug("run abandoned by watchdog — late results discarded");
return;
}
await bbRunYieldToBrowser(table, "Preparing final prediction table…", _bbRunId);
if (_bbRunAbandoned()) return;
