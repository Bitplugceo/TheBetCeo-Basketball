/* PART of index.html. Inside fetchESPNCore, piece 1 of 3. */
try {
const isNcaa = normalizeLeagueKey(league) === "ncaa";
const isNcaaW = normalizeLeagueKey(league) === "ncaaw";
const _nA = String(teamAName || "").trim();
const _nB = String(teamBName || "").trim();
if (!_nA || !_nB || _nA === "undefined" || _nB === "undefined") {
throw new Error("Enter both team names before fetching.");
}
const leagueSlug = getEspnLeagueSlug(league);
if (!leagueSlug) {
throw new Error(`"${league}" has no ESPN auto-fetch source. Enter stats manually for this league.`);
}
const espnBase = `https://site.api.espn.com/apis/site/v2/sports/basketball/${leagueSlug}`;
let teamAId = null, teamBId = null;
teamAId = selectedTeamIds.A || lookupTeamId(teamAName, league);
if (!validateTeamId(teamAId, league)) teamAId = await searchTeamFromAPI(espnBase, teamAName, league);
if (!validateTeamId(teamAId, league)) teamAId = null;
teamBId = selectedTeamIds.B || lookupTeamId(teamBName, league);
if (!validateTeamId(teamBId, league)) teamBId = await searchTeamFromAPI(espnBase, teamBName, league);
if (!validateTeamId(teamBId, league)) teamBId = null;
if (!teamAId) throw new Error(`Can't find "${teamAName}". Try a fuller team name.`);
if (!teamBId) throw new Error(`Can't find "${teamBName}". Try a fuller team name.`);
if (String(teamAId) === String(teamBId)) throw new Error("Team A and Team B cannot be the same team.");
if (!_espnFetchStillValid()) return;
selectedTeamIds.A = String(teamAId);
selectedTeamIds.B = String(teamBId);
window.__bbQxEspnIds = {
A: String(teamAId),
B: String(teamBId)
};
setStatusHTML('<span class="spinner"></span>Loading game stats...', "loading");
const _autoMetaLocal = isNcaa || isNcaaW || getSelectedFixtureOption() ? null : await resolveAutoFetchEventMeta(espnBase, teamAId, teamBId, league);
if (!_espnFetchStillValid(teamAId, teamBId)) return;
window.__autoFetchEventMeta = _autoMetaLocal;
const selectedFixture = getSelectedFixtureOption();
try {
window.__bbResolvedSeasonType = null;
let _bbST = bbCoerceSeasonType(selectedFixture?.dataset?.seasonType);
if (_bbST == null) _bbST = bbCoerceSeasonType(window.__autoFetchEventMeta?.seasonType);
if (_bbST == null) {
const _bbTypes = getLeagueFetchRulesForLeague(league)?.h2hScheduleTypes;
if (Array.isArray(_bbTypes) && _bbTypes.length === 1) _bbST = bbCoerceSeasonType(_bbTypes[0]);
}
if (_bbST == null) {
const _bbSb = await proxyFetch(bbEspnScoreboardUrl(espnBase, "", league)).catch(() => null);
_bbST = bbCoerceSeasonType(_bbSb?.leagues?.[0]?.season?.type?.type);
}
window.__bbResolvedSeasonType = _bbST;
} catch (_eBbST) {
window.__bbResolvedSeasonType = null;
}

try {
window.__bbPrimedSched = null;
window.__bbPrimedH2H = null;
await bbPrimeFromWorker(espnBase, league, teamAId, teamBId);
} catch (_ePrime) {}
let _espnH2hIncomplete = null;
const _nextP = bbEspnNextGames(espnBase, league, [ teamAId, teamBId ]);
const _h2hEarlyP = bbFetchH2HWithRetry(espnBase, teamAId, teamBId, league).catch(e => {
_espnH2hIncomplete = {
provider: "espn",
reason: String(e && e.message || e)
};
logDebug("H2H fetch failed", e);
return [];
});
const [aStats, bStats] = await Promise.all([ fetchScheduleCore(espnBase, teamAId, league, true), fetchScheduleCore(espnBase, teamBId, league, true) ]);
if (!_espnFetchStillValid(teamAId, teamBId)) return;
const [onCourtA, onCourtB] = [ aStats, bStats ].map(stats => {
const list = stats ? stats.onCourt : null;
if (stats) delete stats.onCourt;
return list;
});
window.__bbL5StoreState = window.__bbL5StoreState || {};
const _l5StoreA = aStats && aStats.strictL5 ? await bbPersistL5WindowESPN(league, teamAId, aStats) : {
attempted: false,
ok: false,
error: "no strict L5 window returned by provider fetch"
};
const _l5StoreB = bStats && bStats.strictL5 ? await bbPersistL5WindowESPN(league, teamBId, bStats) : {
attempted: false,
ok: false,
error: "no strict L5 window returned by provider fetch"
};
window.__bbL5StoreState.A = Object.assign({
teamId: String(teamAId),
leagueKey: String(league || "")
}, _l5StoreA);
try {
const _fxMeta20 = typeof getCurrentFixtureMeta === "function" ? getCurrentFixtureMeta() || {} : {};
const _verifiedSide20 = (stats, storeState, teamId) => {
const _dg = (window.__bbSummaryFetchDiag || {})[(typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league) : String(league || "").toLowerCase().trim()) + "|" + String(teamId)];
const sl = stats && stats.strictL5 || _dg && _dg.strictL5 || {};
