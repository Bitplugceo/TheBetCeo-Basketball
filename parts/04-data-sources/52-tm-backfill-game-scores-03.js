/* PART of index.html. */
async function bbTmBackfillGameScores(opts) {
const o = opts || {};
const now = Date.now();
if (g_bbTmBackfillBusy) {
const joined = g_bbTmBackfillPromise || Promise.resolve({
filled: 0,
tried: 0,
skipped: true,
reason: "in_flight_without_joinable_promise"
});
if (o.signal && g_bbTmBackfillController) {
const abortJoinedBackfill = () => {
try {
if (g_bbTmBackfillController) g_bbTmBackfillController.abort();
} catch (_e) {}
};
if (o.signal.aborted) abortJoinedBackfill(); else {
o.signal.addEventListener("abort", abortJoinedBackfill, {
once: true
});
return joined.finally(() => {
try {
o.signal.removeEventListener("abort", abortJoinedBackfill);
} catch (_e) {}
});
}
}
return joined;
}
if (!o.force && now - g_bbTmBackfillAt < 10 * 60 * 1e3) return {
filled: 0,
tried: 0,
skipped: true
};
if (!bbTeamMemoryEnabled()) return {
filled: 0,
tried: 0,
skipped: true
};
g_bbTmBackfillBusy = true;
g_bbTmBackfillAt = now;
const controller = new AbortController;
g_bbTmBackfillController = controller;
const outerSignal = o.signal || null;
const relayAbort = () => {
try {
controller.abort();
} catch (_e) {}
};
if (outerSignal) {
if (outerSignal.aborted) relayAbort(); else outerSignal.addEventListener("abort", relayAbort, {
once: true
});
}
const signal = controller.signal;
const work = async function() {
let filled = 0, tried = 0;
const attempted = bbTmLoad(BB_TM_BACKFILL_KEY, {});
const fetcher = o.fetchCompetition || bbTmFetchCompetition;
const todo = bbTmBackfillCandidates(o.picks || bbTmAllTrackedPicks(), attempted, now).slice(0, o.max || BB_TM_BACKFILL_MAX);
const pool = bbRdLimiter(BB_RD_FETCH_POOL);
await Promise.all(todo.map(e => pool(async () => {
if (signal.aborted) throw new Error("Team-score backfill aborted before the next event.");
tried++;
let comp = null;
try {
comp = await fetcher(e.league, e.eventId, signal);
} catch (_e) {
if (signal.aborted) throw _e;
comp = null;
}
if (signal.aborted) throw new Error("Team-score backfill aborted after provider response; no late score write was applied.");
