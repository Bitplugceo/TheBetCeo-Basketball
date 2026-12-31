/* PART of index.html. */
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
