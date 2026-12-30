/* PART of index.html. */
let g_lastRenderedTrackerView = null;
const BB_HEALTH_LOG_WINDOW = 100;
function getEngineHealthSnapshot() {
const league = document.getElementById("leagueSelect")?.value || "";
const modelHealth = league ? checkModelHealth(league) : null;
let calibration = null;
try {
calibration = JSON.parse(localStorage.getItem("BB_CALIBRATION_METRICS") || "null");
} catch (e) {
engineDebug("getEngineHealthSnapshot failed to read calibration metrics: " + (e?.message || String(e)), {
error: e
});
}
const recentDebugLines = (g_engineDebugLog || []).slice(0, BB_HEALTH_LOG_WINDOW);
const errorCount = recentDebugLines.filter(line => getDebugSeverity(line) === "error").length;
const warnCount = recentDebugLines.filter(line => getDebugSeverity(line) === "warn").length;
let storageBytes = 0;
try {
Object.keys(localStorage).forEach(k => {
storageBytes += k.length + (localStorage.getItem(k) || "").length;
});
} catch (e) {
engineDebug("getEngineHealthSnapshot failed to measure storage: " + (e?.message || String(e)), {
error: e
});
}
const active = bbOpenPickCount();
const archived = Array.isArray(g_trackerState?.archivedPicks) ? g_trackerState.archivedPicks.length : 0;
const settled = Number(g_trackerState?.stats?.settled || 0);
const wins = Number(g_trackerState?.stats?.wins || 0);
const losses = Number(g_trackerState?.stats?.losses || 0);
let lastRetrain = null;
try {
lastRetrain = JSON.parse(localStorage.getItem("BB_RETRAIN_CHECKPOINT") || "null");
} catch (e) {
engineDebug("getEngineHealthSnapshot failed to read retrain checkpoint: " + (e?.message || String(e)), {
error: e
});
}
const dated = o => !!o && typeof o === "object" && Number.isFinite(new Date(o.ts).getTime()) && o.ts != null;
if (!(dated(calibration) && bbStrictFinite(calibration.brierScore) && bbStrictFinite(calibration.ece) && Number.isInteger(calibration.n) && calibration.n >= 0)) calibration = null;
if (!(dated(lastRetrain) && Number.isInteger(lastRetrain.settledCount) && lastRetrain.settledCount >= 0)) lastRetrain = null;
return {
league: league,
modelHealth: modelHealth,
calibration: calibration,
errorCount: errorCount,
warnCount: warnCount,
saveFailureCount: AppState.ui.saveFailureCount || 0,
storageBytes: storageBytes * 2, /* two bytes for each sign; the limit is about 10 MB */
activeCount: active,
archivedCount: archived,
settled: settled,
wins: wins,
losses: losses,
lastRetrain: lastRetrain
};
}
function renderHealthDashboardPanel() {
const panel = document.getElementById("trackerAnalyticsPanel");
if (!panel) return;
syncTrackerModalView();
panel.classList.remove("tracker-hidden");
panel.style.display = "block";
const snap = getEngineHealthSnapshot();
const formatPctLocal = v => bbStrictFinite(v) ? `${(v * 100).toFixed(1)}%` : "NaN";
const kb = (snap.storageBytes / 1024).toFixed(1);
let overallStatus = "unknown";
let overallGood = false;
if (g_bbTrackerSyncError || snap.saveFailureCount > 0) {
overallStatus = "sync problem";
} else if (snap.modelHealth && (snap.modelHealth.status === "degrading" || !(snap.errorCount > 0))) {
overallStatus = snap.modelHealth.status;
overallGood = overallStatus !== "degrading";
} else if (snap.errorCount > 0) {
overallStatus = "errors detected";
overallGood = false;
} else {
overallStatus = "nominal";
overallGood = true;
}
const html = `\n    <div class="tracker-analytics-shell">\n      <div class="tracker-analytics-topbar">\n        <div class="tracker-analytics-heading">\n          <div class="tracker-analytics-kicker">Engine Health</div>\n          <div class="tracker-analytics-title">Check Engine Light</div>\n          <div class="tracker-analytics-subtitle">Live diagnostics for the current league and overall tracker state. This is a system-status view, not a prediction-quality guarantee — pair it with the Engine Report.</div>\n        </div>\n      </div>\n      <div class="tracker-summary-strip">\n        <div class="tracker-summary-cell ${overallGood ? "primary" : ""}">\n          <div class="tracker-summary-label">Overall Status</div>\n          <div class="tracker-summary-value">${safeText(String(overallStatus).toUpperCase())}</div>\n          <div class="tracker-summary-sub">${snap.league ? safeText(String(bbTrackerLeagueLabel(snap.league)).toUpperCase()) : "No league selected"}</div>\n        </div>\n        <div class="tracker-summary-cell">\n          <div class="tracker-summary-label">Recent Errors</div>\n          <div class="tracker-summary-value">${snap.errorCount}</div>\n          <div class="tracker-summary-sub">${snap.warnCount} warnings (last ${BB_HEALTH_LOG_WINDOW} log lines)</div>\n        </div>\n        <div class="tracker-summary-cell">\n          <div class="tracker-summary-label">Storage Used</div>\n          <div class="tracker-summary-value">${kb} KB</div>\n          <div class="tracker-summary-sub">localStorage footprint</div>\n        </div>\n        <div class="tracker-summary-cell">\n          <div class="tracker-summary-label">Save Failures</div>\n          <div class="tracker-summary-value">${snap.saveFailureCount}</div>\n          <div class="tracker-summary-sub">Consecutive tracker save errors</div>\n        </div>\n      </div>\n      <div class="tracker-analytics-section">\n        <div class="tracker-analytics-section-head">\n          <div class="tracker-analytics-section-title">Recent Win Rate Drift</div>\n          <div class="tracker-analytics-section-meta">${snap.league ? safeText(String(bbTrackerLeagueLabel(snap.league)).toUpperCase()) : "NaN"}</div>\n        </div>\n        <div class="tracker-analytics-section-body">\n          ${snap.modelHealth ? `\n            <div class="tracker-mini-stat-grid">\n              <div class="tracker-mini-stat">\n                <div class="name">Retained-History Win Rate</div>\n                <div class="value">${formatPctLocal(snap.modelHealth.allWinRate)}</div>\n                <div class="sub">${snap.modelHealth.n} retained, model-eligible settled events; archive-limited</div>\n              </div>\n              <div class="tracker-mini-stat">\n                <div class="name">Last 5 Win Rate</div>\n                <div class="value">${formatPctLocal(snap.modelHealth.recentWinRate)}</div>\n                <div class="sub">Drift: ${snap.modelHealth.drift >= 0 ? "+" : ""}${(snap.modelHealth.drift * 100).toFixed(1)} pts</div>\n              </div>\n            </div>\n          ` : `<div class="tracker-empty-note">Select a league with 20+ settled games to see drift status.</div>`}\n        </div>\n      </div>\n      <div class="tracker-analytics-section">\n        <div class="tracker-analytics-section-head">\n          <div class="tracker-analytics-section-title">Calibration Status</div>\n          <div class="tracker-analytics-section-meta">${snap.calibration ? safeText(new Date(snap.calibration.ts).toLocaleDateString()) : "Not yet available"}</div>\n        </div>\n        <div class="tracker-analytics-section-body">\n          ${snap.calibration ? `\n            <div class="tracker-mini-stat-grid">\n              <div class="tracker-mini-stat">\n                <div class="name">Brier Score</div>\n                <div class="value">${Number(snap.calibration.brierScore).toFixed(4)}</div>\n                <div class="sub">Lower is better (0 = perfect)</div>\n              </div>\n              <div class="tracker-mini-stat">\n                <div class="name">Calibration Error (ECE)</div>\n                <div class="value">${Number(snap.calibration.ece).toFixed(4)}</div>\n                <div class="sub">Based on ${snap.calibration.n} recent picks</div>\n              </div>\n            </div>\n          ` : `<div class="tracker-empty-note">Needs 20+ settled picks with recorded win probabilities before calibration metrics appear.</div>`}\n        </div>\n      </div>\n      <div class="tracker-analytics-section">\n        <div class="tracker-analytics-section-head">\n          <div class="tracker-analytics-section-title">Tracker Volume</div>\n          <div class="tracker-analytics-section-meta">All leagues combined</div>\n        </div>\n        <div class="tracker-analytics-section-body">\n          <div class="tracker-mini-stat-grid">\n            <div class="tracker-mini-stat">\n              <div class="name">Active Picks</div>\n              <div class="value">${snap.activeCount}</div>\n              <div class="sub">${snap.archivedCount} archived</div>\n            </div>\n            <div class="tracker-mini-stat">\n              <div class="name">Settled</div>\n              <div class="value">${snap.settled}</div>\n              <div class="sub">${snap.wins}W / ${snap.losses}L</div>\n            </div>\n          </div>\n        </div>\n      </div>\n      <div class="tracker-analytics-section">\n        <div class="tracker-analytics-section-head">\n          <div class="tracker-analytics-section-title">Last Retraining Pass</div>\n          <div class="tracker-analytics-section-meta">${snap.lastRetrain ? safeText(bbFmt12DateTime(snap.lastRetrain.ts)) : "Never run"}</div>\n        </div>\n        <div class="tracker-analytics-section-body">\n          ${snap.lastRetrain ? `<div class="tracker-empty-note">Ran after ${snap.lastRetrain.settledCount} total settled picks. Fires automatically after every 25 new settled picks, or 10 when results are weak.</div>` : `<div class="tracker-empty-note">Retraining pipeline has not run yet — needs 25+ settled picks.</div>`}\n        </div>\n      </div>\n    </div>\n  `;
panel.innerHTML = html;
updateTrackerInsightsButton();
}
