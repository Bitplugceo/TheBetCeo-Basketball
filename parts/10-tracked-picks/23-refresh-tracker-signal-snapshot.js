/* PART of index.html. */
if (currentView === "report") {
panel.innerHTML = `\n      <div class="tracker-analytics-shell">\n        <div class="tracker-analytics-topbar">\n          <div class="tracker-analytics-heading">\n            <div class="tracker-analytics-kicker">Engine report</div>\n            <div class="tracker-analytics-title">Tracked results and learning</div>\n            <div class="tracker-analytics-subtitle">Pick record, feedback, and post-checkpoint suggestions live here.</div>\n          </div>\n        </div>\n        ${reportBodyHtml}\n      </div>\n    `;
} else if (currentView === "debug") {
const engineLines = AppState.debug.engineLog.map(line => `<li class="${getDebugSeverityClass(line)}">${safeText(line)}</li>`).join("");
const trackerLines = AppState.debug.trackerLog.map(line => `<li class="${getDebugSeverityClass(line)}">${safeText(line)}</li>`).join("");
panel.innerHTML = `\n      <div class="tracker-analytics-shell">\n        <div class="tracker-analytics-topbar">\n          <div class="tracker-analytics-heading">\n            <div class="tracker-analytics-kicker">System Logs</div>\n            <div class="tracker-analytics-title">Diagnostic Stream</div>\n            <div class="tracker-analytics-subtitle">Live engine execution data and network sync events.</div>\n          </div>\n        </div>\n        <div class="tracker-analytics-card">\n          <div class="tracker-analytics-card-head"><div class="tracker-analytics-card-title">⚙️ Engine Activity</div></div>\n          <div class="tracker-analytics-card-body">\n            <ul class="tracker-debug-log">${engineLines || '<li class="note">No engine logs currently in memory.</li>'}</ul>\n          </div>\n        </div>\n        <div class="tracker-analytics-card">\n          <div class="tracker-analytics-card-head"><div class="tracker-analytics-card-title">📡 Network & Tracker</div></div>\n          <div class="tracker-analytics-card-body">\n            <ul class="tracker-debug-log">${trackerLines || '<li class="note">No tracker logs currently in memory.</li>'}</ul>\n          </div>\n        </div>\n      </div>\n    `;
} else {
panel.innerHTML = "";
}
g_lastRenderedTrackerVersion = bbReportViewKey(currentView);
g_lastRenderedTrackerView = currentView;
updateTrackerInsightsButton();
}
function getEmpiricalPriorWinRate(side, broadPicks) {
const relevant = broadPicks.filter(p => String(p.side || "").toLowerCase() === side && (p.resultStatus === "win" || p.resultStatus === "loss"));
if (relevant.length < 30) return 50;
const wins = relevant.filter(p => p.resultStatus === "win").length;
return Math.min(60, Math.max(40, wins / relevant.length * 100));
}
const TRACKER_SIGNAL_SNAPSHOT_KEY = "BB_TRACKER_SIGNAL_SNAPSHOT_V1";
const TRACKER_SIGNAL_MIN_ELIGIBLE = 40;
const TRACKER_SIGNAL_MIN_VALIDATION = 15;
const TRACKER_SIGNAL_VALIDATION_Z = 1.96;
function loadTrackerSignalSnapshot() {
try {
const parsed = safeLocalStorageJSON(TRACKER_SIGNAL_SNAPSHOT_KEY, null);
if (!parsed || typeof parsed !== "object") return null;
return parsed;
} catch (e) {
engineDebug("loadTrackerSignalSnapshot failed: " + (e?.message || String(e)), {
error: e && (e.message || String(e))
});
return null;
}
}
function saveTrackerSignalSnapshot(snapshot) {
try {
localStorage.setItem(TRACKER_SIGNAL_SNAPSHOT_KEY, JSON.stringify(snapshot));
} catch (e) {
engineDebug("saveTrackerSignalSnapshot failed to persist: " + (e?.message || String(e)), {
error: e
});
}
}
function computeTrackerSignalBuckets(eligiblePicks, priorGames = 12) {
const buckets = {};
const bySideGlobal = {
over: [],
under: []
};
eligiblePicks.forEach(p => {
const side = String(p.side || "").toLowerCase();
if (side === "over" || side === "under") bySideGlobal[side].push(p);
});
const globalPrior = {
over: getEmpiricalPriorWinRate("over", eligiblePicks) / 100,
under: getEmpiricalPriorWinRate("under", eligiblePicks) / 100
};
const byLeagueSide = {};
eligiblePicks.forEach(p => {
const side = String(p.side || "").toLowerCase();
if (side !== "over" && side !== "under") return;
const key = p.league + "|" + side;
if (!byLeagueSide[key]) byLeagueSide[key] = [];
byLeagueSide[key].push(p);
});
const byLeagueMarketSide = {};
eligiblePicks.forEach(p => {
const side = String(p.side || "").toLowerCase();
if (side !== "over" && side !== "under") return;
const key = p.league + "|" + p.marketKey + "|" + side;
if (!byLeagueMarketSide[key]) byLeagueMarketSide[key] = [];
byLeagueMarketSide[key].push(p);
});
Object.keys(byLeagueMarketSide).forEach(key => {
const [league, , side] = key.split("|");
const l3Picks = byLeagueMarketSide[key];
const l2Picks = byLeagueSide[league + "|" + side] || [];
const l2Wins = l2Picks.filter(p => p.resultStatus === "win").length;
const l2Total = l2Picks.length;
const l2Posterior = (l2Wins + priorGames * globalPrior[side]) / (l2Total + priorGames);
const l3Wins = l3Picks.filter(p => p.resultStatus === "win").length;
const l3Total = l3Picks.length;
const posterior = (l3Wins + priorGames * l2Posterior) / (l3Total + priorGames);
buckets[key] = {
posterior: Number(posterior.toFixed(4)),
sampleSize: l3Total
};
});
return buckets;
}
function getTrackerPosteriorWinProbFromSnapshot(league, marketKey, side) {
const snapshot = loadTrackerSignalSnapshot();
if (!snapshot || !snapshot.buckets) return null;
const key = String(league) + "|" + String(marketKey) + "|" + String(side || "").toLowerCase();
