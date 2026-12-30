/* PART of index.html. */
function isTrackerPicksView() {
return AppState.ui.modalView === "picks";
}
function isTrackerReportView() {
return AppState.ui.modalView === "report";
}
function isTrackerDebugView() {
return AppState.ui.modalView === "debug";
}
function isTrackerConfigsView() {
return AppState.ui.modalView === "configs";
}
function isTrackerHealthView() {
return AppState.ui.modalView === "health";
}
function trackerDebug(message, extra = null) {
try {
const stamp = bbFmt12Time(new Date, true);
let detail = "";
if (extra !== null && extra !== undefined) {
if (typeof extra === "string") {
detail = extra;
} else if (typeof extra !== "object") {
detail = String(extra);
} else if (extra instanceof Error) {
detail = `${extra.message} | Stack: ${extra.stack}`;
} else {
const copy = Array.isArray(extra) ? [ ...extra ] : {
...extra
};
for (const k in copy) {
if (copy[k] instanceof Error) copy[k] = `${copy[k].message} | Stack: ${copy[k].stack}`;
}
try {
detail = JSON.stringify(copy);
} catch (err) {
detail = String(extra);
}
}
}
const line = detail ? `[${stamp}] ${message} | ${detail}` : `[${stamp}] ${message}`;
g_trackerDebugLog.unshift(line);
if (g_trackerDebugLog.length > TRACKER_DEBUG_LIMIT) g_trackerDebugLog = g_trackerDebugLog.slice(0, TRACKER_DEBUG_LIMIT);
if (!isIgnoredEngineWatchLine(line) && getDebugSeverity(line) === "error") {
triggerGlobalEngineAlert(line);
}
renderTrackerDebugPanel();
updateTrackerInsightsButton();
} catch (err) {
console.error("[BB Engine] trackerDebug failed", err);
}
}
function renderTrackerDebugPanel() {
if (!isTrackerPicksView()) {
renderTrackerAnalytics();
}
}
const ENGINE_DEBUG_LIMIT = 180;
let g_engineDebugLog = [];
let g_trackerSaveFailureCount = 0;
let g_fetchInputErrors = [];
let g_fetchAuditIssues = [];
