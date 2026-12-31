/* PART of index.html. */
function bbApplyNcaaMen2HRestrictions(league) {
const key = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league) : String(league || "").trim().toLowerCase();
const periods = typeof getLeagueRegulationPeriods === "function" ? Number(getLeagueRegulationPeriods(league)) : 0;
const twoPeriod = periods === 2;
const fourPeriod = periods === 4;
const isWnbaFamily = typeof BB_WNBA_FAMILY !== "undefined" && BB_WNBA_FAMILY.has(key);
[ "h2MarketSection", "a2HSection", "b2HSection", "h2h2HSection" ].forEach(id => {
const el = document.getElementById(id);
if (el) el.style.display = twoPeriod || fourPeriod ? id === "h2MarketSection" ? "block" : "grid" : "none";
});
const h1TeamSection = document.getElementById("h1TeamMarketSection");
if (h1TeamSection) h1TeamSection.style.display = (twoPeriod || fourPeriod) && !isWnbaFamily && key !== "ncaa" ? "grid" : "none";
const coreMarketGrid = document.getElementById("marketCoreGrid");
if (coreMarketGrid) coreMarketGrid.style.gridTemplateAreas = '"ft hcp" "h1 h2"';
const qxSection = document.getElementById("qxMarketSection");
if (qxSection) qxSection.style.display = fourPeriod ? "grid" : "none";
const teamAQ1Section = document.getElementById("teamAQ1MarketSection");
if (teamAQ1Section) teamAQ1Section.style.display = "none";
[ "teamAQ1Market", "teamBQ1Market" ].forEach(id => { const el = document.getElementById(id); if (el) { el.disabled = true; el.value = ""; } });
const h2Inputs = [ "h2Market", "a2HScored", "a2HAllowed", "b2HScored", "b2HAllowed", "a2HH2H", "b2HH2H" ];
h2Inputs.forEach(id => {
const el = document.getElementById(id);
if (el) el.disabled = !(twoPeriod || fourPeriod);
});
[ "h1TeamAMarket", "h1TeamBMarket" ].forEach(id => {
const el = document.getElementById(id);
if (el) el.disabled = !((twoPeriod || fourPeriod) && !isWnbaFamily && key !== "ncaa");
});
[ "q1Market", "q2Market", "q3Market", "q4Market", "hqMarket", "lqMarket" ].forEach(id => {
const el = document.getElementById(id);
if (el) el.disabled = !fourPeriod;
});
}
function onLeagueChange() {
if (!window.__bbLabelInit) {
try {
window.__bbLabelInit = bbLabelCapture();
} catch (_e) {}
}
bbWipeMatchState("league change");
if (g_activeFetchController) {
g_activeFetchController.abort();
g_activeFetchController = null;
}
_fixtureLoadToken++;
closeDrop("dropA");
closeDrop("dropB");
unlockFetchBtn();
setStatusText("", "");
setFetchAuditIssues([]);
resetResultsTable();
const leagueVal = document.getElementById("leagueSelect")?.value || "";
bbApplyNcaaMen2HRestrictions(leagueVal);
try {
if (window.bbLeaguePicker && typeof window.bbLeaguePicker.refresh === "function") window.bbLeaguePicker.refresh();
} catch (_leagueLabelRefreshError) {}
const isWnba = BB_WNBA_FAMILY.has(normalizeLeagueKey(leagueVal));
document.querySelectorAll(".wrapper input").forEach(i => {
if (i.type !== "checkbox") i.value = ""; else i.checked = false;
i.style.borderColor = "";
});
document.querySelectorAll(".wrapper textarea").forEach(function(t) {
t.value = "";
});
const dash = document.getElementById("syndicateDashboard");
if (dash) dash.remove();
const league = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(leagueVal) : String(leagueVal).toLowerCase().trim();
const TRUE_BIG5 = new Set([ "nba", "wnba", "wnba_pre", "ncaa", "ncaaw", "nba_gl", "nba_summer" ]);
const _isBig5 = TRUE_BIG5.has(league);
setFieldValues(FIELD_GROUPS.periodInputs);
const teamMarketSection = document.getElementById("teamMarketSection");
if (teamMarketSection) {
teamMarketSection.style.gridTemplateColumns = "1fr 1fr";
}
const _isEspnAuto = typeof isAutoFetchLeague === "function" ? isAutoFetchLeague(league) : typeof isEspnAutoFetchLeague === "function" ? isEspnAutoFetchLeague(league) : _isBig5 || league === "euroleague" || league === "eurocup";
const _espnEl = document.getElementById("espnSection");
if (_espnEl) _espnEl.style.display = _isEspnAuto ? "block" : "none";
[ "a1HSection", "b1HSection", "h2h1HSection" ].forEach(id => {
const el = document.getElementById(id);
const _periods = getLeagueRegulationPeriods(leagueVal);
if (el) el.style.display = leagueVal && (_periods === 2 || _periods === 4) ? "block" : "none";
});
[ "aQxSection", "bQxSection", "h2hQxSection" ].forEach(id => {
const el = document.getElementById(id);
let _qOk = !!leagueVal;
try {
const _rp2 = getLeagueRegulationPeriods(leagueVal);
if (_rp2 !== 4) _qOk = false;
} catch (_qr) {}
if (el) el.style.display = _qOk ? "block" : "none";
});
const marketCoreGrid = document.getElementById("marketCoreGrid");
const ftMarketCell = document.getElementById("ftMarketCell");
const h1MarketEl = document.getElementById("h1MarketSection");
if (marketCoreGrid && ftMarketCell && h1MarketEl) {
marketCoreGrid.style.gridTemplateAreas = '"ft hcp" "h1 h2"';
ftMarketCell.style.gridArea = "ft";
const _hcpCell = document.getElementById("hcpMarketCell");
if (_hcpCell) _hcpCell.style.gridArea = "hcp";
h1MarketEl.style.gridArea = "h1";
