/* PART of index.html. */
async function _flushTrackerSaveUnsafe() {
if (isTrackerStateMeaningfullyEmpty(AppState.tracker.state) && !bbTk3ReadDeleteQueue().length) return;
try {
await saveTrackerStateToLocal();
} catch (localErr) {
trackerDebug("flush save: local write failed — still pushing to server", {
error: String(localErr?.message || localErr)
});
}
try {
const _sentSig = g_trackerSavedSig + "|" + bbTk3ReadDeleteQueue().length;
if (g_bbTk3Mode === "v3" && g_trackerSavedSig && g_trackerPushedSig === _sentSig && !g_bbSyncRetryNeeded) return;
const pushed = await pushTrackerStateToServer(bbTrackerStateCopy(AppState.tracker.state));
if (pushed && pushed.ok && g_bbTk3Mode === "v3") g_trackerPushedSig = _sentSig;
if (pushed && pushed.ok && pushed.state) {
const merged = mergeTrackerStates(AppState.tracker.state, pushed.state);
AppState.tracker.state = normalizeTrackerState(merged);
try {
rebuildTrackerStats();
} catch (_rb) {}
await saveTrackerStateToLocal().catch(() => {});
}
} catch (err) {
const errMsg = String(err?.message || err).toLowerCase();
if (!errMsg.includes("load failed") && !errMsg.includes("networkerror")) {
trackerDebug("flush save push error (non-network)", {
error: String(err?.message || err)
});
}
}
}
async function flushTrackerSave() {
if (g_bbRdSaveHold) {
g_bbRdSaveHold.count++;
return;
}
const task = g_trackerFlushChain.then(() => _flushTrackerSaveUnsafe());
g_trackerFlushChain = task.catch(() => {});
return task;
}
function scheduleTrackerSave(delayMs = TRACKER_SAVE_DEBOUNCE_MS) {
if (g_trackerSaveTimer) clearTimeout(g_trackerSaveTimer);
g_trackerSaveTimer = setTimeout(() => {
g_trackerSaveTimer = null;
flushTrackerSave();
}, delayMs);
}
function getPersistedTrackerCoverageKeys(state = g_trackerState) {
const keys = new Set;
[ ...state?.activePicks || [], ...state?.archivedPicks || [] ].forEach(p => {
const k = makeTrackerActiveMergeKey(p) || makeTrackedSignature(p);
if (k) keys.add(k);
});
return keys;
}
/* Design: one pick for each game and market. Where the tracker already holds the pick of this game and market (made earlier, at another line), nothing is lost: it is not told as "not saved" and no second row is added. */
function trackerHoldsMarket(p, state = g_trackerState) {
return !!(p && p.eventId) && !/^manual/i.test(String(p.eventId)) && [ ...state?.activePicks || [], ...state?.archivedPicks || [] ].some(x => x && String(x.eventId || "") === String(p.eventId) && String(x.marketKey || "") === String(p.marketKey || ""));
}
