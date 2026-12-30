/* PART of index.html. */
/* LOCKED INPUT fetchESPN: owner order, do not change. */
async function fetchESPN() {
bbFetchNoteShow("Fetching stats… please wait");
window.__bbFetchBusy = (window.__bbFetchBusy || 0) + 1;
try {
renderHeaderErrorState();
document.body.classList.remove("engine-alert");
} catch (_h) {}
try {
return await fetchESPN_CORE.apply(this, arguments);
} finally {
window.__bbFetchBusy = Math.max(0, (window.__bbFetchBusy || 1) - 1);
bbFetchNoteHide();
if (!(window.__bbFetchBusy > 0)) bbSettleFetchAlerts();
bbRunReleaseQueued();
}
}
/* END LOCKED INPUT */
/* LOCKED INPUT fetchESPN_CORE: owner order, do not change. */
async function fetchESPN_CORE() {
const league = document.getElementById("leagueSelect").value;
const teamAName = document.getElementById("teamAName").value.trim();
const teamBName = document.getElementById("teamBName").value.trim();
AppState.context.data = defaultMassacreFetchContext();
AppState.context.data.league = league;
const marketFields = [ "ftMarket", "h1Market", "h2Market", "teamAQ1Market", "teamBQ1Market", "teamAMarket", "teamBMarket", "h1TeamAMarket", "h1TeamBMarket", "hqMarket", "lqMarket", "hcpMarket", "q1Market", "q2Market", "q3Market", "q4Market" ];
const _lineFixtureOpt = typeof getSelectedFixtureOption === "function" ? getSelectedFixtureOption() : null;
const _marketLineKey = [ league, teamAName, teamBName, _lineFixtureOpt ? String(_lineFixtureOpt.value || "") : "" ].join("|");
if (window.__bbMarketLineKey !== _marketLineKey) {
marketFields.forEach(id => {
const el = document.getElementById(id);
if (el) el.value = "";
});
window.__bbMarketLineKey = _marketLineKey;
}
if (!teamAName || !teamBName) {
setStatusText("❌ Enter both team names first.", "err");
return;
}
const _historyRoute = bbResolveHistoryProvider(league);
if (!_historyRoute || _historyRoute.provider === "none") {
setStatusText("⛔ Auto-fetch is not available for this league. " + (_historyRoute?.reason || "No authorized provider mapping."), "err");
unlockFetchBtn();
return;
}
const btn = document.getElementById("fetchBtn");
btn.disabled = true;
setFetchAuditIssues([]);
resetResultsTable();
window.__bbCrossLeague = null;
setStatusHTML('<span class="spinner"></span>Fetching stats...', "loading");
if (g_activeFetchController) {
g_activeFetchController.abort();
}
g_activeFetchController = new AbortController;
window.__abortSignal = g_activeFetchController.signal;
const _myMatchGen = window.__bbMatchGen || 0, _mySignal = window.__abortSignal;
const _staleMatch = () => (window.__bbMatchGen || 0) !== _myMatchGen || _mySignal && _mySignal.aborted;
if (_historyRoute.provider === "espn") {
await fetchESPNCore(league, teamAName, teamBName);
} else if (_historyRoute.provider === "incrowd") {
await fetchEuroleagueCore(league, teamAName, teamBName);
} else if (_historyRoute.provider === "kbl") {
await fetchKblCore(league, teamAName, teamBName);
} else if (_historyRoute.provider === "sportradar") {
await fetchSportradarCore(league, teamAName, teamBName);
} else {
throw new Error("No authorized history provider for " + String(league || "") + ".");
}
try {
if (typeof window.bb10NormalizeFetchedHistories === "function") window.bb10NormalizeFetchedHistories(league);
} catch (_sameEventNormalizationError) {
try {
if (typeof engineDebug === "function") engineDebug("Stage10 same-event history normalization failed", String(_sameEventNormalizationError && _sameEventNormalizationError.message || _sameEventNormalizationError));
} catch (_e) {}
}
if (_staleMatch()) return;
const _needDataIds = [ "aFTScored", "aFTAllowed", "bFTScored", "bFTAllowed" ];
const _hasCompleteFtHistory = _needDataIds.every(function(id) {
const el = document.getElementById(id);
return !!(el && String(el.value || "").trim());
});
if (!_hasCompleteFtHistory) setStatusText("No data", "err");
const _cooldownBtn = document.getElementById("fetchBtn");
if (_cooldownBtn) {
_cooldownBtn.disabled = true;
setTimeout(() => {
if (g_activeFetchController && g_activeFetchController.signal !== _mySignal) return; /* a newer fetch runs */
unlockFetchBtn();
}, 2e3);
} else {
unlockFetchBtn();
}
if (window.__abortSignal === _mySignal) window.__abortSignal = null;
}
/* END LOCKED INPUT */
