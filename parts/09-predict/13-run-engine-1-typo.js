/* PART of index.html. Inside bbRunEngineImpl, piece 1 of 15. */
async function bbRunEngineImpl(_bbRunId, _runSnapshot) {
let _currentRunMarket = "";
const _runMatchGeneration = _runSnapshot ? Number(_runSnapshot.matchGeneration) : Number(window.__bbMatchGen || 0);
const _bbRunAbandoned = () => _bbRunId !== window.__bbRunSeq || Number(window.__bbMatchGen || 0) !== _runMatchGeneration;
if (_bbRunAbandoned()) return;
window.__engineInvariantFailed = false;
window.__engineInvariantFailure = null;
try {
if (typeof AppState !== "undefined") {
AppState.predictionSnapshot = {
asOf: typeof resolvePredictionAsOf === "function" ? resolvePredictionAsOf(null, AppState.context && AppState.context.data) : null,
league: AppState.context && AppState.context.data && AppState.context.data.league || null,
eventId: AppState.context && AppState.context.data && AppState.context.data.fixtureMeta && AppState.context.data.fixtureMeta.eventId || null,
capturedAt: Date.now()
};
}
} catch (_snap) {}
try {
window.__BB_CONFIDENCE_SERVING = {};
} catch (_rsv) {}
if (typeof applyAvailabilityLayer === "function") applyAvailabilityLayer();
const runBtn = document.getElementById("runBtn");
const table = document.getElementById("results");
const leagueSelectEl = document.getElementById("leagueSelect");
const currentLeagueForRun = _runSnapshot ? _runSnapshot.league : leagueSelectEl ? leagueSelectEl.value : "";
const league = currentLeagueForRun;
if (AppState.context.data.league && AppState.context.data.league !== currentLeagueForRun) {
engineDebug("runEngine: blocked stale league context", {
old: AppState.context.data.league,
new: currentLeagueForRun
});
if (table) table.removeAttribute("aria-busy");
showRunError(table, "⚠ League changed — page was reset. Fetch or paste for the new league before Run.");
window.__engineRunInProgress = false;
return;
}
g_engineDebugLog.unshift(`[${bbFmt12Time(new Date, true)}] ══ NEW RUN ══`);
if (g_engineDebugLog.length > ENGINE_DEBUG_LIMIT) {
g_engineDebugLog = g_engineDebugLog.slice(0, ENGINE_DEBUG_LIMIT);
}
acknowledgeGlobalEngineAlert();
renderEngineDebugPanel();
if (runBtn) runBtn.disabled = true;
const _last5BeforeRun = typeof applyLast5SeriesAlert === "function" ? applyLast5SeriesAlert() : [];
function _countSeries(id) {
const parsedSeries = parseGames(id);
return Array.isArray(parsedSeries) ? parsedSeries.length : 0;
}
const _ftN = Math.min(_countSeries("aFTScored"), _countSeries("bFTScored"));
const typo = [ "aFTScored", "aFTAllowed", "bFTScored", "bFTAllowed", "a1HScored", "a1HAllowed", "b1HScored", "b1HAllowed" ].map(id => parseGames(id)).find(p => p && p.err);
if (typo) {
if (runBtn) runBtn.disabled = false;
if (table) {
table.style.display = "table";
table.removeAttribute("aria-busy");
table.innerHTML = bbNoDataResultsHtml("Please correct what was typed: " + typo.err, league);
}
return;
}
if (_ftN < Number(BB_PROTECTED_EDGE_POLICY.recentForm.minValid)) {
if (runBtn) runBtn.disabled = false;
if (table) {
table.style.display = "table";
table.removeAttribute("aria-busy");
table.innerHTML = bbNoDataResultsHtml("FT historical sample too short to run (n=" + _ftN + "). Need at least " + Number(BB_PROTECTED_EDGE_POLICY.recentForm.minValid) + " valid finished observations per team.", league);
}
return;
}
if (_last5BeforeRun.length) {
if (runBtn) runBtn.disabled = false;
if (table) {
table.style.display = "table";
table.removeAttribute("aria-busy");
table.innerHTML = bbNoDataResultsHtml("Last-10 input validation — " + _last5BeforeRun[0], league);
}
return;
}
[ "A", "B" ].forEach(side => {
try {
const _root = typeof AppState !== "undefined" && AppState.context && AppState.context.data || {};
const _unverifiedMarkets = [ "ft", "h1" ].filter(marketKey => bbP3HistoryProvenance(side, _root, marketKey) === "USER_ASSERTED_UNVERIFIED");
if (_unverifiedMarkets.length) {
const el = document.getElementById(side === "A" ? "aIntegrityTag" : "bIntegrityTag");
if (el) {
const _suffix = _unverifiedMarkets.length === 2 ? " (FT/1H)" : " (" + _unverifiedMarkets[0].toUpperCase() + ")";
el.style.display = "";
el.style.color = "#d98a00";
el.textContent = "· manual · unverified" + _suffix;
}
engineDebug("manual/mixed history is user-asserted: strict L10 and prediction-cutoff compliance are not claimed", {
side: side,
markets: _unverifiedMarkets
});
}
} catch (_provTagError) {}
});
engineDebug("run start", {
trackerKey: getTrackerUserKey(),
trackerState: getTrackerStateDebugScore(g_trackerState),
build: APP_BUILD_VERSION
});
bbRunArmWatchdog(_bbRunId, "Run clicked");
