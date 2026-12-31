/* PART of index.html. */
const _follow = groups => Promise.all([ ...groups ].map(async ([league, eventIds]) => {
if (typeof isIncrowdEuroAutoFetchLeague === "function" && isIncrowdEuroAutoFetchLeague(league)) {
try {
if (typeof pollIncrowdEuroLiveForLeague === "function") {
const _euroChanged = await pollIncrowdEuroLiveForLeague(league, eventIds, _liveClockSignal);
if (_euroChanged) didChange = true;
}
await _strays(league, eventIds);
} catch (err) {
engineDebug("incrowd euro live poll failed", {
league: league,
error: err?.message || String(err)
});
}
return;
}
if (typeof isSportradarAutoFetchLeague === "function" && isSportradarAutoFetchLeague(league)) {
try {
if (await pollSportradarLiveForLeague(league, eventIds, _liveClockSignal, id => _askId(id, "sr"))) didChange = true;
} catch (err) {
engineDebug("sportradar live poll failed", {
league: league,
error: err?.message || String(err)
});
}
return;
}
if (typeof isKblAutoFetchLeague === "function" && isKblAutoFetchLeague(league)) {
try {
if (typeof pollKblLiveForLeague === "function") {
const _kblChanged = await pollKblLiveForLeague(league, eventIds, _liveClockSignal);
if (_kblChanged) didChange = true;
}
await _strays(league, eventIds);
} catch (err) {
engineDebug("kbl live poll failed", {
league: league,
error: err?.message || String(err)
});
}
return;
}
if (typeof bbIsGenericSrFallbackLeague === "function" && bbIsGenericSrFallbackLeague(league)) {
try {
if (await pollSportradarLiveForLeague(league, eventIds, _liveClockSignal, id => _askId(id, "sr"))) didChange = true;
} catch (err) {
engineDebug("universal sportradar live poll failed", {
league: league,
error: err?.message || String(err)
});
}
return;
}
const base = getTrackedLeagueApiBase(league);
if (!base) return;
try {
const _own = new Map;
eventIds.forEach(id => { const q = _askId(id, "espn"); if (q) _own.set(q, (_own.get(q) || []).concat(id)); });
const [ events ] = await Promise.all([ _own.size ? bbLiveFetchEspnEvents(base, league, new Set([ ..._own.keys(), ...eventIds ]), _liveClockSignal) : [], _strays(league, [ ...eventIds ].filter(id => !_askId(id, "espn"))) ]);
if (_liveClockSignal && _liveClockSignal.aborted) return;
if (!events.length) return;
events.flatMap(ev => (_own.get(String(ev.id || "")) || []).map(eid => ({ ev: ev, eid: eid }))).forEach(({ev: ev, eid: eid}) => {
try {
const comp = ev?.competitions?.[0];
if (!comp) return;
const completed = bbIsCompetitionFinalStatus(comp);
if (completed) {
g_liveGameStatus.delete(eid);
didChange = true;
if (typeof settlePendingPicksFromCompetition === "function") {
const _fin = settlePendingPicksFromCompetition(eid, comp, true);
if (_fin) didChange = true;
}
return;
}
const state = String(comp?.status?.type?.state || "");
const statusName = String(comp?.status?.type?.name || "");
const clock = String(comp?.status?.displayClock || "");
const period = Number(comp?.status?.period || 0);
const _liveMeta = isEspnCompetitionLive(comp && comp.status);
bbLiveRemember(eid, comp);
const isHalf = !!_liveMeta.half;
const isLive = !!_liveMeta.live;
if (isLive) {
const existing = g_liveGameStatus.get(eid);
const newClock = isHalf ? "HALF" : clock;
if (existing?._expiredAt && existing.period === period && existing.clock === newClock && Date.now() - existing._expiredAt > 5 * 60 * 1e3) {
g_liveGameStatus.delete(eid);
didChange = true;
return;
}
const _pCompetitors = Array.isArray(comp?.competitors) ? comp.competitors : [];
const _pHome = _pCompetitors.find(c => c.homeAway === "home");
const _pAway = _pCompetitors.find(c => c.homeAway === "away");
const _pHomeScore = _pHome ? bbLiveScoreValue(_pHome.score) : null;
