/* PART of index.html. */
/* Restored 2 Jan 2027 with getTrackerImpactKeyFromPickLike below: these three
   helpers were gone while their callers stayed (tracker analytics, impact label). */
function labelFromKeyMap(key, map, fallback) {
const k = String(key == null ? "" : key).trim().toLowerCase();
return map && Object.prototype.hasOwnProperty.call(map, k) ? map[k] : fallback;
}
/* the letter as a number, for the order of picks and the choice between two that are level (restored 2 Jan 2027: gone with the other helpers) */
function getConfidenceRank(grade = "") {
return labelFromKeyMap(bbNormalizeGradeLabel(grade), { a: 4, b: 3, c: 2 }, 0);
}
function getEdgeBucketSortRank(key) {
return labelFromKeyMap(key, { extreme: 0, strong: 1, medium: 2, small: 3, micro: 4, unknown: 5 }, 9);
}
function getTrackedPickEdgeBucketLabel(key = "") {
return labelFromKeyMap(key || "unknown", {
micro: "Micro edge (<3%)",
small: "Small edge (3-5%)",
medium: "Medium edge (5-7.5%)",
strong: "Strong edge (7.5-10%)",
extreme: "Extreme edge (10%+)",
unknown: "Edge unknown"
}, "Edge unknown");
}
/* The tracker's note on a pick, as one group key for the impact card. The soft
   influence carries its reasons; a would-block outranks weak/strong, and a pick
   whose lock was restricted stands in its own group. Anything else: no note.
   (Restored 2 Jan 2027: the definition was gone while its callers stayed, so
   every tracked pick without a saved key threw a ReferenceError live.) */
function getTrackerImpactKeyFromPickLike(pick = {}) {
const p = pick && typeof pick === "object" ? pick : {};
const saved = String(p.trackerImpactKey || p.diagnostics?.trackerImpactKey || "").trim().toLowerCase();
if ([ "would_block", "weak", "strong", "restricted", "none" ].includes(saved)) return saved;
const soft = p.trackerSoftInfluence || p.diagnostics?.trackerSoftInfluence || null;
const reasons = (Array.isArray(soft?.reasons) ? soft.reasons : soft?.reasons ? [ soft.reasons ] : []).map(r => String(r || "").toLowerCase());
if (reasons.some(r => r.includes("no-play block") || r.includes("would_block") || r.includes("would block"))) return "would_block";
if (reasons.some(r => r.includes("weak market"))) return "weak";
if (reasons.some(r => r.includes("strong market"))) return "strong";
if (p.lockRestricted || soft?.lockRestricted) return "restricted";
return "none";
}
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
/* Restored 2 Jan 2027, same deleted chunk as above: the edge of a tracked pick
   in points. A saved edge stands as it is; else the edge share of the line
   (edgePct, in percent unless its unit says fraction), from the pick or its
   godsEyeMemory. No edge known: null, never invented. */
function getTrackedPickEdgeAbsPoints(pick = {}) {
const p = pick && typeof pick === "object" ? pick : {};
if (bbStrictFinite(p.edge)) return Math.abs(Number(p.edge));
const mem = p.godsEyeMemory && typeof p.godsEyeMemory === "object" ? p.godsEyeMemory : {};
const pct = bbStrictFinite(p.edgePct) ? Number(p.edgePct) : bbStrictFinite(mem.edgePct) ? Number(mem.edgePct) : NaN;
const unit = String(p.edgePctUnit || mem.edgePctUnit || "percent").toLowerCase();
const line = bbStrictFinite(p.lineAtPick) ? Number(p.lineAtPick) : bbStrictFinite(p.line) ? Number(p.line) : NaN;
if (!bbStrictFinite(pct) || !bbStrictFinite(line) || !line) return null;
return Math.abs(unit === "fraction" ? pct * line : pct / 100 * line);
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
