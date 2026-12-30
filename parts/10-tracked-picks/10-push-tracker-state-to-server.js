/* PART of index.html. */
async function pushTrackerStateToServer(state, isExit = false) {
/* an empty tracker is sent only for the deletions that wait, never the old way */
const _empty = isTrackerStateMeaningfullyEmpty(state);
if (_empty && !bbTk3ReadDeleteQueue().length) return {
ok: true
};
renderTrackerAnalytics();
try {
if (g_bbTk3Mode !== "legacy") {
if (!g_bbTk3Mode && !isExit) await bbTk3DetectMode();
if (!g_bbTk3Mode && !isExit) throw new Error("fetch of the server's list of picks failed");
if (g_bbTk3Mode === "v3") {
if (!g_bbTk3Cache && !isExit) await bbTk3FetchServerState(state);
const _t3 = await bbTk3PushDelta(state, isExit);
if (_t3) {
if (_t3.ok) {
g_trackerSaveFailureCount = 0;
bbSetTrackerSyncError(null);
if (_t3.retryNeeded) g_bbSyncRetryNeeded = true;
g_trackerPersistedVersion = state.vId || g_trackerSaveVersion;
}
return _t3;
}
}
}
if (isExit && g_bbTk3Mode !== "legacy") {
g_bbSyncRetryNeeded = true;
return {
ok: false,
skipped: true
};
}
if (_empty) return {
ok: false,
skipped: true
};
let stateToPush = state;
const rawSize = (() => {
try {
return JSON.stringify(state).length;
} catch (e) {
return 999999;
}
})();
const _lean = p => {
const rest = Object.assign({}, p);
delete rest.diagnostics;
return rest;
};
if (isExit) {
const KEEPALIVE_BUDGET_BYTES = 6e4;
const _byteLen = o => {
try {
return (new TextEncoder).encode(JSON.stringify(o)).byteLength;
} catch (_e) {
return 999999;
}
};
stateToPush = {
...state,
activePicks: (state.activePicks || []).map(_lean),
archivedPicks: []
};
if (_byteLen(stateToPush) > KEEPALIVE_BUDGET_BYTES) {
stateToPush = {
...stateToPush,
activePicks: []
};
g_bbSyncRetryNeeded = true;
if (_byteLen(stateToPush) > KEEPALIVE_BUDGET_BYTES) {
const _allDel = (stateToPush.deletedSignatures || []).slice();
let lo = 0, hi = _allDel.length, fit = 0;
while (lo < hi) {
const mid = lo + hi + 1 >> 1;
stateToPush.deletedSignatures = _allDel.slice(_allDel.length - mid);
if (_byteLen(stateToPush) <= KEEPALIVE_BUDGET_BYTES) {
fit = mid;
lo = mid;
} else hi = mid - 1;
}
stateToPush.deletedSignatures = _allDel.slice(_allDel.length - fit);
if (fit < _allDel.length) g_bbSyncRetryNeeded = true;
}
}
g_trackerServerArchiveStripped = (state.archivedPicks || []).length > 0;
} else {
stateToPush = rawSize > 6e4 ? {
...state,
activePicks: (state.activePicks || []).map(_lean),
archivedPicks: (state.archivedPicks || []).map(_lean)
} : state;
g_trackerServerArchiveStripped = false;
}
stateToPush = {
...stateToPush,
activePicks: (stateToPush.activePicks || []).filter(p => !bbIsPermaDeletedPick(p)),
archivedPicks: (stateToPush.archivedPicks || []).filter(p => !bbIsPermaDeletedPick(p)),
deletedSignatures: (Array.isArray(stateToPush.deletedSignatures) ? stateToPush.deletedSignatures : []).filter(k => !BB_PERMA_DELETED_PICK_IDS.has(String(k)))
};
let payload;
try {
payload = JSON.stringify(stateToPush);
} catch (serializeErr) {
trackerDebug("pushTrackerStateToServer: serialization failed — skipping push", {
error: serializeErr.message
});
return {
ok: false
};
}
let res = null, data = null;
for (let _pushAttempt = 0; ; _pushAttempt++) {
({res: res, data: data} = await fetchTrackerJson(TRACKER_API_URL, {
method: "POST",
body: payload,
headers: getTrackerHeaders(true),
keepalive: !!isExit
}, BB_TRACKER_UPLOAD_TIMEOUT_MS));
const _srvErr = data && data.error ? String(data.error) : "";
const _transient = (res.status === 502 || res.status === 503 || res.status === 504 || res.status === 429) && _srvErr.indexOf("maintenance_") !== 0;
if (res.ok || !_transient || _pushAttempt >= 2 || isExit) break;
trackerDebug("Cloudflare push transient rejection (HTTP " + res.status + " " + (_srvErr || "no reason") + ") — retrying", {
attempt: _pushAttempt + 1
});
await new Promise(r => setTimeout(r, 1500 * (_pushAttempt + 1)));
}
if (!res.ok) {
if (res.status === 409) g_bbTk3Mode = null;
if (!isExit) bbScheduleSyncRetry(); else g_bbSyncRetryNeeded = true;
const _srvDetail = data && data.error ? (String(data.error) + (data.detail ? " — " + String(data.detail).slice(0, 100) : "")) : "no reason given";
trackerDebug("Cloudflare push rejected: " + res.status + " — local copy preserved", {
serverError: _srvDetail
});
g_trackerSaveFailureCount = (g_trackerSaveFailureCount || 0) + 1;
bbSetTrackerSyncError("server rejected the upload (HTTP " + res.status + " " + _srvDetail + ")");
return {
ok: false
};
}
g_trackerSaveFailureCount = 0;
const _stripped = isExit && ((stateToPush.activePicks || []).length < (state.activePicks || []).filter(p => !bbIsPermaDeletedPick(p)).length || (stateToPush.deletedSignatures || []).length < (state.deletedSignatures || []).filter(k => !BB_PERMA_DELETED_PICK_IDS.has(String(k))).length);
bbSetTrackerSyncError(null);
if (_stripped) bbScheduleSyncRetry();
g_trackerPersistedVersion = state.vId || g_trackerSaveVersion;
return {
ok: true,
state: data?.state
};
} catch (err) {
const errMsg = String(err?.message || err).toLowerCase();
const isNetworkError = errMsg.includes("load failed") || errMsg.includes("fetch") || errMsg.includes("networkerror") || errMsg.includes("aborted") || errMsg.includes("timeout");
g_trackerSaveFailureCount = (g_trackerSaveFailureCount || 0) + 1;
if (!isExit && g_trackerSaveFailureCount <= 2 && !isNetworkError) {
const delay = Math.min(1500 * Math.pow(2, g_trackerSaveFailureCount), 2e4);
setTimeout(() => {
flushTrackerSave().catch(() => {});
}, delay);
}
if (!isNetworkError) {
trackerDebug("flush save failed — local copy preserved", {
error: err?.message || String(err)
});
}
if (isExit) {
g_bbSyncRetryNeeded = true;
return {
ok: false
};
}
if (isNetworkError) {
bbScheduleSyncRetry();
if (g_trackerSaveFailureCount >= 3) bbSetTrackerSyncError(bbTrackerSyncErrorLabel(err));
else trackerDebug("transient tracker network failure — local state preserved and retry scheduled", { consecutiveFailures: g_trackerSaveFailureCount, error: String(err?.message || err).slice(0, 100) });
} else bbSetTrackerSyncError("upload failed: " + String(err?.message || err).slice(0, 80));
return {
ok: false
};
} finally {
renderTrackerAnalytics();
}
}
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
function repairMissingTrackerCoverage(expectedPicks = []) {
const expected = Array.isArray(expectedPicks) ? expectedPicks.filter(p => p && p.eventId) : [];
if (!expected.length) return {
repaired: 0,
missing: [],
blocked: []
};
let keys = getPersistedTrackerCoverageKeys(g_trackerState);
const missing = expected.filter(p => {
const k = makeTrackerActiveMergeKey(p) || makeTrackedSignature(p);
return k && !keys.has(k) && !trackerHoldsMarket(p);
});
if (!missing.length) return {
repaired: 0,
missing: [],
blocked: []
};
const deleted = Array.isArray(g_trackerState?.deletedSignatures) ? g_trackerState.deletedSignatures : [];
const blocked = [];
const repairable = [];
missing.forEach(raw => {
const p = ensureTrackedPickKeys(raw);
if (isPickDeleted(p, deleted)) {
blocked.push(p);
return;
}
repairable.push(p);
});
if (repairable.length) {
const active = Array.isArray(g_trackerState.activePicks) ? g_trackerState.activePicks.slice() : [];
const archived = Array.isArray(g_trackerState.archivedPicks) ? g_trackerState.archivedPicks.slice() : [];
const activeByKey = new Map(active.map(p => [ makeTrackerActiveMergeKey(p) || makeTrackedSignature(p), p ]));
const archivedByKey = new Map(archived.map(p => [ makeTrackerActiveMergeKey(p) || makeTrackedSignature(p), p ]));
repairable.forEach(p => {
const key = makeTrackerActiveMergeKey(p) || makeTrackedSignature(p);
if (!key || activeByKey.has(key) || archivedByKey.has(key)) return;
active.unshift(p);
activeByKey.set(key, p);
});
const protectedKeys = new Set(repairable.map(p => makeTrackerActiveMergeKey(p) || makeTrackedSignature(p)).filter(Boolean));
active.sort((a, b) => {
const ak = makeTrackerActiveMergeKey(a) || makeTrackedSignature(a);
const bk = makeTrackerActiveMergeKey(b) || makeTrackedSignature(b);
const ap = protectedKeys.has(ak) ? 1 : 0;
const bp = protectedKeys.has(bk) ? 1 : 0;
if (ap !== bp) return bp - ap;
return getTrackerPickStamp(b) - getTrackerPickStamp(a);
});
const _split = bbSplitActive(active);
bbArchiveActiveOverflow(_split.over, g_trackerState);
g_trackerState.activePicks = _split.keep;
const _repairArchiveRetention = bbTrackerRetainArchive(g_trackerState.archivedPicks || archived, g_trackerState.lifetimeLedger, {
age: false,
deleted: g_trackerState.deletedSignatures
});
g_trackerState.archivedPicks = _repairArchiveRetention.kept;
g_trackerState.lifetimeLedger = _repairArchiveRetention.ledger;
g_trackerState.updatedAt = (new Date).toISOString();
rebuildTrackerStats();
keys = getPersistedTrackerCoverageKeys(g_trackerState);
}
const stillMissing = expected.filter(p => {
const k = makeTrackerActiveMergeKey(p) || makeTrackedSignature(p);
return k && !keys.has(k);
});
engineDebug("tracker persistence coverage repair", {
expected: expected.length,
repaired: missing.length - stillMissing.length,
persisted: expected.length - stillMissing.length,
missing: stillMissing.map(p => makeTrackerActiveMergeKey(p) || makeTrackedSignature(p)),
blockedByDeletion: blocked.map(p => makeTrackerActiveMergeKey(p) || makeTrackedSignature(p))
});
return {
repaired: missing.length - stillMissing.length,
missing: stillMissing,
blocked: blocked
};
}
