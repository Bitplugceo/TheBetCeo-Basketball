/* PART of index.html. */
function getTrackerImpactLabel(key = "") {
return labelFromKeyMap(key || "none", {
would_block: "Would have been blocked",
weak: "Weak market",
strong: "Strong market",
restricted: "Lock restricted"
}, "No tracker note");
}
function getLatestSeenLineForTrackedPick(pick = {}) {
const cl = Number(pick?.closingLine);
return bbStrictFinite(cl) && cl > 0 ? cl : null;
}
function getTrackedPickLineMoveProxy(pick = {}) {
if (bbPublishedLine(pick) > 0) pick = Object.assign({}, pick, { lineAtPick: bbPublishedLine(pick) }); /* the line of its first day */
const lineAtPick = [pick?.lineAtPick, pick?.line].map((x) => (x == null || typeof x === "boolean" ? NaN : Number(x))).find((x) => Number.isFinite(x) && x > 0); /* the first of them that is a line */
const latestLine = getLatestSeenLineForTrackedPick(pick);
  const side = String(pick?.side || getPickSideFromText(pick?.predictionText || "")).trim().toLowerCase();
if (!bbStrictFinite(lineAtPick) || lineAtPick <= 0 || !bbStrictFinite(latestLine) || ![ "over", "under" ].includes(side)) {
return {
state: "unknown",
delta: null,
latestLine: bbStrictFinite(latestLine) ? latestLine : null,
favorable: null
};
}
const delta = Number((latestLine - lineAtPick).toFixed(2));
if (Math.abs(delta) < .24) {
return {
state: "flat",
delta: delta,
latestLine: latestLine,
favorable: null
};
}
const favorable = side === "over" ? latestLine > lineAtPick : latestLine < lineAtPick;
return {
state: favorable ? "favorable" : "unfavorable",
delta: delta,
latestLine: latestLine,
favorable: favorable
};
}
function buildSettledPickRecord(items = []) {
return bbTrackerRecord(items);
}
function getBestPickShadowSortScore(pick = {}) {
const lockScore = pick?.isLock ? 1e3 : 0;
const confidenceScore = getConfidenceRank(pick?.confidenceGrade || pick?.confidence) * 100;
const edgeScore = bbStrictFinite(getTrackedPickEdgeAbsPoints(pick)) ? getTrackedPickEdgeAbsPoints(pick) : 0;
return lockScore + confidenceScore + edgeScore;
}
function buildBestPickOnlyShadowExperiment(items = []) {
const settledItems = (Array.isArray(items) ? items : []).filter(pick => {
const status = String(pick?.resultStatus || "").toLowerCase();
return [ "win", "loss", "push" ].includes(status) && !TableView.isVoid(pick);
});
const grouped = new Map;
settledItems.forEach(pick => {
const eventKey = String(pick?.eventId || (pick?.matchupKey ? pick.matchupKey + "|" + String(pick?.eventDate || pick?.createdAt || "").slice(0, 10) : "") || `${pick?.homeTeam || "—"}_${pick?.awayTeam || "—"}_${pick?.eventDate || ""}`);
const groupKey = [ String(pick?.league || "unknown"), eventKey ].join("|");
if (!grouped.has(groupKey)) grouped.set(groupKey, []);
grouped.get(groupKey).push(pick);
});
const bestOnly = [];
grouped.forEach(rows => {
const winner = rows.slice().sort((a, b) => {
const aScore = getBestPickShadowSortScore(a) || 0;
const bScore = getBestPickShadowSortScore(b) || 0;
const scoreDiff = bScore - aScore;
if (scoreDiff !== 0) return scoreDiff;
return Number(getTrackedPickEdgeAbsPoints(b) || 0) - Number(getTrackedPickEdgeAbsPoints(a) || 0);
})[0];
if (winner) bestOnly.push(winner);
});
const allRecord = buildSettledPickRecord(settledItems);
const bestRecord = buildSettledPickRecord(bestOnly);
return {
gameCount: grouped.size,
rows: [ {
mode: "All tracked picks",
gameCount: grouped.size,
...allRecord
}, {
mode: "Best pick only",
gameCount: grouped.size,
...bestRecord
} ]
};
}
