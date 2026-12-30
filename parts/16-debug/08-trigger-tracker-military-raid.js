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
function maybeReadH2HEnabled(kind, snapshotOverride = null) {
return true;
}
function summarizeFetchMetaForDebug() {
const out = {};
[ "A", "B" ].forEach(side => {
const sideMeta = AppState.fetchMeta[side] || {};
out[side] = {};
[ "ft", "h1" ].forEach(bucket => {
out[side][bucket] = {
source: String(sideMeta?.[bucket]?.source || "manual")
};
});
});
return out;
}
function summarizeFixtureMetaForDebug(meta = {}) {
return {
league: String(meta?.league || ""),
eventId: String(meta?.eventId || ""),
eventDate: String(meta?.eventDate || ""),
homeTeam: String(meta?.homeTeam || ""),
awayTeam: String(meta?.awayTeam || "")
};
}
function summarizeParsedForDebug(parsed = {}) {
const summary = {};
Object.keys(parsed || {}).slice(0, 40).forEach(key => {
const value = parsed[key];
if (Array.isArray(value)) {
summary[key] = {
type: "array",
count: value.length,
sample: value.slice(0, 3)
};
} else if (value && typeof value === "object") {
summary[key] = {
type: "object",
keys: Object.keys(value).slice(0, 8)
};
} else {
summary[key] = value;
}
});
return summary;
}
function summarizeCalcForDebug(calc = {}) {
return {
ftProj: Number(calc?.ftProj),
h1Proj: Number(calc?.h1Proj),
projAFT: Number(calc?.projAFT),
projBFT: Number(calc?.projBFT),
ftEdge: Number(calc?.ftEdge),
h1Edge: Number(calc?.h1Edge),
aEdge: Number(calc?.aEdge),
bEdge: Number(calc?.bEdge),
ftSampleTier: String(calc?.ftSampleTier || ""),
h1SampleTier: String(calc?.h1SampleTier || ""),
ftProjectionOnly: !!calc?.ftProjectionOnly,
h1ProjectionOnly: !!calc?.h1ProjectionOnly,
ftHasH2H: !!calc?.ftHasH2H,
h1HasH2H: !!calc?.h1HasH2H,
defensiveFloorFlag: !!calc?.defensiveFloorFlag,
blowoutGap: Number(calc?.blowoutGap),
volatilityBlock: !!calc?.volatilityBlock,
aS: Number(calc?.aS),
bS: Number(calc?.bS),
aS1: Number(calc?.aS1),
bS1: Number(calc?.bS1),
aS2: Number(calc?.aS2),
bS2: Number(calc?.bS2)
};
}
function summarizePickDecisionForDebug(name, pick, line, edge, confidence, note, trap = false) {
return {
name: name,
pick: pick,
line: Number(line),
edge: Number(edge),
confidence: confidence == null || confidence === "" || String(confidence).toUpperCase() === "NAN" ? "no-play" : bbNormalizeGradeLabel(confidence),
note: note ? String(note) : "",
trap: !!trap
};
}
function getEngineFetchLabel(url) {
try {
const u = new URL(String(url), window.location.href);
const params = new URLSearchParams(u.search);
for (const k of [ ...params.keys() ]) if (/token|api[-_]?key|password|passwd|pin|auth|secret|credential|signature|^key$|^user/i.test(k)) params.set(k, "redacted");
return `${u.pathname}${params.toString() ? "?" + params.toString() : ""}`;
} catch (err) {
return String(url || "").replace(/([?&][^=&]*(?:token|key|pass|pin|auth|secret|credential|signature|user)[^=&]*=)[^&#]*/gi, "$1redacted").slice(0, 160);
}
}
function getTrackerStateDebugScore(state) {
return getTrackerStateLocalScore(state || {});
}
function updateTrackerInsightsButton() {
const copyBtn = document.getElementById("trackerCopyDataBtn");
const configBtn = document.getElementById("trackerConfigBtn");
const militaryBtn = document.getElementById("trackerMilitaryRaidBtn");
const titleEl = document.getElementById("trackerHeadTitle");
if (titleEl) {
if (isTrackerPicksView()) titleEl.textContent = "Tracked Picks"; else if (isTrackerDebugView()) titleEl.textContent = "System Logs"; else if (isTrackerReportView()) titleEl.textContent = "Engine Report"; else if (isTrackerConfigsView()) titleEl.textContent = "Self-Learning Engine"; else if (isTrackerHealthView()) titleEl.textContent = "Engine Health";
}
if (militaryBtn) {
militaryBtn.style.display = isTrackerConfigsView() || isTrackerHealthView() ? "none" : "";
}
if (isTrackerHealthView() && typeof updateEnginePerformanceScore === "function") {
updateEnginePerformanceScore();
}
if (copyBtn) {
copyBtn.style.display = isTrackerReportView() || isTrackerConfigsView() ? "" : "none";
copyBtn.textContent = "📋";
copyBtn.title = isTrackerReportView() ? "Copy tracker report" : "Copy entire Learning page, including collapsed sections";
copyBtn.onclick = null;
}
if (configBtn) {
configBtn.style.display = isTrackerReportView() || isTrackerConfigsView() ? "" : "none";
}
}
function copyTextToClipboard(text, done) {
const payload = String(text == null ? "" : text);
const finish = function(ok) {
try {
if (typeof done === "function") done(!!ok);
} catch (_eDone) {}
};
const legacyCopy = function() {
try {
const ta = document.createElement("textarea");
ta.value = payload;
ta.setAttribute("readonly", "");
ta.style.cssText = "position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;";
document.body.appendChild(ta);
try { ta.focus(); ta.select(); try { ta.setSelectionRange(0, payload.length); } catch (_eSel) {} return !!document.execCommand("copy"); } finally { ta.remove(); }
} catch (_eLegacy) {
return false;
}
};
try {
if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
navigator.clipboard.writeText(payload).then(function() {
finish(true);
}, function() {
finish(legacyCopy());
});
return;
}
} catch (_eClip) {}
finish(legacyCopy());
}
function _flashTrackerCopyBtn(ok) {
const btn = document.getElementById("trackerCopyDataBtn");
if (!btn) return;
btn.textContent = ok ? "✅" : "❌";
setTimeout(function() {
btn.textContent = "📋";
}, 1500);
}
function _trackerPanelCopyText(fallbackTitle) {
const panel = document.getElementById("trackerAnalyticsPanel");
const titleEl = document.getElementById("trackerHeadTitle");
const body = panel ? String(panel.innerText || panel.textContent || "").trim() : "";
if (!body) return "";
const title = (titleEl && titleEl.textContent ? titleEl.textContent.trim() : "") || fallbackTitle;
const head = title + " - " + bbFmt12DateTime(new Date);
return head + "\n" + "=".repeat(Math.min(head.length, 48)) + "\n" + body;
}
