/* PART of index.html. */
/* LOCKED INPUT fetchSportradarCore: owner order, do not change. */
async function fetchSportradarCore(league, teamAName, teamBName) {
if (typeof window.__espnCoreFetchGen !== "number") window.__espnCoreFetchGen = 0;
const _fetchGen = ++window.__espnCoreFetchGen;
const _fetchLeague = String(league || "");
const _nameA = String(teamAName || "").trim();
const _nameB = String(teamBName || "").trim();
const _stillValid = function(idA, idB) {
if (window.__espnCoreFetchGen !== _fetchGen) return false;
if (window.__abortSignal && window.__abortSignal.aborted) return false;
const curLeague = document.getElementById("leagueSelect") && document.getElementById("leagueSelect").value || _fetchLeague;
if (String(curLeague) !== _fetchLeague) return false;
const curA = String(document.getElementById("teamAName") && document.getElementById("teamAName").value || "").trim();
const curB = String(document.getElementById("teamBName") && document.getElementById("teamBName").value || "").trim();
if (_nameA && curA !== _nameA) return false;
if (_nameB && curB !== _nameB) return false;
if (idA != null && selectedTeamIds && selectedTeamIds.A != null && String(selectedTeamIds.A) !== String(idA)) return false;
if (idB != null && selectedTeamIds && selectedTeamIds.B != null && String(selectedTeamIds.B) !== String(idB)) return false;
return true;
};
try {
if (!_nameA || !_nameB) throw new Error("Enter both team names before fetching.");
setStatusHTML('<span class="spinner"></span>Loading Sportradar stats feed...', "loading");
const allGames0 = await srLoadGamesForStats(league, _nameA, _nameB);
let teamAId = selectedTeamIds.A || srResolveTeam(_nameA, allGames0);
let teamBId = selectedTeamIds.B || srResolveTeam(_nameB, allGames0);
teamAId = teamAId ? String(teamAId) : null;
teamBId = teamBId ? String(teamBId) : null;
if (!teamAId) throw new Error("Can't find \"" + _nameA + "\" in this league's Sportradar teams/games.");
if (!teamBId) throw new Error("Can't find \"" + _nameB + "\" in this league's Sportradar teams/games.");
if (String(teamAId) === String(teamBId)) throw new Error("Team A and Team B cannot be the same team.");
if (!_stillValid()) return;
selectedTeamIds.A = String(teamAId);
selectedTeamIds.B = String(teamBId);
setStatusHTML('<span class="spinner"></span>Building recent games for Last-5 form from Sportradar results...', "loading");
const allGames = allGames0 || []; /* every game the source gave */
if (!_stillValid(teamAId, teamBId)) return;
const selectedFixture = getSelectedFixtureOption();
const _srStatUts = new Set(((SR_LEAGUES[normalizeLeagueKey(league)] || {}).ut || []).map(String));
const statGames = allGames.filter(g => g && g.utid != null && _srStatUts.has(String(g.utid)));
const aStats = buildKblTeamStats(teamAId, statGames);
const bStats = buildKblTeamStats(teamBId, statGames);
try {
const _l5A = await bbPersistProviderL5Window("sportradar", league, teamAId, aStats);
const _l5B = await bbPersistProviderL5Window("sportradar", league, teamBId, bStats);
bbWriteProviderL5VerifiedState("sportradar", league, _fetchGen, teamAId, teamBId, _l5A, _l5B, aStats && aStats.strictPool, bStats && bStats.strictPool);
} catch (_eL5p) {}
if (aStats?.scored?.length) updateLeagueVolCache(league, aStats.scored, aStats.eventIds || null, teamAId);
if (bStats?.scored?.length) updateLeagueVolCache(league, bStats.scored, bStats.eventIds || null, teamBId);
if (aStats?.ftScoredDates?.length) stashSeriesDates("A", "ft", aStats.ftScoredDates, "scored");
if (bStats?.ftScoredDates?.length) stashSeriesDates("B", "ft", bStats.ftScoredDates, "scored");
if (aStats?.h1ScoredDates?.length) stashSeriesDates("A", "h1", aStats.h1ScoredDates, "scored");
if (bStats?.h1ScoredDates?.length) stashSeriesDates("B", "h1", bStats.h1ScoredDates, "scored");
if (!aStats && !bStats) throw new Error("No recent Sportradar results found for these teams." + srNoResultsDiagnosis(allGames0, teamAId, teamBId, _nameA, _nameB));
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
engineDebug("fetchSportradarCore: stale/aborted before DOM write — skipping", {
gen: _fetchGen,
current: window.__espnCoreFetchGen
});
return;
}
function _fillSide(prefix, stats, name) {
if (!(stats?.scored?.length > 0)) {
const _tagNone = document.getElementById(prefix === "a" ? "aAutoTag" : "bAutoTag");
if (_tagNone) _tagNone.style.display = "none";
messages.push(safeText(name) + ": no data ❌");
return;
}
document.getElementById(prefix + "FTScored").value = stats.scored.slice(0, 20).join(",");
if (stats.allowed?.length > 0) document.getElementById(prefix + "FTAllowed").value = stats.allowed.slice(0, 20).join(",");
if (stats.h1Scored?.length > 0) document.getElementById(prefix + "1HScored").value = stats.h1Scored.slice(0, 20).join(",");
if (stats.h1Allowed?.length > 0) document.getElementById(prefix + "1HAllowed").value = stats.h1Allowed.slice(0, 20).join(",");
const tag = document.getElementById(prefix === "a" ? "aAutoTag" : "bAutoTag");
if (tag) tag.style.display = stats.scored.length >= 5 ? "inline" : "none";
messages.push(safeText(name) + ": " + stats.scored.length + " games ✅");
}
_fillSide("a", aStats, teamAName);
_fillSide("b", bStats, teamBName);
g_fetchMeta.A = {
ft: {
source: "sportradar"
},
h1: {
source: "sportradar"
}
};
g_fetchMeta.B = {
ft: {
source: "sportradar"
},
h1: {
