/* PART of index.html. */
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
