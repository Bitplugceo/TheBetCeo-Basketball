/* PART of index.html. */
function pollLiveGameClocks(stageCtx) {
if (_liveClockPollPromise) {
if (stageCtx && stageCtx.signal) {
const joined = _liveClockPollAbort;
const abortJoinedPoll = () => {
try {
if (joined) joined.abort();
} catch (_e) {}
};
if (stageCtx.signal.aborted) abortJoinedPoll(); else {
stageCtx.signal.addEventListener("abort", abortJoinedPoll, {
once: true
});
return _liveClockPollPromise.finally(() => {
try {
stageCtx.signal.removeEventListener("abort", abortJoinedPoll);
} catch (_e) {}
});
}
}
return _liveClockPollPromise;
}
const mine = _liveClockPollPromise = _pollLiveGameClocksImpl(stageCtx).finally(() => {
if (_liveClockPollPromise === mine) _liveClockPollPromise = null;
});
return mine;
}
