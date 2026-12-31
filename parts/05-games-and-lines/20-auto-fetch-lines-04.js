/* PART of index.html. */
function pickFixture(homeName, homeId, awayName, awayId, eventDate) {
/* Design: a bookmaker's team number is not a number of the results source: only a Sportradar number is kept, else the team is found by its name. */
const fxOpt = getSelectedFixtureOption();
if (fxOpt && fxOpt.dataset.source === "books") {
const own = v => bbResolveHistoryProvider(document.getElementById("leagueSelect").value).provider === "sportradar" ? (/^sr:competitor:(\d+)$/.exec(String(v || "")) || [])[1] || "" : "";
homeId = fxOpt.dataset.homeId = own(homeId);
awayId = fxOpt.dataset.awayId = own(awayId);
}
bbWipeMatchState("match change");
closeDrop("dropA");
closeDrop("dropB");
resetResultsTable();
const _prevDash = document.getElementById("syndicateDashboard");
if (_prevDash) _prevDash.remove();
acknowledgeGlobalEngineAlert();
setFetchAuditIssues([]);
AppState.context.data = defaultMassacreFetchContext();
AppState.injuries.A = defaultInjuryMeta();
AppState.injuries.B = defaultInjuryMeta();
g_fetchMeta = defaultFetchMeta();
clearSideFields("A");
clearSideFields("B");
clearH2HFields();
const _pFlds = [ "ftMarket", "h1Market", "h2Market", "teamAQ1Market", "teamBQ1Market", "teamAMarket", "teamBMarket", "h1TeamAMarket", "h1TeamBMarket", "hqMarket", "lqMarket", "q1Market", "q2Market", "q3Market", "q4Market" ];
_pFlds.forEach(id => {
const el = document.getElementById(id);
if (el) el.value = "";
});
document.getElementById("teamAName").value = homeName;
document.getElementById("teamBName").value = awayName;
/* Design: the market lines are asked for beside the statistics and are often there first. The boxes were emptied just now for this match, so a fetch of statistics that starts
   later for the same match (the saved ones did not come) does not empty them once more. */
window.__bbMarketLineKey = [ document.getElementById("leagueSelect").value, String(homeName || "").trim(), String(awayName || "").trim(), fxOpt ? String(fxOpt.value || "") : "" ].join("|");
window.bbRelabelH2H();
selectedTeamIds.A = String(homeId || "");
selectedTeamIds.B = String(awayId || "");
validateFetchSection();
accordionOpen("espnSection");
bbVisibleWipe(true);
bbAfterBlank(() => {
setStatusHTML('<span class="spinner"></span>Match selected. Fetching stats...', "loading");
const _fastP = window.bbFastRepredict && typeof window.bbFastRepredict.tryApplyForSelectedFixture === "function" ? window.bbFastRepredict.tryApplyForSelectedFixture() : null;
if (_fastP && window.__bbShadowRun !== true) setStatusHTML('<span class="spinner"></span>Opening the prediction…', "loading");
const _inputsP = _fastP || withErrorBoundary(fetchESPN, "fetchESPN_pickFixture")();
const _linesP = _fastP && _fastP.lines || bbAutoFetchLines(), _gen = Number(window.__bbMatchGen || 0);
window.__bbFixtureFetchP = Promise.all([ _inputsP, _linesP ]).then(r => r[0]);
window.__bbFixtureFetchP.then(() => bbShowPredicted(_gen)).catch(() => {});
});
}
function bbSettleFetchAlerts() {
try {
var deferred = window.__bbDeferredAlerts || [];
window.__bbDeferredAlerts = [];
var ok = [ "aFTScored", "aFTAllowed", "bFTScored", "bFTAllowed" ].every(function(id) {
var e = document.getElementById(id);
return !!(e && String(e.value || "").trim());
});
/* Design: a good load takes back only the alarms about loading. One about the storage or a crash stays until it is tapped away. */
var OTHER = /storage failure|storage blocked|local storage failed|model safety stop|\[archive\]|crashed:/i, own = deferred.filter(function(l) { return OTHER.test(l); });
if (own.length) triggerGlobalEngineAlert(own[own.length - 1], true); else if (!ok && deferred.length) triggerGlobalEngineAlert(deferred[deferred.length - 1], true); else if (ok && !OTHER.test(String(AppState.ui.alertLastLine || ""))) AppState.ui.alertNeedsReview = false;
applyGlobalEngineAlertState();
} catch (_e) {}
}
