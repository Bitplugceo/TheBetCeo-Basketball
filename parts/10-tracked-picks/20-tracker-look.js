/* PART of index.html. */
let g_bbTrackerSyncError = null;
function bbSetTrackerSyncError(msg) {
const _quiet = !msg && !g_bbTrackerSyncError; /* there was no warning and there is none: nothing to draw */
g_bbTrackerSyncError = msg ? {
msg: String(msg),
at: (new Date).toISOString()
} : null;
try {
if (msg && typeof AFDB !== "undefined" && AFDB && typeof AFDB.log === "function") AFDB.log("WARN", "TRACKER", "tracker cloud sync warning: " + String(msg), {
source: "bbSetTrackerSyncError"
});
} catch (_eSyncLog) {}
if (!msg) {
g_bbSyncRetryNeeded = false;
g_bbSyncRetryAttempt = 0;
if (g_bbSyncRetryTimer) {
clearTimeout(g_bbSyncRetryTimer);
g_bbSyncRetryTimer = null;
}
}
try {
if (!_quiet) bbRenderTrackerSummaryHeader();
} catch (_e) {}
}
var g_bbSyncRetryNeeded = false;
var g_bbSyncRetryAttempt = 0;
var g_bbSyncRetryTimer = null;
function bbScheduleSyncRetry() {
g_bbSyncRetryNeeded = true;
if (g_bbSyncRetryTimer) return;
const steps = [ 5e3, 15e3, 3e4, 6e4, 12e4, 3e5 ];
const wait = steps[Math.min(g_bbSyncRetryAttempt, steps.length - 1)];
g_bbSyncRetryAttempt++;
g_bbSyncRetryTimer = setTimeout(() => {
g_bbSyncRetryTimer = null;
if (!g_bbSyncRetryNeeded && !g_bbTrackerSyncError) return;
if (typeof document !== "undefined" && document.hidden) {
g_bbSyncRetryAttempt = Math.max(0, g_bbSyncRetryAttempt - 1);
bbScheduleSyncRetry();
return;
}
Promise.resolve(flushTrackerSave()).catch(() => {});
}, wait);
}
function bbSyncRetryIfNeeded() {
if (!g_bbSyncRetryNeeded && !g_bbTrackerSyncError) return;
if (g_bbSyncRetryTimer) {
clearTimeout(g_bbSyncRetryTimer);
g_bbSyncRetryTimer = null;
}
g_bbSyncRetryTimer = setTimeout(() => {
g_bbSyncRetryTimer = null;
Promise.resolve(flushTrackerSave()).catch(() => {});
}, 0);
}
/* Design: what the counters and the list of open picks are made of, as one short text. As long as it is the same, they are not worked out again. */
let g_bbLookMemo = null;
function bbTrackerLook() {
const st = AppState.tracker.state || {}, parts = [];
[ st.activePicks, st.archivedPicks ].forEach(list => { parts.push("#"); (Array.isArray(list) ? list : []).forEach(p => { if (p) parts.push(p.resultStatus + "|" + p.engineResultStatus + "|" + p.actualScore + "|" + p.updatedAt + "|" + p.settledAt + "|" + p.manualSettledAt + "|" + p.manualReopenedAt + "|" + p.movedAt + "|" + p.nowOff + "|" + (p.settlementConflict ? 1 : 0) + "|" + p.league + "|" + p.eventId + "|" + p.eventDate + "|" + p.createdAt + "|" + p.homeTeam + "|" + p.awayTeam + "|" + p.marketKey + "|" + p.side + "|" + p.line + "|" + p.openLine + "|" + p.pickId + "|" + p.signature + "|" + (p.priceReceipt && p.priceReceipt.status) + "|" + (p.priceReceipt && p.priceReceipt.book) + "|" + (p.closingReceipt && p.closingReceipt.status)); }); });
const deleted = Array.isArray(st.deletedSignatures) ? st.deletedSignatures : [];
const look = bbTrackerHash53(parts.join("\n")) + ":" + parts.length + ":" + deleted.length + ":" + (g_deletedSigLock ? g_deletedSigLock.size : 0) + ":" + (g_bbTk3ServerTomb ? g_bbTk3ServerTomb.size : 0);
if (!g_bbLookMemo || g_bbLookMemo.look !== look || g_bbLookMemo.day !== Math.floor(Date.now() / 3e5)) g_bbLookMemo = { look: look, day: Math.floor(Date.now() / 3e5) };
return g_bbLookMemo;
}
