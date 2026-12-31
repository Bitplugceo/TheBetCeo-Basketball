/* PART of index.html. */
async function _saveTrackerStateToLocalUnsafe() {
try {
if (g_trackerReadUnsure) {
const onDisk = await loadTrackerStateFromLocal();
if (onDisk) AppState.tracker.state = normalizeTrackerState(mergeTrackerStates(AppState.tracker.state, onDisk));
if (g_trackerReadUnsure) throw new Error("Local storage could not be read; the picks are kept and saved with the next try.");
}
const _breath = async () => { if (window.bbBreath) await window.bbBreath(); };
await bbTrackerJoinOtherTab();
await _breath();
/* Design: picks that are just as they were at the last full save are not sorted, counted and written again; every five minutes they are. */
if (g_trackerSavedSig && Date.now() - g_bbFullSaveAt < 3e5 && Date.now() >= g_bbFullSaveAt) {
const _now = await bbTrackerText(AppState.tracker.state);
if (g_trackerSavedSig === getTrackerLocalStateStableKey() + "|" + _now.length + "|" + await bbTrackerHash53Soon(_now)) return true;
await _breath();
}
const reconciled = reconcileTrackerBucketConflicts(AppState.tracker.state.activePicks, AppState.tracker.state.archivedPicks);
AppState.tracker.state.activePicks = reconciled.activePicks;
AppState.tracker.state.archivedPicks = reconciled.archivedPicks;
await _breath();
rebuildTrackerStats();
await _breath();
const _vId = AppState.tracker.state.vId || 1, _stamp = AppState.tracker.state.updatedAt || null;
const _body = await bbTrackerText(AppState.tracker.state);
await _breath();
const primaryKey = getTrackerLocalStateStableKey();
if (!primaryKey) {
throw new Error("Local storage write completely failed (no valid storage key).");
}
/* Design: An unchanged tracker is not written again. */
const _sig = primaryKey + "|" + _body.length + "|" + await bbTrackerHash53Soon(_body);
g_bbFullSaveAt = Date.now();
if (g_trackerSavedSig === _sig) return true;
const payload = _body.slice(0, -1) + ',"vId":' + JSON.stringify(_vId) + ',"updatedAt":' + JSON.stringify(_stamp) + "}";
g_trackerSavedSig = "";
const writeResult = await writeAsyncStorage(primaryKey, payload);
if (writeResult !== false && writeResult !== payload) throw new Error("Only a reduced copy could be stored.");
if (writeResult === false) {
throw new Error("Local storage write completely failed (Quota Exceeded or Blocked).");
}
const _sameJson = (a, b) => {
try {
return JSON.stringify(JSON.parse(a)) === JSON.stringify(JSON.parse(b));
} catch (_j) {
return false;
}
};
let _verified = false;
let _sawStoredBytes = false;
for (let _try = 0; _try < 3 && !_verified; _try++) {
if (_try) await new Promise(r => setTimeout(r, 500 * _try));
const stored = await readAsyncStorage(primaryKey);
const storedPayload = typeof stored === "string" ? stored : stored === undefined || stored === null ? "" : JSON.stringify(stored);
if (storedPayload) {
_sawStoredBytes = true;
if (storedPayload === writeResult || storedPayload === payload || _sameJson(storedPayload, writeResult) || _sameJson(storedPayload, payload)) _verified = true;
}
}
if (!_verified) {
if (_sawStoredBytes) {
throw new Error("Tracker persistence verification failed: read-back differs from the representation committed by storage.");
}
engineDebug("tracker save read-back inconclusive — storage read unavailable after a committed write; treating as saved");
try {
if (typeof reportSoftFailure === "function") reportSoftFailure("tracker-verify-inconclusive", new Error("storage read-back unavailable"));
} catch (_rsfE) {}
}
try {
if (_verified) g_trackerSavedSig = _sig;
g_trackerDiskSeen = await bbTrackerDiskMarkSoon(payload);
const _rb = document.getElementById("runBtn");
if (_rb && _rb.style.outline) {
_rb.style.outline = "";
_rb.title = "";
}
} catch (_o) {}
try { storageAlarmSolved(); } catch (_al) {}
return true;
} catch (err) {
console.error("[BB Engine] saveTrackerStateToLocal async failed", err);
engineDebug("CRITICAL: Local storage failed. Data loss imminent.", String(err));
triggerGlobalEngineAlert("STORAGE FAILURE: Tracker data was not verified as saved. Ensure Private Browsing is off and storage is not full.");
const runBtn = document.getElementById("runBtn");
if (runBtn && !(window.__bbFetchBusy > 0)) {
runBtn.title = "⚠ Storage verification failed — data was not confirmed saved";
runBtn.style.outline = "2px solid #d91f26";
}
throw err;
}
}
let g_trackerLocalSaveQueued = null;
