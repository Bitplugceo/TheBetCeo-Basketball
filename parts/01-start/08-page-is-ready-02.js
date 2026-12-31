/* PART of index.html. */
const leagueSelect = document.getElementById("leagueSelect");
if (leagueSelect) leagueSelect.addEventListener("change", onLeagueChange);
const fixturesTodayBtn = document.getElementById("fixturesTodayBtn");
if (fixturesTodayBtn) fixturesTodayBtn.addEventListener("click", withErrorBoundary(() => loadFixtures(0), "loadFixtures_today"));
const fixturesTomorrowBtn = document.getElementById("fixturesTomorrowBtn");
if (fixturesTomorrowBtn) fixturesTomorrowBtn.addEventListener("click", withErrorBoundary(() => loadFixtures(1), "loadFixtures_tomorrow"));
const fixtureSelect = document.getElementById("fixtureSelect");
if (fixtureSelect) fixtureSelect.addEventListener("change", onFixtureSelect);
if (fixtureSelect && typeof bbSportyPrefetchSlate === "function") {
[ "focus", "pointerdown", "touchstart", "mousedown" ].forEach(function(t) {
fixtureSelect.addEventListener(t, function() {
if (!window.__bbSlatePrefetchBusy) bbSportyPrefetchSlate("open-list");
}, {
passive: true
});
});
try {
var _bbPfTimer = null;
new MutationObserver(function() {
clearTimeout(_bbPfTimer);
_bbPfTimer = setTimeout(function() {
if (!window.__bbSlatePrefetchBusy) bbSportyPrefetchSlate("list-loaded");
}, 600);
}).observe(fixtureSelect, {
childList: true
});
} catch (_mo) {}
}
if (typeof bindLast5SeriesGuards === "function") bindLast5SeriesGuards();
let teamSearchTimeoutA = null;
let teamSearchTimeoutB = null;
const teamAName = document.getElementById("teamAName");
if (teamAName) {
teamAName.addEventListener("input", () => {
window.__bbMatchGen = (window.__bbMatchGen || 0) + 1;
clearTimeout(teamSearchTimeoutA);
teamSearchTimeoutA = setTimeout(() => onTeamInput("A"), 250);
});
}
const teamBName = document.getElementById("teamBName");
if (teamBName) {
teamBName.addEventListener("input", () => {
window.__bbMatchGen = (window.__bbMatchGen || 0) + 1;
clearTimeout(teamSearchTimeoutB);
teamSearchTimeoutB = setTimeout(() => onTeamInput("B"), 250);
});
}
const fetchBtn = document.getElementById("fetchBtn");
if (fetchBtn) fetchBtn.addEventListener("click", withErrorBoundary(fetchESPN, "fetchESPN"));
const runBtn = document.getElementById("runBtn");
if (runBtn) runBtn.addEventListener("click", withErrorBoundary(bbRunFresh, "runEngine"));
const clearBtn = document.getElementById("clearBtn");
if (clearBtn) clearBtn.addEventListener("click", clearAll);
document.querySelectorAll(".section").forEach(s => {
s.classList.add("collapsed");
s.classList.remove("locked");
});
const ls0 = document.getElementById("leagueSelect");
if (ls0) ls0.value = "";
const espnEl = document.getElementById("espnSection");
if (espnEl) espnEl.style.display = "none";
[ "a1HSection", "b1HSection", "h2h1HSection", "h1MarketSection", "aQxSection", "bQxSection" ].forEach(id => {
const el = document.getElementById(id);
if (el) el.style.display = "none";
});
lockFrom("espnSection");
openSection("leagueSection");
setTimeout(async () => {
g_trackerSaveFailureCount = 0;
await refreshTrackerInBackground(true);
}, 50);
setInterval(() => {
try {
if (typeof archiveExpiredTrackedPicks === "function" && archiveExpiredTrackedPicks()) {
if (typeof renderTrackedPicks === "function") renderTrackedPicks();
}
} catch (_globalHkErr) {
engineDebug("global archive sweep failed", {
error: _globalHkErr?.message || String(_globalHkErr)
});
}
}, 3e5);
let _lastResumeAt = 0;
const RESUME_SYNC_MIN_MS = 3 * 60 * 1e3;
let _lastResumeSyncAt = Date.now();
function resumeLiveTrackerNow() {
const _nowR = Date.now();
if (_nowR - _lastResumeAt < 1500) return;
_lastResumeAt = _nowR;
if (_nowR - _lastResumeSyncAt >= RESUME_SYNC_MIN_MS) {
_lastResumeSyncAt = _nowR;
refreshTrackerInBackground(true);
}
scheduleLiveClockPoll(0);
