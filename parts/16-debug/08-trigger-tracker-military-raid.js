/* PART of index.html. */
/* Design: one tap repairs all that can be repaired (shared/raid.js runs the steps, most of them at the same time) */
async function triggerTrackerMilitaryRaid() {
const all = () => [ ...(AppState.tracker.state.activePicks || []), ...(AppState.tracker.state.archivedPicks || []) ].filter(Boolean);
const open = () => all().filter(p => String(p.resultStatus || "pending").toLowerCase() === "pending"), games = () => new Set(open().map(p => String(p.eventId)));
const known = games();
let held = [];
try {
return await window.engineRaid.run({
log: raidLog,
open: () => Array.from(new Set(open().map(p => String(p.signature || p.id || p.eventId + "|" + p.marketKey + "|" + p.side)))),
first: [ [ "free what is stuck", () => {
if (g_refreshTrackedPicksInFlight && Date.now() - (window.__bbRefreshStartedAt || 0) > 3e4) g_refreshTrackedPicksInFlight = false;
g_bbResultAskedAt.clear();
g_bbFinalAsked.clear();
g_bbRealIds.forEach((v, k) => { if (!v.sr && !v.espn) g_bbRealIds.delete(k); });
} ], [ "double picks", () => {
const r = reconcileTrackerBucketConflicts(AppState.tracker.state.activePicks, AppState.tracker.state.archivedPicks);
AppState.tracker.state.activePicks = r.activePicks;
AppState.tracker.state.archivedPicks = r.archivedPicks;
g_bbRdSaveHold = { count: 0, picks: [] };
} ] ],
jobs: [ [ "results", () => refreshTrackedPickResults() ], [ "live games", () => freshLiveGameClocks() ], [ "picks saved on the server", async () => {
await hydrateTrackedPicks(false);
if (g_bbHydrateMiss) throw new Error("the server did not hand out the picks");
if (![ ...games() ].some(g => !known.has(g))) return;
await Promise.resolve(_liveClockPollPromise).catch(() => {});
await Promise.all([ refreshTrackedPickResults(), pollLiveGameClocks() ]);
} ], [ "missing scores", async () => (await bbTmBackfillGameScores({ force: true })).filled ], [ "old storage keys", async () => (await purgeZombieTrackerStorageKeys(getTrackerLocalStateStableKey())).purged ], [ "newest predictions and auto picks", async () => {
if (window.bbReady) await window.bbReady.pull(true);
return window.bbAutoPicks ? window.bbAutoPicks.importAuto() : 0;
} ], [ "learned settings", () => window.bbEvPromotions && window.bbEvPromotions.pull(true) ] ],
last: [ [ "archive", () => {
if (g_bbRdSaveHold) held = g_bbRdSaveHold.picks;
g_bbRdSaveHold = null;
archiveExpiredTrackedPicks();
bbTrackerRepairSweep();
} ], [ "counts", () => {
rebuildTrackerStats();
const now = games();
[ ...g_liveGameStatus.keys() ].forEach(id => { if (!now.has(String(id))) g_liveGameStatus.delete(id); });
} ], [ "redraw", () => {
renderTrackedPicks();
if (isTrackerReportView()) renderTrackerAnalytics();
} ], [ "save", () => forceTrackerSaveNow(held) ] ],
after: [ [ "results for the learner", () => window.bbSettlePull && window.bbSettlePull() ], [ "backup", async () => {
await bbArchivePushTrackerState(false);
await bbArchiveVerifyPendingPicks();
} ] ]
});
} finally {
g_bbRdSaveHold = null;
}
}
function getDebugSeverity(line) {
const text = String(line || "").toLowerCase().replace(/"[a-z0-9_]*(?:fail|error|mismatch|reject)[a-z0-9_]*"\s*:\s*(?:0|null|false|""|\[\]|\{\})(?=\s*[,}\]])/g, "").replace(/\b(?:no|not an?|without|zero|0)\s+(?:errors?|failures?|fails?|mismatches|rejections?)\b/g, "").replace(/\berror[- ]free\b|\bforecast[- ]errors?\b/g, "");
if (!text) return "";
const harmless = [ "rate limit active", "request skipped", "rate-limited", "no upcoming", "no matches shown", "not listed on sportybet", "slate incomplete", "fixtures for this date", "unified full-market simulation" ];
const noStandings = text.includes("fetchleaguestandings failed") && text.includes("404");
if (noStandings || harmless.some(w => text.includes(w))) {
let rest = harmless.reduce((t, w) => t.split(w).join(" "), text);
if (noStandings) rest = rest.split("fetchleaguestandings failed").join(" ").split("404").join(" ");
if (/"[a-z0-9_]*(?:fail|error|mismatch|reject)[a-z0-9_]*"\s*:\s*(?:[1-9]\d*|true)/.test(rest) || /\b(critical|fatal|fail|failed|failure|error|mismatch|rejected|rejection)\b/.test(rest)) return "error";
return "ok";
}
if (text.includes("tk3 cache unreadable/corrupt") || text.includes("tk3 local cache unavailable") || text.includes("tk3 cache write failed")) return "warn";
if (text.includes("normal fallback") || text.includes("worker path unavailable") || text.includes("using direct espn") || text.includes("direct path miss") || text.includes("short worker fallback") || text.includes("direct allowlisted hosts") || text.includes("worker fetch failed, trying direct") || text.includes("trying direct espn")) {
return "ok";
}
if (/\b(critical|fatal|fail|failed|failure|error|mismatch|rejected|rejection|runtime|uncaught|exception|invalid state|invalid operation|missing competition data)\b/.test(text)) {
return "error";
}
if (/\b(warning|warn|fallback|watch|pending)\b/.test(text)) return "warn";
if (/\b(settled|success|pass|snapshot|merged|response|push start|complete|verified)\b/.test(text)) return "ok";
return "";
}
function getDebugSeverityClass(line) {
const severity = getDebugSeverity(line);
if (severity === "error") return "debug-critical";
if (severity === "warn") return "debug-warn";
if (severity === "ok") return "debug-ok";
return "";
}
function isIgnoredEngineWatchLine(line = "") {
const text = String(line || "").toLowerCase().trim();
if (!text) return false;
const _ignored = text.includes("worker path unavailable") || text.includes("trying direct espn") || text.includes("normal fallback") || text.includes("worker fetch failed") || text.includes("validation failed") || text.includes("run blocked missing league") || text.includes("run blocked duplicate teams") || text.includes("final prediction integrity") || text.includes("finished with no tracker changes") || text.includes("no tracker changes") || text.includes('confidence":"nan') || text.includes('"no-play"') || text.includes("critical network block") || text.includes("fetch is aborted") || text.includes("hydrate failed") || text.includes("/statistics") || text.includes("directsofa http 403") || text.includes("direct allowlisted fetch failed") || text.includes("ss event statistics") || text.includes("watchdog fetch") || text.includes("cloud-sync") || text.includes("worker timeout") || text.includes("fallback proxy") || text.includes("http 400") || text.includes("http 403") || text.includes("nba-g-league") || text.includes("soft-fail") || text.includes("fetcheuroleagueclubs soft-fail") || text.includes("fetchapiliveeuroseasongames failed") || text.includes("findincrowdeurogame") || text.includes("byeventid season failed") || text.includes("incrowd euro live poll failed") || text.includes("directeuroleague timeout") || text.includes("directeurocup timeout") || text.includes("directespn timeout") || text.includes("directsofa timeout");
return _ignored;
}
if (!window.__BB_GLOBAL_REJECTION_LISTENER__) {
window.__BB_GLOBAL_REJECTION_LISTENER__ = function(event) {
const err = event && event.reason;
const detail = {
message: err && err.message ? err.message : String(err),
stack: err && err.stack ? err.stack : "No stack trace available",
expected: !!(err && err.bbExpectedNetwork === true)
};
if (typeof engineDebug === "function") engineDebug("UNHANDLED PROMISE REJECTION", detail);
};
window.addEventListener("unhandledrejection", window.__BB_GLOBAL_REJECTION_LISTENER__);
}
