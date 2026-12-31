/* PART of index.html. Inside bbRunEngineImpl, piece 1 of 15. */
const _unverifiedMarkets = [ "ft", "h1" ].filter(marketKey => bbP3HistoryProvenance(side, _root, marketKey) === "USER_ASSERTED_UNVERIFIED");
if (_unverifiedMarkets.length) {
const el = document.getElementById(side === "A" ? "aIntegrityTag" : "bIntegrityTag");
if (el) {
const _suffix = _unverifiedMarkets.length === 2 ? " (FT/1H)" : " (" + _unverifiedMarkets[0].toUpperCase() + ")";
el.style.display = "";
el.style.color = "#d98a00";
el.textContent = "· manual · unverified" + _suffix;
}
engineDebug("manual/mixed history is user-asserted: strict L5 and prediction-cutoff compliance are not claimed", {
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
