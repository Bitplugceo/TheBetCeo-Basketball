/* PART of index.html. */
...stats,
ftScored5: stats.scored5 || stats.scored || [],
ftAllowed5: stats.allowed5 || stats.allowed || [],
ftScoredDates5: (stats.scoredDates || stats.ftScoredDates || []).slice(0, 20),
ftAllowedDates5: (stats.allowedDates || stats.ftAllowedDates || []).slice(0, 20),
eventIds5: stats.eventIds5 || stats.eventIds || [],
gameRows5: stats.overallGameRows5 || stats.overallGameRows || [],
h1Scored5: stats.h1Scored5 || stats.h1Scored || [],
h1Allowed5: stats.h1Allowed5 || stats.h1Allowed || [],
h1ScoredDates5: stats.h1ScoredDates5 || stats.h1ScoredDates || [],
h1AllowedDates5: stats.h1AllowedDates5 || stats.h1AllowedDates || [],
h2Scored5: stats.h2Scored5 || stats.h2Scored || [],
h2Allowed5: stats.h2Allowed5 || stats.h2Allowed || [],
h2ScoredDates5: stats.h2ScoredDates || [],
h2AllowedDates5: stats.h2AllowedDates || []
};
root[side].lastGameDate = stats.lastGameDate || "";
};
_bind("A", _a2);
_bind("B", _b2);
const _write = function(prefix, stats) {
if (!(stats && Array.isArray(stats.scored) && stats.scored.length > 0)) {
[ "FTScored", "FTAllowed", "1HScored", "1HAllowed" ].forEach(function(suffix) { const el = document.getElementById(prefix + suffix); if (el) el.value = ""; });
return;
}
const _set = function(suffix, arr) {
const el = document.getElementById(prefix + suffix);
if (el && Array.isArray(arr) && arr.length) el.value = arr.slice(0, 20).join(",");
};
_set("FTScored", stats.scored);
_set("FTAllowed", stats.allowed);
_set("1HScored", stats.h1Scored);
_set("1HAllowed", stats.h1Allowed);
};
_write("a", _a2);
_write("b", _b2);
/* Design: the rows hold up to twenty games here. They are cut to the five newest like after the first load, or the quarter boxes stay empty and every market ends as NO PLAY. */
if (typeof window.bb10NormalizeFetchedHistories === "function") window.bb10NormalizeFetchedHistories(league);
try {
bbQxSetDirect("A", teamAId, _a2);
bbQxSetDirect("B", teamBId, _b2);
} catch (_qd2) {}
try {
if (typeof bbQxFillQuarterInputs === "function") bbQxFillQuarterInputs();
} catch (_qf2) {}
try {
if (typeof bbPrefillSecondHalfInputs === "function") bbPrefillSecondHalfInputs(league, root);
} catch (_ph2) {}
try {
if (typeof applyLast5SeriesAlert === "function") applyLast5SeriesAlert();
} catch (_al2) {}
if (typeof engineDebug === "function") engineDebug("EuroLeague post-boxscore input refresh applied", {
league: league,
teamAId: teamAId,
teamBId: teamBId
});
} catch (_bgErr) {
try {
if (typeof engineDebug === "function") engineDebug("EuroLeague post-boxscore input refresh failed", String(_bgErr && _bgErr.message || _bgErr));
} catch (_e2) {}
}
}, 1500);
};
const _euroBoxscoreAudit = await bbEuroAttachHistoryBoxscores(allGames, [ teamAId, teamBId ], league, _asOfFixture, _fixtureGameId, _bgRefreshInputs);
if (typeof engineDebug === "function") engineDebug("EuroLeague historical boxscore advanced-stat coverage", _euroBoxscoreAudit);
if (!_stillValid(teamAId, teamBId)) return;
const aStats = buildEuroleagueTeamStats(teamAId, allGames, _asOfFixture, _fixtureGameId, _ledgerCompetitionId, league);
const bStats = buildEuroleagueTeamStats(teamBId, allGames, _asOfFixture, _fixtureGameId, _ledgerCompetitionId, league);
try {
const _l5A = await bbPersistProviderL5Window("incrowd", league, teamAId, aStats);
const _l5B = await bbPersistProviderL5Window("incrowd", league, teamBId, bStats);
bbWriteProviderL5VerifiedState("incrowd", league, _fetchGen, teamAId, teamBId, _l5A, _l5B, aStats && aStats.strictPool, bStats && bStats.strictPool);
} catch (_eL5p) {}
if (aStats?.scored?.length) updateLeagueVolCache(league, aStats.scored, aStats.eventIds || null, teamAId);
if (bStats?.scored?.length) updateLeagueVolCache(league, bStats.scored, bStats.eventIds || null, teamBId);
if (aStats?.ftScoredDates?.length) stashSeriesDates("A", "ft", aStats.ftScoredDates, "scored");
if (bStats?.ftScoredDates?.length) stashSeriesDates("B", "ft", bStats.ftScoredDates, "scored");
if (aStats?.h1ScoredDates?.length) stashSeriesDates("A", "h1", aStats.h1ScoredDates, "scored");
if (bStats?.h1ScoredDates?.length) stashSeriesDates("B", "h1", bStats.h1ScoredDates, "scored");
if (!aStats && !bStats) throw new Error("No recent " + _euroLabel + " games found for " + _nameA + " (" + teamAId + ": " + _playedCount(teamAId) + " played) or " + _nameB + " (" + teamBId + ": " + _playedCount(teamBId) + " played)." + (_failedSeasons.length ? " Season feeds failed: " + _failedSeasons.join(", ") + "." : ""));
/* an older question that ends late touches nothing */
if (!_stillValid(teamAId, teamBId)) return;
AppState.injuries.A = defaultInjuryMeta();
AppState.injuries.B = defaultInjuryMeta();
g_fetchMeta = defaultFetchMeta();
hideInjuryBox("A");
hideInjuryBox("B");
clearSideFields("A");
clearSideFields("B");
clearH2HFields();
const messages = [];
if (!_stillValid(teamAId, teamBId)) {
engineDebug("fetchEuroleagueCore: stale/aborted before DOM write — skipping", {
gen: _fetchGen,
current: window.__espnCoreFetchGen
});
return;
}
function _fillSide(prefix, stats, name) {
if (!(stats?.scored?.length > 0)) {
