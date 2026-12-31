/* PART of index.html. Inside renderTrackerAnalytics, piece 1 of 3. */
function renderTrackerAnalytics() {
/* Design: the counters of a closed page are not drawn; they are drawn when it opens. */
const _page = document.getElementById("trackerModal");
if (!_page || !_page.classList || _page.classList.contains("open")) try {
bbRenderTrackerSummaryHeader();
} catch (_eHdr2) {}
const panel = document.getElementById("trackerAnalyticsPanel");
if (!panel) return;
const currentView = g_trackerModalView;
if (currentView === "picks") {
syncTrackerModalView();
panel.classList.add("tracker-hidden");
panel.style.display = "none";
panel.innerHTML = "";
g_lastRenderedTrackerView = currentView;
return;
}
if (currentView === "configs") {
renderConfigsPanel();
syncTrackerModalView();
panel.classList.remove("tracker-hidden");
panel.style.display = "block";
g_lastRenderedTrackerView = currentView;
return;
}
if (currentView === "health") {
renderHealthDashboardPanel();
syncTrackerModalView();
panel.classList.remove("tracker-hidden");
panel.style.display = "block";
g_lastRenderedTrackerView = currentView;
return;
}
if (g_lastRenderedTrackerVersion === bbReportViewKey(currentView) && g_lastRenderedTrackerView === currentView) {
syncTrackerModalView();
panel.classList.remove("tracker-hidden");
panel.style.display = "block";
return;
}
g_lastRenderedTrackerVersion = null;
const allReportPicks = getAllTrackedPicksForReport().map(p => ensureTrackedPickKeys(p));
const currentVersionSettledPicks = getLearningTrackedPicks().map(p => ensureTrackedPickKeys(p)).filter(p => [ "win", "loss", "push" ].includes(String(p.resultStatus || "").toLowerCase()));
const fallbackSettledPicks = allReportPicks.filter(p => [ "win", "loss", "push" ].includes(String(p.resultStatus || "").toLowerCase()));
const useFallbackReport = !currentVersionSettledPicks.length && fallbackSettledPicks.length > 0;
const derived = useFallbackReport ? buildTrackerDerivedStateFromPicks(allReportPicks) : rebuildTrackerDerivedState();
const learningPicks = useFallbackReport ? fallbackSettledPicks : currentVersionSettledPicks;
const versionStates = buildTrackerVersionStates();
const currentVersion = getCurrentModelVersion();
const priorVersions = Object.keys(versionStates).filter(v => v !== currentVersion);
const settled = learningPicks.filter((p) => ["win", "loss"].includes(String(p.resultStatus || "").toLowerCase())).length;
const trackerMin = Number(TRACKER_POLICY?.reviewCheckpointSettled || PHASE2_ACTIVATION_RULES?.trackerFeedback?.minSettled || 20);
const activeCount = bbOpenPickCount();
function marketLabel(key) {
const map = {
ft: "FT Total",
h1: "1H Total",
h2: "2H Total",
handicap: "FT Handicap",
team_a: "Team A Total",
team_b: "Team B Total",
winner: "Winner",
w_ou: "Winner & Total",
h1_team_a: "Team A 1H",
h1_team_b: "Team B 1H",
q1_team_a: "Team A Q1",
q1_team_b: "Team B Q1",
q1: "Q1 Total",
q2: "Q2 Total",
q3: "Q3 Total",
q4: "Q4 Total",
hq: "Highest Quarter",
lq: "Lowest Quarter"
};
return map[String(key || "").toLowerCase()] || (MoreMarkets.def(key) || {}).name || String(key || "Other");
}
function formatPct(value) {
return bbStrictFinite(value) ? `${Number(value).toFixed(1)}%` : "NaN";
}
function buildRecord(items = []) {
const {netWins: netWins, ...rec} = bbTrackerRecord(items);
void netWins;
return rec;
}
function buildGroupedRows(items = [], keyFn = () => "other", labelFn = key => key, minSettled = 1) {
const map = new Map;
items.forEach(item => {
const key = String(keyFn(item) || "other");
if (!map.has(key)) map.set(key, []);
map.get(key).push(item);
});
return [ ...map.entries() ].map(([key, bucketItems]) => {
const rec = buildRecord(bucketItems);
return {
key: key,
label: labelFn(key),
...rec
};
}).filter(row => row.settled >= minSettled);
}
