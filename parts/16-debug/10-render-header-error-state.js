/* PART of index.html. */
function syncTrackerModalView() {
const panel = document.querySelector(".tracker-panel");
if (!panel) return;
if (g_trackerModalView === "picks") {
panel.classList.remove("analytics-view");
} else {
panel.classList.add("analytics-view");
}
panel.classList.toggle("health-view", g_trackerModalView === "health");
try {
const _w = document.getElementById("trackedPicksWrap");
if (_w) _w.style.display = "block";
} catch (_e) {}
}
function setTrackerModalView(view) {
const next = [ "picks", "report", "debug", "configs", "health", "" ].includes(String(view || "")) ? String(view) : "picks";
AppState.ui.modalView = next;
updateTrackerInsightsButton();
syncTrackerModalView();
renderTrackerAnalytics();
}
function toggleTrackerDebugView() {
if (isTrackerDebugView()) setTrackerModalView("report"); else setTrackerModalView("debug");
}
function toggleTrackerConfigsView() {
if (isTrackerConfigsView()) setTrackerModalView("picks"); else setTrackerModalView("configs");
}
function toggleTrackerHealthView() {
if (isTrackerHealthView()) setTrackerModalView("picks"); else setTrackerModalView("health");
}
function renderHeaderErrorState() {
const btn = document.getElementById("headerErrorBtn");
const ui = typeof AppState !== "undefined" && AppState.ui ? AppState.ui : {};
const audit = Array.isArray(ui.auditIssues) ? ui.auditIssues : [];
const input = Array.isArray(ui.inputErrors) ? ui.inputErrors : [];
const _scanLeague = String(document.getElementById("leagueSelect")?.value || "").toLowerCase();
const _hasReviewableEuroScan = !!(window.__bbEuroFixtureScan && (_scanLeague === "euroleague" || _scanLeague === "eurocup") && String(window.__bbEuroFixtureScan.league || "").toLowerCase() === _scanLeague);
const on = !(window.__bbFetchBusy > 0) && !!(ui.alertNeedsReview || audit.length || input.length || _hasReviewableEuroScan);
if (btn) {
if (on) {
btn.classList.add("active");
btn.style.display = "";
btn.style.opacity = "1";
btn.style.pointerEvents = "auto";
const issueCount = audit.length + input.length;
btn.title = String(ui.alertLastLine || audit[0] || input[0] || "Fetch / input issues — review");
btn.setAttribute("aria-label", "Review engine warnings, fetch issues and fixture scan" + (issueCount ? " (" + issueCount + ")" : ""));
} else {
btn.classList.remove("active");
btn.style.display = "none";
btn.style.opacity = "0";
btn.style.pointerEvents = "none";
btn.title = "";
}
}
}
function setFetchInputErrors(errors = []) {
AppState.ui.inputErrors = [ ...new Set([].concat(Array.isArray(errors) || typeof errors === "string" ? errors : []).filter(Boolean)) ];
renderHeaderErrorState();
}
function setFetchAuditIssues(issues = []) {
AppState.ui.auditIssues = [ ...new Set([].concat(Array.isArray(issues) || typeof issues === "string" ? issues : []).filter(Boolean)) ];
renderHeaderErrorState();
}
function extractSourceEventTimestamp(eventLike) {
const e = eventLike || {};
const candidates = [ [ "startTimestamp", e.startTimestamp ], [ "timestamp", e.timestamp ], [ "startTime", e.startTime ], [ "eventDate", e.eventDate ], [ "date", e.date ], [ "gameDate", e.gameDate ], [ "playedAt", e.playedAt ] ];
for (const [field, raw] of candidates) {
if (raw === null || raw === undefined || raw === "") continue;
try {
if (typeof raw !== "number" && typeof raw !== "string") continue;
const day = /^(\d{4})(\d\d)(\d\d)$/.exec(String(raw).trim());
if (day) {
const d = new Date(Date.UTC(+day[1], day[2] - 1, +day[3]));
if (d.getUTCMonth() === day[2] - 1 && d.getUTCDate() === +day[3]) return { value: d.toISOString(), sourceField: field };
continue;
}
const n = Number(raw);
if (Number.isFinite(n) && !(n >= 1e9 && n < 1e11 || n >= 1e12 && n < 4102444800000)) continue;
if (Number.isFinite(n) && n > 0) {
const ms = n < 1e11 ? n * 1e3 : n;
const d = new Date(ms);
if (Number.isFinite(d.getTime())) return {
value: d.toISOString(),
sourceField: field
};
}
} catch (_n) {}
const d = new Date(String(raw));
if (Number.isFinite(d.getTime())) return {
value: d.toISOString(),
sourceField: field
};
}
return {
value: null,
sourceField: null
};
}
