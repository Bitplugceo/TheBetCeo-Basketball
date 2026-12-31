/* PART of index.html. */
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
