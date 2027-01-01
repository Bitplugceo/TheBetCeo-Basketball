/* PART of index.html. */
/* Design: A tracked pick keeps what the tracker, reports and settlement show; working data of the prediction is dropped once it is settled. */
const BB_TRACKER_SETTLED_DROP = new Set([ "windowIdentities", "resolvedConfig", "h2hCompetition", "phase1Qualification", "adjustmentDependence", "marketIntegrity", "edgeVsMarket", "evPerUnit", "noVigProb", "closingNoVigProb", "clvNoVig", "engineBuild", "smartLineApplied", "smartLineMeta", "latestSeenLine", "latestSeenAt", "lineMoveProxy", "massacre", "intelligence" ]);
const BB_TRACKER_UPLOAD_DROP = new Set([ "windowIdentities", "resolvedConfig" ]);
const BB_TRACKER_SNAPSHOT_KEEP_MS = 3 * 864e5;
const g_bbSlimPicks = new WeakSet;
function bbTrackerSlimMemory(p) {
const g = p.godsEyeMemory;
if (!g || typeof g !== "object") return g;
const o = {};
[ "pace", "netA", "netB", "aVol", "bVol" ].forEach(k => { if (g[k] != null) o[k] = g[k]; });
[ "edgePct", "edgePctUnit", "sampleTier", "hasH2H", "trap", "volatilityRatio" ].forEach(k => { if (g[k] != null && (p[k] == null || p[k] === "")) o[k] = g[k]; });
return o;
}
function bbTrackerSlimPick(p, nowMs) {
const st = String(p && p.resultStatus || "pending").toLowerCase(), settled = st !== "" && st !== "pending", now = nowMs || Date.now(), o = {};
const born = Date.parse(p && (p.eventDate || p.createdAt) || "") || 0, old = born > 0 && now - born > BB_TRACKER_SNAPSHOT_KEEP_MS;
for (const k in p) {
if (settled && BB_TRACKER_SETTLED_DROP.has(k)) continue;
if (old && (k === "snapshot" && settled && (p._hasSnap === true || now - born > 30 * 864e5) || BB_TRACKER_UPLOAD_DROP.has(k))) continue;
o[k] = p[k];
}
if (settled && o.godsEyeMemory) o.godsEyeMemory = bbTrackerSlimMemory(o);
return o;
}
