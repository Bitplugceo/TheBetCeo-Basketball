/* PART of index.html. */
const _thresholdFloor = Math.max(0, threshold - _edgeTolerance);
if (Math.abs(scaledEdge) + 1e-9 < _thresholdFloor || scaledEdge === 0) {
ctx.noPlayReason = "edge " + (scaledEdge > 0 ? "+" : "") + scaledEdge.toFixed(2) + " pts below required " + threshold.toFixed(2) + " pts (maximum allowed shortfall " + _edgeTolerance.toFixed(2) + " pts)";
ctx.nearThresholdAccepted = false;
return "NO PLAY";
}
ctx.thresholdTolerancePointsUsed = Math.max(0, threshold - Math.abs(scaledEdge));
ctx.nearThresholdAccepted = ctx.thresholdTolerancePointsUsed > 1e-9;
ctx.noPlayReason = null;
if (Number.isFinite(thresholdInfo.strong) && thresholdInfo.strong > 0) {
ctx.strongThreshold = Number(thresholdInfo.strong);
ctx.strongEdge = Math.abs(scaledEdge) + 1e-9 >= ctx.strongThreshold;
}
return scaledEdge > 0 ? "OVER " + displayLine(Number(line)) : "UNDER " + displayLine(Number(line));
}
