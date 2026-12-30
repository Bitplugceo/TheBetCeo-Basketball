/* PART of index.html. */
async function loadTrackerStateFromLocal() {
try {
const keys = getTrackerLocalStateCandidateKeys();
const candidates = [];
/* Design: a read that fails is not an empty storage. It is tried twice; when both fail, nothing is purged and the next save first joins what the storage holds. */
let _readFailed = false;
const _read = k => _bbIdbTx("readonly", store => store.get(k), 4e3);
const _raws = await Promise.all(keys.map(k => _read(k).catch(() => _read(k)).catch(() => {
_readFailed = true;
})));
g_trackerReadUnsure = _readFailed;
if (!_readFailed) g_trackerDiskSeen = bbTrackerDiskMark(_raws[0]);
for (let _ki = 0; _ki < keys.length; _ki++) {
const key = keys[_ki];
const raw = _raws[_ki];
if (!raw) continue;
let parsed;
try {
parsed = typeof raw === "string" ? JSON.parse(raw) : raw;
} catch (parseErr) {
engineDebug("loadTrackerStateFromLocal: corrupt key skipped", {
key: key,
error: parseErr.message
});
continue;
}
if (!parsed || typeof parsed !== "object") continue;
candidates.push({
key: key,
state: parsed
});
}
/* Design: picks that went to the small storage while the main one was down are taken over. */
keys.forEach(k => {
try {
const kept = JSON.parse(localStorage.getItem(k) || "null");
if (kept && typeof kept === "object") candidates.push({ key: k + "#ls", state: kept });
} catch (_l) {}
});
if (!candidates.length) return null;
const deletedUnion = unionDeletedSignaturesAcrossCandidates(candidates.map(c => c.state));
let best = null;
for (const c of candidates) {
const cleaned = stripDeletedFromCandidate(c.state, deletedUnion);
if (!best || isBetterTrackerStateCandidate(cleaned, best.state)) {
best = {
key: c.key,
state: cleaned
};
}
}
let _trackerMerged = false;
if (best && best.state && typeof best.state === "object") {
const _pickKey = p => String(typeof makeTrackerActiveMergeKey === "function" && makeTrackerActiveMergeKey(p || {}) || p && p.signature || (typeof makeTrackedSignature === "function" ? makeTrackedSignature(p || {}) : ""));
const _seen = new Map;
[ "activePicks", "archivedPicks" ].forEach(l => {
const arr = Array.isArray(best.state[l]) ? best.state[l] : [];
if (!Array.isArray(best.state[l])) best.state[l] = arr;
arr.forEach((p, index) => {
const k = _pickKey(p);
if (k && !_seen.has(k)) _seen.set(k, {
bucket: l,
index: index
});
});
});
candidates.forEach(c => {
if (c.key === best.key) return;
const st = stripDeletedFromCandidate(c.state, deletedUnion);
[ "activePicks", "archivedPicks" ].forEach(l => (Array.isArray(st && st[l]) ? st[l] : []).forEach(p => {
const k = _pickKey(p);
if (!k) return;
const prior = _seen.get(k);
if (!prior) {
if (!Array.isArray(best.state[l])) best.state[l] = [];
const index = best.state[l].push(p) - 1;
_seen.set(k, {
bucket: l,
index: index
});
_trackerMerged = true;
return;
}
const target = best.state[prior.bucket][prior.index];
const resolved = typeof resolveTrackedPick === "function" ? resolveTrackedPick(target, p) : target;
if (resolved && JSON.stringify(resolved) !== JSON.stringify(target)) {
best.state[prior.bucket][prior.index] = resolved;
_trackerMerged = true;
}
}));
});
if (typeof reconcileTrackerBucketConflicts === "function") {
const reconciled = reconcileTrackerBucketConflicts(Array.isArray(best.state.activePicks) ? best.state.activePicks : [], Array.isArray(best.state.archivedPicks) ? best.state.archivedPicks : []);
best.state.activePicks = reconciled.activePicks;
best.state.archivedPicks = reconciled.archivedPicks;
}
stripDeletedFromCandidate(best.state, deletedUnion);
let _ledgerAcc = best.state.lifetimeLedger;
candidates.forEach(c => {
if (c.key !== best.key && c.state && c.state.lifetimeLedger) _ledgerAcc = bbTrackerLedgerMerge(_ledgerAcc, c.state.lifetimeLedger);
});
if (_ledgerAcc) best.state.lifetimeLedger = bbTrackerLedgerPurgeDeleted(_ledgerAcc, deletedUnion);
}
const canonicalKey = getTrackerLocalStateStableKey();
let _canonOk = true;
if (best && canonicalKey && !g_trackerReadUnsure && (best.key !== canonicalKey || _trackerMerged || candidates.length > 1)) {
try {
const _text = JSON.stringify(best.state);
_canonOk = await writeAsyncStorage(canonicalKey, _text) === _text;
if (_canonOk) g_trackerDiskSeen = bbTrackerDiskMark(_text);
} catch (_cw) {
_canonOk = false;
}
}
if (_canonOk && !g_trackerReadUnsure && !g_zombiePurgeRanThisSession) {
g_zombiePurgeRanThisSession = true;
purgeZombieTrackerStorageKeys(canonicalKey).catch(() => {});
}
return best ? best.state : null;
} catch (err) {
engineDebug("WATCHDOG: Local load failed, using empty state", err);
return null;
}
}
function bbStartTrackerHydrationBackground() {
if (window.__bbTrackerHydrationPromise) return window.__bbTrackerHydrationPromise;
const start = () => Promise.resolve().then(() => loadTrackerStateFromLocal()).then(state => {
if (state) {
window.__bbTrackerHydratedState = state;
window.__bbTrackerHydrationVersion = Number(window.__bbTrackerHydrationVersion || 0) + 1;
}
return state || null;
}).catch(err => {
engineDebug("background tracker hydration unavailable", String(err && err.message || err));
return null;
});
window.__bbTrackerHydrationPromise = new Promise(resolve => {
const run = () => start().then(resolve);
if (typeof window.requestIdleCallback === "function") window.requestIdleCallback(run, {
timeout: 1200
}); else setTimeout(run, 150);
});
return window.__bbTrackerHydrationPromise;
}
if (typeof window !== "undefined") bbStartTrackerHydrationBackground();
let g_trackerSavedSig = "", g_trackerPushedSig = "", g_bbFullSaveAt = 0;
function bbTrackerStateCopy(st) {
return { ...st, activePicks: (st.activePicks || []).slice(), archivedPicks: (st.archivedPicks || []).slice(), deletedSignatures: (st.deletedSignatures || []).slice() };
}
/* what this tab last read or wrote in the storage */
let g_trackerDiskSeen = null;
const bbTrackerDiskMark = text => typeof text === "string" && text ? text.length + "|" + bbTrackerHash53(text) : "";
const bbTrackerDiskMarkSoon = async text => typeof text === "string" && text ? text.length + "|" + await bbTrackerHash53Soon(text) : "";
async function bbTrackerJoinOtherTab() {
const key = getTrackerLocalStateStableKey();
if (!key || g_trackerDiskSeen === null) return;
const text = await readAsyncStorage(key);
const mark = await bbTrackerDiskMarkSoon(text);
if (!mark || mark === g_trackerDiskSeen) return;
let other = null;
try { other = JSON.parse(text); } catch (_e) { return; }
if (!other || typeof other !== "object") return;
AppState.tracker.state = normalizeTrackerState(mergeTrackerStates(AppState.tracker.state, other));
g_trackerDiskSeen = mark;
g_trackerSavedSig = "";
}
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
async function saveTrackerStateToLocal() {
if (g_trackerLocalSaveQueued) return g_trackerLocalSaveQueued;
const task = g_trackerLocalSaveChain.then(() => {
g_trackerLocalSaveQueued = null;
return _saveTrackerStateToLocalUnsafe();
});
g_trackerLocalSaveQueued = task;
g_trackerLocalSaveChain = task.catch(() => {});
return task;
}
