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
