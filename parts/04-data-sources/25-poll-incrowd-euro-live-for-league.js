/* PART of index.html. */
async function findIncrowdEuroGameByEventId(league, eventId, opts) {
const eid = String(eventId || "");
if (!eid) return null;
if (/^manual[-_]/i.test(eid)) return null;
const maxAgeMs = opts && bbStrictFinite(opts.maxAgeMs) ? Number(opts.maxAgeMs) : 1e4;
const {primary: primary, previous: previous, competition: competition} = getEuroleagueSeasonCodes(league);
const _rdSeason = await Promise.all([ primary, previous ].map(code => fetchEuroleagueSeasonGames(code, competition, {
maxAgeMs: maxAgeMs
}).then(games => ({
code: code,
games: games
}), e => ({
code: code,
e: e
}))));
for (const r of _rdSeason) {
if (r.e) {
if (typeof engineDebug === "function") engineDebug("findIncrowdEuroGame ByEventId season failed", {
code: r.code,
error: String(r.e && r.e.message || r.e)
});
continue;
}
const hit = matchIncrowdGameByEventId(r.games, eid);
if (hit) return hit;
}
const _rdLive = await Promise.all([ primary, previous ].map(code => fetchApiLiveEuroSeasonGames(code, competition).then(games => games, () => null)));
for (const games of _rdLive) {
const hit = games && matchIncrowdGameByEventId(games, eid);
if (hit) return hit;
}
return null;
}
async function enrichIncrowdGameWithLiveHeader(g) {
if (!g || euroleagueGameIsPlayed(g)) return g;
const seasonCode = g?.season?.code || String(g?.identifier || "").split("_")[0] || "";
const gameCode = g?.code != null ? g.code : String(g?.identifier || "").split("_")[1];
if (!seasonCode || gameCode == null || gameCode === "") return g;
try {
const url = "https://live.euroleague.net/api/Header?gamecode=" + encodeURIComponent(String(gameCode)) + "&seasoncode=" + encodeURIComponent(String(seasonCode));
const hdr = await proxyFetch(url, 6e3).catch(() => null);
if (!hdr || typeof hdr !== "object") return g;
const out = Object.assign({}, g);
const sides = euroleagueGameSides(g);
out.home = Object.assign({}, sides.home || {});
out.away = Object.assign({}, sides.away || {});
const sa = bbWholeScore(hdr.ScoreA), sb = bbWholeScore(hdr.ScoreB);
if (Number.isFinite(sa)) out.home.score = sa;
if (Number.isFinite(sb)) out.away.score = sb;
if (hdr.RemainingPartialTime != null) out.remainingTime = String(hdr.RemainingPartialTime).trim();
if (hdr.GameTime != null && !out.minute) out.minute = String(hdr.GameTime).trim();
if (hdr.Live === true && String(out.status || "").toLowerCase() === "confirmed") {
out.status = "playing";
}
return out;
} catch (_e) {
return g;
}
}
function bbLiveScoreOf(c) {
const v = c && c.score;
return v == null || typeof v === "boolean" || String(v).trim() === "" || !Number.isInteger(Number(v)) || Number(v) < 0 ? null : Number(v);
}
async function pollIncrowdEuroLiveForLeague(league, eventIds, signal) {
if (!eventIds || !eventIds.size) return false;
let didChange = false;
const {primary: primary, previous: previous, competition: competition} = getEuroleagueSeasonCodes(league);
let games = [];
try {
games = await fetchEuroleagueSeasonGames(primary, competition, {
maxAgeMs: 8e3
});
} catch (_e) {
games = [];
}
if (signal && signal.aborted) return false;
if (!games.length) {
try {
games = await fetchEuroleagueSeasonGames(previous, competition, {
maxAgeMs: 8e3
});
} catch (_e2) {
games = [];
}
}
if (signal && signal.aborted) return false;
for (const eid of eventIds) {
if (signal && signal.aborted) break;
let g = matchIncrowdGameByEventId(games, eid);
if (!g) {
g = await findIncrowdEuroGameByEventId(league, eid, {
maxAgeMs: 8e3
});
}
if (signal && signal.aborted) break;
if (!g) continue;
if (euroleagueGameIsLive(g) && !euroleagueGameIsPlayed(g)) {
g = await enrichIncrowdGameWithLiveHeader(g);
}
if (signal && signal.aborted) break;
const comp = incrowdGameToEspnCompetition(g);
if (!comp) continue;
const completed = !!comp.status?.type?.completed;
if (completed) {
g_liveGameStatus.delete(String(eid));
didChange = true;
if (typeof settlePendingPicksFromCompetition === "function") {
if (settlePendingPicksFromCompetition(eid, comp, true)) didChange = true;
}
continue;
}
const _liveMeta = isEspnCompetitionLive(comp.status);
bbLiveRemember(eid, comp);
if (_liveMeta.live) {
const period = Number(comp.status?.period || 0);
const clock = _liveMeta.half ? "HALF" : String(comp.status?.displayClock || "");
const statusName = String(comp.status?.type?.name || "");
const competitors = comp.competitors || [];
const homeC = competitors.find(c => c.homeAway === "home");
const awayC = competitors.find(c => c.homeAway === "away");
const homeScore = bbLiveScoreOf(homeC), awayScore = bbLiveScoreOf(awayC);
const existing = g_liveGameStatus.get(String(eid));
if (!existing || existing.period !== period || existing.clock !== clock) {
g_liveGameStatus.set(String(eid), {
period: period,
clock: clock,
statusName: statusName,
league: league,
capturedAt: Date.now(),
clockFrozen: false,
homeScore: homeScore,
awayScore: awayScore,
_expiredAt: null
});
didChange = true;
} else {
if (homeScore !== null && existing.homeScore !== homeScore || awayScore !== null && existing.awayScore !== awayScore) {
if (homeScore !== null) existing.homeScore = homeScore;
if (awayScore !== null) existing.awayScore = awayScore;
didChange = true;
}
if (!existing.clockFrozen && clock !== "HALF") {
existing.clockFrozen = true;
didChange = true;
}
}
if (typeof settlePendingPicksFromCompetition === "function" && (_liveMeta.half || Number(period || 0) >= 1)) {
if (settlePendingPicksFromCompetition(eid, comp, false)) didChange = true;
}
} else if (String(comp.status?.type?.state || "") === "pre") {
if (g_liveGameStatus.has(String(eid))) {
g_liveGameStatus.delete(String(eid));
didChange = true;
}
}
}
return didChange;
}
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
/* LOCKED INPUT loadEuroleagueGamesForStats: owner order, do not change. */
async function loadEuroleagueGamesForStats(league) {
const meta = getEuroleagueSeasonCodes(league);
const competition = meta.competition;
const codes = (Array.isArray(meta.seasons) && meta.seasons.length ? meta.seasons : [ meta.primary, meta.previous ]).filter(Boolean);
const report = {
loaded: {},
failed: {},
primary: meta.primary,
previous: meta.previous,
competition: competition
};
const _isDefinitiveFeedError = e => /\bHTTP 4(?!08|25|29)\d\d\b/i.test(String(e && e.message || e)) || /unexpected response shape/i.test(String(e && e.message || e));
const loadOne = async code => {
const _gateRelevant = code === meta.primary || code === meta.previous;
const _attempts = _gateRelevant ? 3 : 1;
const _deadlineMs = _gateRelevant ? 45e3 : 12e3;
let lastErr = null;
for (let attempt = 0; attempt < _attempts; attempt++) {
try {
const _load = fetchEuroleagueSeasonGames(code, competition, attempt > 0 ? {
maxAgeMs: 0
} : undefined);
const games = await Promise.race([ _load, new Promise((_, reject) => setTimeout(() => reject(new Error("incrowd-euro:" + String(competition).toUpperCase() + " season " + code + " feed deadline exceeded")), _deadlineMs)) ]);
report.loaded[code] = (games || []).length;
return (games || []).map(g => Object.assign({}, g, {
__bbSeasonCode: String(code),
__bbSourceProvider: "incrowd-euro:" + String(competition).toUpperCase(),
__bbFeedCompetitionCode: String(competition).toUpperCase()
}));
} catch (e) {
lastErr = e;
if (window.__abortSignal && window.__abortSignal.aborted) break;
if (_isDefinitiveFeedError(e)) break;
await new Promise(r => setTimeout(r, 350 * (attempt + 1)));
}
}
report.failed[code] = String(lastErr && lastErr.message || lastErr || "failed");
return [];
};
const batches = await Promise.all(codes.map(code => loadOne(code)));
const seen = new Set;
const merged = [];
batches.forEach(games => {
(games || []).forEach(g => {
const id = String(g?.id || g?.identifier || "");
if (!id || seen.has(id)) return;
seen.add(id);
merged.push(g);
});
});
try {
Object.defineProperty(merged, "__report", {
value: report,
enumerable: false
});
Object.defineProperty(merged, "__bbSourceProvider", {
value: "incrowd-euro:" + String(competition).toUpperCase(),
enumerable: false
});
Object.defineProperty(merged, "__bbFeedCompetitionCode", {
value: String(competition).toUpperCase(),
enumerable: false
});
} catch (_e) {}
return merged;
}
/* END LOCKED INPUT */
/* Design: once a box of this game was typed by hand, the late refill with box scores leaves the boxes alone. */
document.addEventListener("input", e => {
if (!window.__abortSignal && /^[ab](?:FT|1H|2H)(?:Scored|Allowed)$/.test(e.target && e.target.id || "")) window.__bbTypedHistoryGen = window.__espnCoreFetchGen;
});
