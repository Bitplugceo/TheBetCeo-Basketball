/* PART of index.html. */
const clearMap = map => {
try {
if (map && typeof map.clear === "function") map.clear();
} catch (_e) {}
};
try {
if (typeof _schedCache !== "undefined") clearMap(_schedCache);
if (typeof _summaryCache !== "undefined") clearMap(_summaryCache);
if (typeof _proxyFetchCache !== "undefined") clearMap(_proxyFetchCache);
if (typeof _bbRdInflight !== "undefined") clearMap(_bbRdInflight);
if (typeof __bbPackNet !== "undefined") clearMap(__bbPackNet);
if (typeof __bbPacks !== "undefined") clearMap(__bbPacks);
if (typeof __bbPackPair !== "undefined") clearMap(__bbPackPair);

if (typeof _euroleagueSeasonCache !== "undefined") clearMap(_euroleagueSeasonCache);
if (typeof _kblCache !== "undefined") clearMap(_kblCache);
if (typeof _srCache !== "undefined") clearMap(_srCache);
if (typeof __srRegPeriodsCache !== "undefined") clearMap(__srRegPeriodsCache);
if (typeof window.__bbEuroGameBoxscoreCache !== "undefined") clearMap(window.__bbEuroGameBoxscoreCache);
if (typeof window.__bbEuroPersistentBoxscoreCache !== "undefined") clearMap(window.__bbEuroPersistentBoxscoreCache);
try {
if (typeof BB_EURO_BOXSCORE_CACHE_KEY !== "undefined") localStorage.removeItem(BB_EURO_BOXSCORE_CACHE_KEY);
} catch (_e) {}
try {
if (typeof BB_SR_PERIODS_KEY !== "undefined") localStorage.removeItem(BB_SR_PERIODS_KEY);
} catch (_e) {}
window.__bbEuroGameBoxscoreCache = new Map;
window.__bbEuroPersistentBoxscoreCache = new Map;
window.__bbPrimedSched = null;
window.__bbPrimedH2H = null;
window.__bbAutoH2H = null;
if (typeof clearH2HFields === "function") clearH2HFields();
} catch (_cacheClear) {
try {
if (typeof engineDebug === "function") engineDebug("Fresh retry cache cleanup partially failed", String(_cacheClear && _cacheClear.message || _cacheClear));
} catch (_e) {}
}
try {
if (typeof AppState !== "undefined" && AppState.context && AppState.context.data) {
[ "A", "B" ].forEach(side => {
const n = AppState.context.data[side];
if (!n) return;
n.overall = null;
n.gameRows5 = [];
[ "venue", "homeHistory5", "awayHistory5", "venueHistory5", "venueRole", "venueReliable", "venueDataAvailable" ].forEach(k => {
delete n[k];
});
});
}
} catch (_ctxClear) {}
}
function surfaceIncompleteWarning(report, retried) {
const issues = (report.issues || []).slice();
const prefix = retried ? "⚠️ INPUT VALIDATION FAILED AFTER ONE CLEAN RETRY. " : "⚠️ INPUT VALIDATION FAILED. ";
try {
if (typeof setFetchAuditIssues === "function") setFetchAuditIssues(issues);
if (typeof setStatusHTML === "function") {
setStatusHTML('<div style="font-weight:800;color:#b42318">' + prefix + safeText(issues.join(" ")) + "</div>", "err");
} else if (typeof setStatusText === "function") setStatusText(prefix + issues.join(" "), "err");
const status = $("fetchStatus");
if (status) status.setAttribute("role", "alert");
} catch (_warn) {}
}
function surfaceMissingNotice(report, retried) {
try {
const labels = (report.missing || []).map(m => m && m.label).filter(Boolean);
const venueLabels = [];
[ "a", "b" ].forEach(pre => {
const sideName = pre === "a" ? "Team A" : "Team B";
[ "FT", "1H", "2H", "Q1", "Q2", "Q3", "Q4" ].forEach(mkt => {
[ "Scored", "Allowed" ].forEach(kind => {
[ "Home", "Away" ].forEach(venue => {
const el = document.getElementById(pre + mkt + kind + venue);
if (!el) return;
const n = String(el.value || "").split(/[,;\s]+/).filter(x => x.trim() !== "" && Number.isFinite(Number(x))).length;
if (n > 0 && n < 5) venueLabels.push(sideName + " " + venue + " " + mkt + " " + kind + " " + n + "/5");
});
});
});
});
if (!labels.length && !venueLabels.length) return;
/* the game is predicted already and stands in Auto Parlay: nothing has to be typed in, one short line is enough */
if (window.bbFastRepredict && window.bbFastRepredict.predicted(document.getElementById("fixtureSelect")?.value)) { if (typeof setStatusHTML === "function") setStatusHTML('<div style="font-size:11px;opacity:.7">Statistics could not be loaded just now</div>', ""); return; }
let msg = "⚠️ Provider data incomplete after auto-fetch" + (retried ? " and one clean retry" : "");
