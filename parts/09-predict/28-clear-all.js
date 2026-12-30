/* PART of index.html. */
function clearAll() {
try {
bbWipeMatchState("clear button");
} catch (_e) {}
try {
bbVisibleWipe(false);
} catch (_e) {}
acknowledgeGlobalEngineAlert(true);
_fixtureLoadToken++;
unlockFetchBtn();
selectedTeamIds = {
A: null,
B: null
};
g_lastFetchedTeams = {
A: "",
B: ""
};
g_fetchMeta = defaultFetchMeta();
AppState.context.data = defaultMassacreFetchContext();
try {
if (typeof bbRefreshHomeVenueReadouts === "function") bbRefreshHomeVenueReadouts();
} catch (_eHvrRst) {}
const ls = document.getElementById("leagueSelect");
if (ls) ls.value = "";
document.querySelectorAll(".wrapper input").forEach(i => {
if (i.type !== "checkbox") i.value = ""; else i.checked = false;
i.style.borderColor = "";
});
setFieldValues(FIELD_GROUPS.markets);
setFieldValues(FIELD_GROUPS.teamAOverall);
setFieldValues(FIELD_GROUPS.teamBOverall);
setFieldValues(FIELD_GROUPS.h2h);
const espn = document.getElementById("espnSection");
if (espn) espn.style.display = "none";
[ "a1HSection", "b1HSection", "h2h1HSection", "aQxSection", "bQxSection", "h2hQxSection" ].forEach(id => {
const el = document.getElementById(id);
if (el) el.style.display = "none";
});
setDisplayValues(FIELD_GROUPS.autoTags, "none");
hideInjuryBox("A");
hideInjuryBox("B");
g_injA = defaultInjuryMeta();
g_injB = defaultInjuryMeta();
_schedCache.clear();
_summaryCache.clear();
try {
if (typeof _proxyFetchCache !== "undefined" && _proxyFetchCache && _proxyFetchCache.clear) _proxyFetchCache.clear();
} catch (_ePf) {
if (typeof reportSoftFailure === "function") reportSoftFailure("empty-catch", _ePf);
}
_fixtureCache.clear();
try {
window.__seriesDateCache = {};
} catch (_eSeries) {
if (typeof reportSoftFailure === "function") reportSoftFailure("empty-catch", _eSeries);
}
setStatusText("", "");
if (typeof applyLast5SeriesAlert === "function") applyLast5SeriesAlert();
setFetchAuditIssues([]);
closeDrop("dropA");
closeDrop("dropB");
const t = document.getElementById("results");
if (t) {
t.innerHTML = "<tr><th>Pick</th><th>Projection</th><th>Edge</th><th>Model Grade</th><th>Prediction</th></tr>";
t.style.display = "none";
}
const dash = document.getElementById("syndicateDashboard");
if (dash) dash.remove();
g_engineDebugLog = [];
window.__lastRunParsed = null;
window.__lastRunFinalLines = null;
window.__lastRunFixtureMeta = null;
renderEngineDebugPanel();
const fixtureSelect = document.getElementById("fixtureSelect");
if (fixtureSelect) {
fixtureSelect.innerHTML = '<option value="">— Select match —</option>';
fixtureSelect.value = "";
}
document.querySelectorAll(".section").forEach(s => {
s.classList.add("collapsed");
s.classList.remove("locked");
});
lockFrom("espnSection");
updateSectionLocks();
accordionOpen("leagueSection");
validateFetchSection();
window.__fixtureTournamentId = null;
window.__h2hEntryCache = [];
window.__h2hGateRows = [];
}
