/* PART of index.html. */
/* LOCKED INPUT fetchIncrowdEuroCompetitionForEvent: owner order, do not change. */
async function fetchIncrowdEuroCompetitionForEvent(league, eventId) {
const g0 = await findIncrowdEuroGameByEventId(league, eventId, {
maxAgeMs: 1e4
});
if (!g0) return null;
let g = g0;
if (euroleagueGameIsLive(g) && !euroleagueGameIsPlayed(g)) {
g = await enrichIncrowdGameWithLiveHeader(g);
}
return incrowdGameToEspnCompetition(g);
}
/* END LOCKED INPUT */
/* LOCKED INPUT fetchEuroleagueSeasonGames: owner order, do not change. */
async function fetchEuroleagueSeasonGames(seasonCode, competition, opts) {
const code = String(seasonCode || "");
if (!code) return [];
const comp = String(competition || code && code.charAt(0) || "E").toUpperCase();
const maxAgeMs = opts && bbStrictFinite(opts.maxAgeMs) ? Number(opts.maxAgeMs) : 15 * 60 * 1e3;
const cacheKey = "el:games:" + comp + ":" + code;
const decorateIncrowdGames = items => (items || []).map(g => Object.assign({}, g, {
__bbSeasonCode: code,
__bbSourceProvider: "incrowd-euro:" + comp,
__bbFeedCompetitionCode: comp
}));
if (_euroleagueSeasonCache.has(cacheKey)) {
const hit = _euroleagueSeasonCache.get(cacheKey);
if (hit && hit.games && hit.games.length && Date.now() - (hit.ts || 0) < maxAgeMs) return decorateIncrowdGames(hit.games);
}
const url = euroleagueGamesUrl(code, comp);
const data = await proxyFetch(url, 45e3);
const games = Array.isArray(data?.data) ? data.data : Array.isArray(data?.games) ? data.games : Array.isArray(data) ? data : null;
if (!games) throw new Error(comp + " feed " + code + ": unexpected response shape");
if (games.length) _euroleagueSeasonCache.set(cacheKey, {
ts: Date.now(),
games: games
});
try {
bbQxIngestRows(games, "el_" + comp, "euroleague", {
ut: "el_" + comp,
se: code,
keyPrefix: "el_" + comp + "_" + code
});
} catch (_qx) {}
return decorateIncrowdGames(games);
}
/* END LOCKED INPUT */
/* LOCKED INPUT fetchEuroleagueClubs: owner order, do not change. */
async function fetchEuroleagueClubs(seasonCode, competition) {
const code = String(seasonCode || "");
const comp = String(competition || code && code.charAt(0) || "E").toUpperCase();
const cacheKey = "el:clubs:" + comp + ":" + code;
if (_euroleagueSeasonCache.has(cacheKey)) {
const hit = _euroleagueSeasonCache.get(cacheKey);
if (hit && Date.now() - (hit.ts || 0) < 60 * 60 * 1e3) return hit.clubs || [];
}
try {
const data = await proxyFetch(euroleagueClubsUrl(code, comp), 3e4);
const clubs = Array.isArray(data?.data) ? data.data : Array.isArray(data?.clubs) ? data.clubs : Array.isArray(data?.teams) ? data.teams : Array.isArray(data?.data?.clubs) ? data.data.clubs : [];
if (Array.isArray(clubs) && clubs.length) _euroleagueSeasonCache.set(cacheKey, {
ts: Date.now(),
clubs: clubs
});
return clubs;
} catch (e) {
const _msg = e?.message || String(e);
const _isSoftTimeout = e?.name === "TimeoutError" || e?.name === "AbortError" || /timeout/i.test(_msg) || /abort/i.test(_msg);
if (_isSoftTimeout) {
if (typeof engineDebug === "function") {
engineDebug("fetchEuroleagueClubs soft-fail", {
error: _msg
});
}
} else {
logDebug("fetchEuroleagueClubs failed", e);
}
return [];
}
}
/* END LOCKED INPUT */
