/* PART of index.html. */
async function srPeriodsFromCard(m, eventId) {
const id = String(m && m._id || ""), d = id && id === String(eventId) ? await srGet("stats_match_get/" + encodeURIComponent(id), 6e4).catch(() => null) : null;
const r = m.result || {}, x = d && d.result || {}, same = k => r[k] == null || Number(r[k]) === Number(x[k]);
return d && String(d._id) === id && srHasPeriods(d) && x.home != null && x.away != null && same("home") && same("away") ? Object.assign({}, m, { result: Object.assign({}, r, x), periods: d.periods }) : m;
}
/* LOCKED INPUT fetchSportradarCompetitionForEvent: owner order, do not change. */
async function fetchSportradarCompetitionForEvent(league, eventId) {
const d = await srGet("match_info/" + encodeURIComponent(String(eventId)), 1e4);
let m = d && (d.match || d);
try {
const st = String(m && m.matchstatus || ""), sid = Number(m && m.status && m.status._id), over = !!m && (st === "result" || sid === 100 || sid === 110 || sid === 120);
if (over && !srHasPeriods(m)) m = await srPeriodsFromCard(m, eventId);
const r = m && m.result || {};
if (over && (r.home == null || r.away == null || !srHasPeriods(m))) {
const seasons = [ m._seasonid ].concat((SR_LEAGUES[typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league || "") : String(league || "").toLowerCase().trim()] || {}).sids || []).filter(Boolean);
for (const sid2 of [ ...new Set(seasons.map(String)) ]) {
let fx = null;
try {
fx = await srGet("stats_season_fixtures2/" + sid2 + "/1", 12e4);
} catch (_fx) {
fx = null;
}
const hit = fx && Array.isArray(fx.matches) ? fx.matches.find(x => String(x && x._id) === String(m._id || eventId)) : null;
if (hit && hit.result && hit.result.home != null && hit.result.away != null && [ "home", "away" ].every(k => r[k] == null || Number(r[k]) === Number(hit.result[k]))) {
return srMatchToEspnCompetition(Object.assign({}, m, {
result: hit.result,
periods: hit.periods || m.periods
}), league);
}
}
}
} catch (_fb) {}
return srMatchToEspnCompetition(m, league);
}
/* END LOCKED INPUT */
async function pollSportradarLiveForLeague(league, eventIds, signal, askId) {
let didChange = false;
const pool = bbRdLimiter(BB_RD_FETCH_POOL);
await Promise.all([ ...eventIds || [] ].map(eid => pool(async () => {
if (signal && signal.aborted) return;
const real = askId ? askId(String(eid)) : String(eid);
if (!/^\d+$/.test(real)) return;
let comp = null;
try {
comp = await fetchSportradarCompetitionForEvent(league, real);
} catch (_e) {
comp = null;
}
if (signal && signal.aborted) return;
if (!comp) return;
if (comp.status.type.completed) {
if (g_liveGameStatus.delete(String(eid))) didChange = true;
if (settlePendingPicksFromCompetition(eid, comp, true)) didChange = true;
return;
}
const _liveMeta = isEspnCompetitionLive(comp.status);
bbLiveRemember(eid, comp);
if (!_liveMeta.live) {
if (g_liveGameStatus.delete(String(eid))) didChange = true;
return;
}
const cs = comp.competitors, homeScore = bbLiveScoreOf(cs[0]), awayScore = bbLiveScoreOf(cs[1]);
const period = Number(comp.status.period || 0), clock = _liveMeta.half ? "HALF" : String(comp.status.displayClock || "");
const ex = g_liveGameStatus.get(String(eid));
if (homeScore !== null && awayScore !== null && (!ex || ex.period !== period || ex.clock !== clock || ex.homeScore !== homeScore || ex.awayScore !== awayScore)) {
g_liveGameStatus.set(String(eid), {
period: period,
clock: clock,
statusName: comp.status.type.name,
league: league,
capturedAt: Date.now(),
clockFrozen: false,
clockSource: "feed",
homeScore: homeScore,
awayScore: awayScore,
_expiredAt: ex && ex.period === period && ex.clock === clock ? ex._expiredAt ?? null : null
});
didChange = true;
}
if (_liveMeta.half || period >= 1) {
if (settlePendingPicksFromCompetition(eid, comp, false)) didChange = true;
}
})));
return didChange;
}
function isSportradarAutoFetchLeague(league) {
return bbResolveHistoryProvider(league).provider === "sportradar";
}
