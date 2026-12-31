/* PART of index.html. */
var g_bbRdSaveHold = null;
async function forceTrackerSaveNow(coveragePicks = []) {
if (g_bbRdSaveHold) {
g_bbRdSaveHold.count++;
if (Array.isArray(coveragePicks) && coveragePicks.length) g_bbRdSaveHold.picks.push(...coveragePicks);
return;
}
clearTrackerFollowupRefresh();
if (g_trackerSaveTimer) {
clearTimeout(g_trackerSaveTimer);
g_trackerSaveTimer = null;
}
AppState.tracker.state.updatedAt = (new Date).toISOString();
await saveTrackerStateToLocal();
g_trackerSaveVersion = Math.max(g_trackerSaveVersion + 1, g_trackerPersistedVersion + 1);
try {
await flushTrackerSave();
} catch (err) {
console.error("[BB Engine] forceTrackerSaveNow failed", err);
}
if (Array.isArray(coveragePicks) && coveragePicks.length) {
const coverage = repairMissingTrackerCoverage(coveragePicks);
if (coverage.repaired > 0) {
try {
await saveTrackerStateToLocal();
await flushTrackerSave();
} catch (err) {
engineDebug("tracker coverage repair save failed", {
error: err?.message || String(err),
repaired: coverage.repaired
});
}
}
}
}
var BB_TK3_BASE = TRACKER_API_URL + "/v3";
var BB_TK3_BUNDLE_BYTES = 256 * 1024;
var BB_TK3_SNAP_BUNDLE_BYTES = 400 * 1024;
var BB_TK3_DELTA_BYTES = 60 * 1024;
var BB_TK3_DELTA_CHUNK_BYTES = 256 * 1024;
var BB_TK3_DELTA_MAX_PICKS = 30;
var BB_TK3_DELTA_MAX_DAYS = 2;
var BB_TK3_IDS_PER_GET = 40;
var g_bbTk3Mode = null;
var g_bbTk3Manifest = null;
var g_bbTk3Cache = null;
var g_bbTk3MergedRev = null;
var g_bbTk3ServerTomb = new Set;
var g_bbTk3HashMemo = new Map;
var g_bbTk3SnapLoading = null;
var g_bbTk3Stats = {
manifestFetches: 0,
fullDownloads: 0,
chunkRequests: 0,
chunkIdsFetched: 0,
deltaPosts: 0,
picksPosted: 0,
snapRequests: 0,
snapsAttached: 0,
cacheLoaded: false,
cacheCorrupt: false,
cacheReadFailed: false,
seededFromCache: false,
lastError: null
};
function bbTk3Day(p) {
const s = String(p && (p.createdAt || p.eventDate) || "");
if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
const t = Date.parse(s);
return bbStrictFinite(t) ? new Date(t).toISOString().slice(0, 10) : "0000-00-00";
}
function bbTk3IsSettled(p) {
const st = String(p && p.resultStatus || "").toLowerCase();
return st !== "" && st !== "pending";
}
function bbTk3Key(p) {
return p ? String(p.pickId || p.signature || "") : "";
}
function bbTk3CacheKey(kind) {
return "bb_tk3:" + getTrackerUserKey() + ":" + kind;
}
function bbTk3Stable(v) {
if (v === null || typeof v !== "object") return JSON.stringify(v === undefined ? null : v);
if (Array.isArray(v)) return "[" + v.map(bbTk3Stable).join(",") + "]";
const ks = Object.keys(v).filter(k => v[k] !== undefined).sort();
return "{" + ks.map(k => JSON.stringify(k) + ":" + bbTk3Stable(v[k])).join(",") + "}";
}
function bbTk3HashStr(s) {
let h = 2166136261;
for (let i = 0; i < s.length; i++) {
h ^= s.charCodeAt(i);
h = Math.imul(h, 16777619);
}
return (h >>> 0).toString(36) + ":" + s.length;
}
