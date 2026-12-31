/* PART of index.html. */
async function pollKblLiveForLeague(league, eventIds, signal) {
if (!eventIds || !eventIds.size) return false;
let didChange = false;
const _rdTodayP = fetchKblTodayList({
maxAgeMs: 8e3
}).catch(() => []);
const teamMap = await fetchKblTeamMap();
if (signal && signal.aborted) return false;
let todayRows = await _rdTodayP;
if (signal && signal.aborted) return false;
const todayById = new Map((todayRows || []).map(g => [ String(g?.gmkey || ""), g ]));
for (const eid of eventIds) {
if (signal && signal.aborted) break;
let raw = todayById.get(String(eid)) || null;
let norm = raw ? kblNormalizeGame(raw, teamMap) : null;
if (!norm) {
norm = await findKblGameByEventId(eid, {
maxAgeMs: 8e3
});
} else if (kblGameIsLive(raw) || kblGameIsPlayed(raw)) {
const detail = await fetchKblMatchDetail(eid, {
maxAgeMs: 8e3
});
if (signal && signal.aborted) break;
if (detail) norm = kblApplyDetailScoreStatus(norm, detail);
}
if (signal && signal.aborted) break;
if (!norm) continue;
const comp = kblGameToEspnCompetition(norm);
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
clockSource: "last-play",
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
if (!existing.clockFrozen && clock !== "HALF" && existing.clockSource !== "last-play") {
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
