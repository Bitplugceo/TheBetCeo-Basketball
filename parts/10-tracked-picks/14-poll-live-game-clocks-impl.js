/* PART of index.html. */
/* Design: the raid never waits for a check of the live games that was already running (it may hang or be old): that one is put aside and a new one starts */
function freshLiveGameClocks() {
if (_liveClockPollAbort) try { _liveClockPollAbort.abort(); } catch (_e) {}
_liveClockPollPromise = null;
_liveClockPollInFlight = false;
return pollLiveGameClocks();
}
async function _pollLiveGameClocksImpl(stageCtx) {
if (_liveClockPollInFlight) return;
_liveClockPollInFlight = true;
if (_liveClockPollAbort) {
try {
_liveClockPollAbort.abort();
} catch (_eAbort) {}
}
_liveClockPollAbort = typeof AbortController !== "undefined" ? new AbortController : null;
const _liveClockSignal = _liveClockPollAbort ? _liveClockPollAbort.signal : undefined;
const mine = _liveClockPollAbort;
const _stageAbort = () => {
try {
if (mine) mine.abort();
} catch (_e) {}
};
if (stageCtx && stageCtx.signal) stageCtx.signal.addEventListener("abort", _stageAbort, {
once: true
});
const _ownPoll = _liveClockPollAbort;
const _scheduleIfStandalone = () => {
if (!stageCtx && !(_liveClockSignal && _liveClockSignal.aborted)) scheduleLiveClockPoll();
};
try {
if (stageCtx && stageCtx.signal && stageCtx.signal.aborted) return;
const byLeague = pendingTrackedEventIdsByLeague();
if (!byLeague.size) {
if (g_liveGameStatus.size) {
g_liveGameStatus.clear();
renderTrackedPicks();
}
_scheduleIfStandalone();
return;
}
let didChange = false;
/* Design: a pick saved under the bookmaker's own number (sr:match:...) is followed under the number its score is found under */
const _booked = (g_trackerState.activePicks || []).filter(p => p && /^sr:match:/.test(String(p.eventId || "")) && [ ...byLeague.values() ].some(s => s.has(String(p.eventId))));
let _realOf = () => null;
const _askId = (id, from) => /^sr:match:/.test(id) ? String((_realOf({ eventId: id }) || {})[from] || "") : id;
/* games no list of the league itself shows: Sportradar knows them */
const _strays = async (league, eventIds) => {
const left = new Set([ ...eventIds ].filter(id => !g_liveGameStatus.has(id) && /^\d{7,9}$/.test(_askId(id, "sr"))));
if (left.size && await pollSportradarLiveForLeague(league, left, _liveClockSignal, id => _askId(id, "sr"))) didChange = true;
};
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
const _pAwayScore = _pAway ? bbLiveScoreValue(_pAway.score) : null;
if (!existing || existing.period !== period || existing.clock !== newClock) {
g_liveGameStatus.set(eid, {
period: period,
clock: newClock,
statusName: statusName,
league: league,
capturedAt: Date.now(),
clockFrozen: false,
homeScore: _pHomeScore,
awayScore: _pAwayScore,
_expiredAt: null
});
didChange = true;
} else if (existing && !existing._expiredAt && newClock !== "HALF") {
if (!existing.clockFrozen) {
existing.clockFrozen = true;
didChange = true;
}
if (_pHomeScore !== null && existing.homeScore !== _pHomeScore) {
existing.homeScore = _pHomeScore;
didChange = true;
}
if (_pAwayScore !== null && existing.awayScore !== _pAwayScore) {
existing.awayScore = _pAwayScore;
didChange = true;
}
}
/* Design: every look at a running game may settle, also when nothing changed since the last one: at half-time the score stands still, and the second look is the one that counts */
if ((isHalf || Number(period || 0) >= 1) && settlePendingPicksFromCompetition(eid, comp, false)) didChange = true;
} else if (state === "pre") {
g_liveGameStatus.delete(eid);
didChange = true;
}
} catch (one) { engineDebug("live game skipped", { event: String(eid), error: one?.message || String(one) }); }
});
} catch (err) {
engineDebug("live game status update failed", {
error: err?.message || String(err)
});
}
}));
/* looking the real numbers up never holds the other games up */
const _split = booked => [ ...byLeague ].map(([lg, ids]) => [ lg, new Set([ ...ids ].filter(id => /^sr:match:/.test(id) === booked)) ]).filter(x => x[1].size);
await Promise.all([ _follow(_split(false)), _booked.length ? bbRealGameIds(_booked).then(f => { _realOf = f; return _follow(_split(true)); }) : null ]);
if (!(_liveClockSignal && _liveClockSignal.aborted) && !(stageCtx && stageCtx.signal && stageCtx.signal.aborted) && didChange) renderTrackedPicks();
_scheduleIfStandalone();
} catch (_pollErr) {
engineDebug("pollLiveGameClocks failed — rescheduling", {
error: _pollErr?.message || String(_pollErr)
});
_scheduleIfStandalone();
} finally {
if (stageCtx && stageCtx.signal) {
try {
stageCtx.signal.removeEventListener("abort", _stageAbort);
} catch (_e) {}
}
if (_liveClockPollAbort === _ownPoll) _liveClockPollInFlight = false;
}
}
let g_bbHydrateGood = false; /* the server has handed out the picks since the app was opened */
let g_bbHydrateMiss = false; /* the server did not hand out the picks the last time */
