/* PART of index.html. */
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
