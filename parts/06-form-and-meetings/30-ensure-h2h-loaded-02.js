/* PART of index.html. */
async function bbEnsureH2HLoaded() {
try {
const val = id => String((document.getElementById(id) || {}).value || "").trim();
if (val("aFTH2H") && val("bFTH2H")) return true;
const league = String((document.getElementById("leagueSelect") || {}).value || "");
const lk = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league) : league.toLowerCase();
if (lk === "ncaa" || lk === "ncaaw") return false;
if (typeof isIncrowdEuroAutoFetchLeague === "function" && isIncrowdEuroAutoFetchLeague(league)) return false;
if (typeof isKblAutoFetchLeague === "function" && isKblAutoFetchLeague(league)) return false;
if (typeof isSportradarAutoFetchLeague === "function" && isSportradarAutoFetchLeague(league)) return false;
const slug = typeof getEspnLeagueSlug === "function" ? getEspnLeagueSlug(league) : "";
const idA = selectedTeamIds && selectedTeamIds.A, idB = selectedTeamIds && selectedTeamIds.B;
if (!slug || !idA || !idB) return false;
const base = "https://site.api.espn.com/apis/site/v2/sports/basketball/" + slug;
const gen = window.__bbMatchGen || 0;
bbPurgeH2HCaches(base, idA);
const games = await bbFetchH2HWithRetry(base, idA, idB, league);
if ((window.__bbMatchGen || 0) !== gen) return false;
const res = bbApplyAutoH2HToBoxes(games, idA, {
isTeamA: id => normalizeId(id) === String(idA),
isStillValid: () => (window.__bbMatchGen || 0) === gen
});
if (!res || !res.ok) return false;
try {
if (AppState.context && AppState.context.data) {
AppState.context.data.h2hGames = (res.sameGames || []).slice(0, 20);
if (games.bbIncomplete) AppState.context.data.h2hIncomplete = {
failedSeasons: games.bbFailedSeasons || null,
at: (new Date).toISOString()
}; else delete AppState.context.data.h2hIncomplete;
}
} catch (_eC) {}
return true;
} catch (e) {
try {
logDebug("bbEnsureH2HLoaded failed", e);
} catch (_e) {}
return false;
}
}
