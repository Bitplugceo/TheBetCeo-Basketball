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
try {
if (typeof window.bbPwaDropPendingState === "function") window.bbPwaDropPendingState();
} catch (_pwaDropErr) {}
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
const h2El = document.getElementById("h2MarketSection"), teamAQ1El = document.getElementById("teamAQ1MarketSection");
if (h2El) h2El.style.gridArea = "h2";
if (teamAQ1El) teamAQ1El.style.gridArea = "teamAQ1";
}
const _periodFormatForMarkets = getLeagueRegulationPeriods(leagueVal);
const _hasVerifiedPeriodFormat = _periodFormatForMarkets === 2 || _periodFormatForMarkets === 4;
try {
const _fmtHost = document.getElementById("leagueSelect");
let _fmtNote = document.getElementById("leagueFormatNotice");
if (_fmtHost && !_fmtNote) {
_fmtNote = document.createElement("div");
_fmtNote.id = "leagueFormatNotice";
_fmtNote.style.cssText = "font-size:12px;margin-top:4px;color:#b11a20;display:none;";
_fmtHost.insertAdjacentElement("afterend", _fmtNote);
}
if (_fmtNote) {
const _fmtUnverified = !!leagueVal && !_hasVerifiedPeriodFormat;
_fmtNote.textContent = _fmtUnverified ? "Period format not verified for this league: 1H, 2H and quarter markets are NO PLAY." : "";
_fmtNote.style.display = _fmtUnverified ? "block" : "none";
}
} catch (_fmtErr) {}
if (h1MarketEl) h1MarketEl.style.display = leagueVal && _hasVerifiedPeriodFormat ? "block" : "none";
const h2MarketEl = document.getElementById("h2MarketSection");
if (h2MarketEl) h2MarketEl.style.display = leagueVal && _hasVerifiedPeriodFormat ? "block" : "none";
const teamAQ1MarketEl = document.getElementById("teamAQ1MarketSection");
if (teamAQ1MarketEl) teamAQ1MarketEl.style.display = "none";
const h1TeamEl = document.getElementById("h1TeamMarketSection");
if (h1TeamEl) h1TeamEl.style.display = leagueVal && _hasVerifiedPeriodFormat && !isWnba && league !== "ncaa" ? "grid" : "none";
{
const _qxEl = document.getElementById("qxMarketSection");
let _qxOk = !!leagueVal;
try {
const _rp = getLeagueRegulationPeriods(leagueVal);
if (_rp !== 4) _qxOk = false;
} catch (_qx) {}
if (_qxEl) _qxEl.style.display = _qxOk ? "grid" : "none";
}
const h1MarketElManual = document.getElementById("h1MarketSection");
if (h1MarketElManual) h1MarketElManual.style.display = leagueVal && _hasVerifiedPeriodFormat ? "block" : "none";
if (!_isEspnAuto) {
[ "aAutoTag", "bAutoTag", "h2hAutoTag" ].forEach(id => {
const el = document.getElementById(id);
if (el) el.style.display = "none";
});
}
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
if (typeof defaultInjuryMeta === "function") {
AppState.injuries.A = defaultInjuryMeta();
AppState.injuries.B = defaultInjuryMeta();
}
setDisplayValues(FIELD_GROUPS.autoTags, "none");
_schedCache.clear();
_summaryCache.clear();
try {
if (typeof _proxyFetchCache !== "undefined" && _proxyFetchCache && _proxyFetchCache.clear) _proxyFetchCache.clear();
} catch (_ePf) {
if (typeof reportSoftFailure === "function") reportSoftFailure("empty-catch", _ePf);
}
/* the injuries were cleared above */
hideInjuryBox("A");
hideInjuryBox("B");
const fsel = document.getElementById("fixtureSelect");
if (fsel) {
fsel.innerHTML = '<option value="">— Select match —</option>';
fsel.value = "";
}
if (!league) {
lockFrom("espnSection");
accordionOpen("leagueSection");
validateFetchSection();
return;
}
updateSectionLocks();
if (_isEspnAuto) {
accordionOpen("espnSection");
bbVisibleWipe(false);
try {
window.__bbLabelLeague = bbLabelCapture();
} catch (_e) {}
const _noAuto = !!window.__bbParlaySuppressAutoload;
bbAfterBlank(() => {
if (_noAuto || window.__bbParlaySuppressAutoload) return;
loadFixtures(window.__bbFixtureDay === 1 ? 1 : 0);
}, () => (document.getElementById("leagueSelect")?.value || "") === leagueVal);
} else {
try {
window.__bbLabelLeague = bbLabelCapture();
} catch (_e) {}
}
bbApplyNcaaMen2HRestrictions(leagueVal);
validateFetchSection();
try {
setTimeout(bbWarmStatsFeeds, 0);
} catch (_e) {}
}
