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
function statusFromTeamRow(row) {
if (!row || Number(row.wins || 0) + Number(row.losses || 0) < 2) return "Building"; /* a push decides nothing */
if (Number((row.winPct != null ? row.winPct : row.winRate) || 0) >= 70) return "Strong";
if (Number((row.winPct != null ? row.winPct : row.winRate) || 0) <= 50) return "Watch";
return "Steady";
}
function getReviewStatusClass(status) {
const key = String(status || "").toLowerCase();
if (key.includes("confirmed")) return "confirmed";
if (key.includes("candidate")) return "candidate";
return "watching";
}
function makeReviewItem(area, decision, status, review, action) {
return {
area: area,
decision: decision,
status: status,
review: review,
action: action
};
}
const won = row => Number.isFinite(row.winPct) ? row.winPct : -1;
const allMarkets = buildGroupedRows(learningPicks, pick => pick.marketKey || "other", key => marketLabel(key), 1).sort((a, b) => won(b) - won(a) || b.settled - a.settled);
const allLeagues = buildGroupedRows(learningPicks, pick => pick.league || "unknown", key => key === "unknown" ? "UNKNOWN" : String(bbTrackerLeagueLabel(key)).toUpperCase(), 1).filter(row => row.key !== "unknown").sort((a, b) => won(b) - won(a) || b.settled - a.settled);
const marketRows = allMarkets.filter(row => won(row) >= 0), leagueRows = allLeagues.filter(row => won(row) >= 0);
const confidenceRows = buildGroupedRows(learningPicks, pick => bbNormalizeGradeLabel(pick.confidenceGrade || pick.confidence || "NaN") || "NaN", key => (key === "—" || key === "NaN") ? "Unrated" : `Grade ${key}`, 1).sort((a, b) => getConfidenceRank(b.key) - getConfidenceRank(a.key) || b.settled - a.settled);
const edgeRows = buildGroupedRows(learningPicks, pick => pick.edgeBucket || "unknown", key => getTrackedPickEdgeBucketLabel(key), 1).sort((a, b) => getEdgeBucketSortRank(a.key) - getEdgeBucketSortRank(b.key) || b.settled - a.settled);
const trackerImpactRows = buildGroupedRows(learningPicks, pick => getTrackerImpactKeyFromPickLike(pick), key => getTrackerImpactLabel(key), 1).sort((a, b) => b.settled - a.settled || won(b) - won(a));
const lineMoveRows = buildGroupedRows(learningPicks.filter(pick => getTrackedPickLineMoveProxy(pick).state !== "unknown"), pick => getTrackedPickLineMoveProxy(pick).state, key => key === "favorable" ? "Favorable latest-line move" : key === "unfavorable" ? "Unfavorable latest-line move" : "Flat latest-line move", 1).sort((a, b) => {
const rank = {
favorable: 0,
flat: 1,
unfavorable: 2
};
return (rank[a.key] ?? 9) - (rank[b.key] ?? 9) || b.settled - a.settled;
});
const clvPicks = learningPicks.filter(p => p.closingLine !== null && p.closingLine !== undefined && bbStrictFinite(p.closingLine) && bbStrictFinite(p.clv));
const clvPositive = clvPicks.filter(p => Number(p.clv) > 0);
const clvNeutral = clvPicks.filter(p => Number(p.clv) === 0);
const clvNegative = clvPicks.filter(p => Number(p.clv) < 0);
const clvPositiveRecord = buildRecord(clvPositive);
const clvNeutralRecord = buildRecord(clvNeutral);
const clvNegativeRecord = buildRecord(clvNegative);

const hasCLVData = clvPicks.length > 0;
const bestPickShadow = buildBestPickOnlyShadowExperiment(learningPicks);
const teamRows = Object.entries(derived?.teams || {}).map(([key, bucket]) => ({
key: key,
...bucket
})).filter(row => Number(row.settled || 0) >= 1).sort((a, b) => {
const settledDiff = Number(b.settled || 0) - Number(a.settled || 0);
if (settledDiff !== 0) return settledDiff;
return (Number.isFinite(b.winRate) ? b.winRate : -1) - (Number.isFinite(a.winRate) ? a.winRate : -1);
});
const lockSettled = learningPicks.filter(p => window.bbOnePick ? window.bbOnePick.locked(p) : !!p.isLock);
const lockRecord = buildRecord(lockSettled);
const allTimePool = getCanonicalTrackedPicksPool();
const allTimeRecord = buildRecord(allTimePool);
const allTimePushes = allTimeRecord.pushes;
const bestMarket = marketRows.find(row => row.settled >= 4) || null;
const weakMarket = [ ...marketRows ].reverse().find(row => row.settled >= 4) || null;
const bestLeague = leagueRows.find(row => row.settled >= 4) || null;
const checkpointStatus = settled >= trackerMin ? "Review ready" : "Building";
const checkpointLeft = Math.max(0, trackerMin - settled);
const reviewVersionSub = useFallbackReport ? "Fallback: all tracked picks" : priorVersions.length ? `${priorVersions.length + 1} tracked versions` : "Current version only";
const _oosSelectedLeague = String(document.getElementById("leagueSelect")?.value || "").toLowerCase();
let _oosStored = null;
try {
const _oosStore = JSON.parse(localStorage.getItem("BB_OOS_VALIDATION_RESULTS") || "{}");
_oosStored = _oosStore[_oosSelectedLeague] || null;
} catch (e) {
engineDebug("BB_OOS_VALIDATION_RESULTS load failed", {
error: e?.message || String(e),
league: _oosSelectedLeague
});
}
const reviewRows = [];
if (settled >= trackerMin) {
if (bestMarket && bestMarket.settled >= 4 && bestMarket.winPct >= 70) {
reviewRows.push(makeReviewItem("Best market", "KEEP", bestMarket.wins + bestMarket.losses >= 30 ? "Confirmed strength" : "Candidate strength", `${bestMarket.label} is leading at ${formatPct(bestMarket.winPct)} with ${bestMarket.wins} wins and ${bestMarket.losses} losses.`, bestMarket.wins + bestMarket.losses >= 30 ? "Keep this market logic as it is. Do not weaken it from one bad day." : "Candidate only: the sample is small, so keep collecting before treating this as confirmed."));
}
if (weakMarket && weakMarket.settled >= 4 && weakMarket.winPct <= 45) {
reviewRows.push(makeReviewItem("Weak market", "REVIEW", weakMarket.settled >= 6 ? "Candidate review" : "Watching", `${weakMarket.label} is the weakest market so far at ${formatPct(weakMarket.winPct)} with ${weakMarket.losses} losses.`, "Do not edit yet from this checkpoint alone. Keep it on review and only change if it repeats."));
}
if (lockRecord.settled >= 5) {
let decision = "NO CHANGE";
let status = "Watching";
let action = "Lock performance is acceptable. Keep monitoring instead of forcing a lock edit now.";
if (lockRecord.winPct <= 50) {
decision = "REVIEW";
status = "Candidate review";
action = "Lock performance is weak. Watch the next checkpoint before touching lock logic.";
} else if (lockRecord.winPct >= 65) {
decision = "KEEP";
status = lockRecord.wins + lockRecord.losses >= 30 ? "Confirmed strength" : "Candidate strength";
action = lockRecord.wins + lockRecord.losses >= 30 ? "Lock performance is healthy. Keep the current lock behavior unless a later checkpoint says otherwise." : "Candidate only: the lock sample is small, so keep collecting before treating this as confirmed.";
}
reviewRows.push(makeReviewItem("Lock icon", decision, status, `Locks are ${lockRecord.wins} wins, ${lockRecord.losses} losses, ${lockRecord.pushes} pushes for ${formatPct(lockRecord.winPct)} win rate.`, action));
}
const eligibleTeams = [ ...teamRows ].filter(row => Number(row.settled || 0) >= 2);
const weakTeam = [ ...eligibleTeams ].sort((a, b) => (Number.isFinite(a.winRate) ? a.winRate : 999) - (Number.isFinite(b.winRate) ? b.winRate : 999))[0];
const strongTeam = [ ...eligibleTeams ].sort((a, b) => (Number.isFinite(b.winRate) ? b.winRate : -1) - (Number.isFinite(a.winRate) ? a.winRate : -1))[0];
if (strongTeam && Number(strongTeam.settled || 0) >= 10 && (Number.isFinite(strongTeam.winRate) ? strongTeam.winRate : 0) >= 70) {
reviewRows.push(makeReviewItem("Strong team signal", "KEEP", "Watching", `${strongTeam.label || strongTeam.key} is trending strong at ${formatPct(strongTeam.winRate)} across ${Number(strongTeam.settled || 0)} settled picks.`, "Treat this as a positive team note. Keep collecting more team-by-team evidence."));
}
if (weakTeam && (Number.isFinite(weakTeam.winRate) ? weakTeam.winRate : 100) <= 45) {
reviewRows.push(makeReviewItem("Weak team signal", "WATCH", Number(weakTeam.settled || 0) >= 4 ? "Candidate review" : "Watching", `${weakTeam.label || weakTeam.key} is underperforming at ${formatPct(weakTeam.winRate)} across ${Number(weakTeam.settled || 0)} settled picks.`, "Keep this team on watch. Do not apply a global engine edit from one team alone."));
}
if (bestLeague && bestLeague.settled >= 4) {
reviewRows.push(makeReviewItem("Best league", "KEEP", "Watching", `${bestLeague.label} is the strongest tracked league so far at ${formatPct(bestLeague.winPct)}.`, "Use this as context only. Do not add an automatic league boost."));
}
} else {
reviewRows.push(makeReviewItem("Checkpoint", "COLLECT MORE", "Watching", `${settled}/${trackerMin} settled picks collected so far.`, `${checkpointLeft} more settled picks are needed before the tracker can give a full review.`));
}
const teamDisplayRows = teamRows.slice(0, 8);
const marketDisplayRows = allMarkets.slice(0, 5);
const leagueDisplayRows = allLeagues.slice(0, 5);
syncTrackerModalView();
panel.classList.toggle("tracker-hidden", currentView === "picks");
panel.style.display = currentView === "picks" ? "none" : "block";
