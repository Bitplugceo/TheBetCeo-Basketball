/* PART of index.html. Inside installBBAutonomousLearner, piece 7 of 26. */
async function bbInputRepairRun(opts) {
opts = opts || {};
const st = bbIRLoadState();
if (st.phase === "running" && !opts.force) return bbInputRepairStatus();
const runState = {
phase: "running",
cursor: 0,
counts: {
batchesScanned: 0,
batchesRepaired: 0,
marketsRepaired: 0,
mismatches: 0,
insufficientGames: 0,
skipped: 0,
rolesRecovered: 0,
kickoffsRecovered: 0,
complete10: 0,
partial: 0,
periodUnavailable: 0,
ambiguousIdentity: 0
},
version: BB_INPUT_REPAIR_VERSION,
startedAt: new Date().toISOString(),
finishedAt: null,
failedBatchIds: Array.isArray(st.failedBatchIds) ? st.failedBatchIds.slice() : [],
lastError: null
};
const unsaved = new Set(runState.failedBatchIds.map(String));
bbIRPersistState(runState);
window.__bbInputRepairRunning = true;
try {
const auditOnly = opts.auditOnly === true;
const idx = bbIRBuildGameIndex();
const F = typeof loadFacts === "function" ? loadFacts() : null;
const fx = bbIRBuildFactsIndex(F);
const batches = auditOnly ? JSON.parse(JSON.stringify(g_bbAL.batches || [])) : (g_bbAL.batches || []).slice();
const CHUNK = 25;
for (let i = 0; i < batches.length; i += CHUNK) {
const dirty = [];
for (let j = i; j < Math.min(i + CHUNK, batches.length); j++) {
const batch = batches[j];
runState.counts.batchesScanned++;
if (!batch || batch.compact || !Array.isArray(batch.markets)) continue;
let batchDirty = false;
try {
if (bbIRRecoverProvenance(batch, F, runState.counts)) batchDirty = true;
} catch (_provErr) {}
batch.markets.forEach(m => {
try {
const r = bbIRRepairMarket(batch, m, idx, runState.counts, fx);
if (r === "REPAIRED") {
batchDirty = true;
} else if (r !== "REPAIRED" && r !== "ALREADY") runState.counts.skipped++;
} catch (_mErr) {
runState.counts.skipped++;
}
});
if ((batchDirty || unsaved.has(String(batch.id))) && !auditOnly) dirty.push(batch);
}
if (dirty.length) {
{
const save = bbIRSaver(unsaved, runState), bbALSaveBatch = save; /* one failure does not stop the others */
for (const b of dirty) if (await bbALSaveBatch(b)) runState.counts.batchesRepaired++; else runState.counts.saveFailed = (runState.counts.saveFailed || 0) + 1;
}
runState.failedBatchIds = Array.from(unsaved).slice(-2000);
}
runState.cursor = Math.min(i + CHUNK, batches.length);
bbIRPersistState(runState);
await new Promise(resolve => setTimeout(resolve, 0));
}
runState.phase = auditOnly ? "AUDITED" : runState.counts.saveFailed || runState.lastError ? "SAVE_FAILED" : "DONE";
runState.batchesAtDone = batches.length;
runState.newestAtDone = batches.reduce((m, b) => Math.max(m, Number(b && b.capturedAtMs) || 0), 0);
runState.finishedAt = new Date().toISOString();
bbIRPersistState(runState);
window.__bbInputRepairRunning = false;
if (!auditOnly) {
try {
if (typeof window.renderConfigsPanel === "function") window.renderConfigsPanel();
} catch (_e3) {}
}
} catch (broken) {
runState.phase = "SAVE_FAILED";
runState.lastError = String(broken && broken.message || broken);
bbIRPersistState(runState);
} finally {
window.__bbInputRepairRunning = false;
}
return bbInputRepairStatus();
}
window.bbInputRepair = {
run: bbInputRepairRun,
status: bbInputRepairStatus,
reset: () => {
try {
localStorage.removeItem(BB_INPUT_REPAIR_STATE_KEY);
} catch (_e) {}
},
};
try {
if (!window.__bbInputRepairAutoTimer) {
let bbIRLastCount = -1, bbIRStable = 0, bbIRLastRemoteSweepAt = 0;
window.__bbInputRepairAutoTimer = setInterval(() => {
try {
if (document.hidden || typeof window.bbBgOk === "function" && !window.bbBgOk()) return;
const st = bbIRLoadState();
const n = (g_bbAL.batches || []).length;
const nowMs = Date.now();
if (st.phase === "running") {
if (nowMs - Number(st.lastPersistAt || 0) > 3 * 60 * 1000) bbInputRepairRun({ force: true });
return;
}
if (nowMs - bbIRLastRemoteSweepAt >= 10 * 60 * 1000) {
bbIRLastRemoteSweepAt = nowMs;
try { bbIRPullTwins(); } catch (_twE) {}
try { if (typeof bbSettlePull === "function") bbSettlePull(); } catch (_spE) {}
}
if (st.phase === "DONE" && Number(st.version) >= BB_INPUT_REPAIR_VERSION) {
const doneN = Number(st.batchesAtDone || 0);
const newer = st.newestAtDone ? (g_bbAL.batches || []).filter(b => b && Number(b.capturedAtMs) > st.newestAtDone).length : 0;
if (n <= doneN + 25 && newer <= 25) return;
}
if (n < 20) return;
if (n === bbIRLastCount) bbIRStable++; else {
bbIRStable = 0;
bbIRLastCount = n;
}
if (bbIRStable >= 2) {
bbIRStable = 0;
bbInputRepairRun({});
}
} catch (_e) {}
}, 60000);
}
} catch (_autoErr) {}
async function bbALDeleteBatches(ids) {
const set = new Set((ids || []).filter(Boolean).map(String));
if (!set.size) return 0;
let mirrorDelete = null;
try {
if (window.bbDurable) mirrorDelete = window.bbDurable.deleteBatches(Array.from(set));
} catch (_md) {}
for (let i = g_bbAL.batches.length - 1; i >= 0; i--) if (g_bbAL.batches[i] && set.has(String(g_bbAL.batches[i].id))) g_bbAL.batches.splice(i, 1);
try {
for (let i = bbALPutQueue.length - 1; i >= 0; i--) if (bbALPutQueue[i] && bbALPutQueue[i].batch && set.has(String(bbALPutQueue[i].batch.id))) {
try {
bbALPutQueue[i].resolve(false);
} catch (_r) {}
bbALPutQueue.splice(i, 1);
}
} catch (_q) {}
try {
for (let i = bbALPendingWrites.length - 1; i >= 0; i--) if (bbALPendingWrites[i] && set.has(String(bbALPendingWrites[i].id))) bbALPendingWrites.splice(i, 1);
} catch (_p) {}
try {
set.forEach(id => bbALFallbackBatchWriteQueue.delete(id));
} catch (_f) {}
let stored = true;
const list = Array.from(set);
list.forEach(id => { bbALLost.delete(id); if (!bbALDB) bbALGone.add(String(id)); });
try { localStorage.setItem("BB_AL_GONE_V1", JSON.stringify(Array.from(bbALGone))); } catch (_g) {}
if (bbALDB) {
const del = () => new Promise(resolve => {
const db = bbALDB;
if (!db) {
resolve(false);
return;
}
let i = 0;
const next = () => {
if (i >= list.length) {
resolve(true);
return;
}
const part = list.slice(i, i + 200);
i += 200;
try {
const tx = db.transaction([ "batches" ], "readwrite"), store = tx.objectStore("batches");
part.forEach(id => store.delete(id));
/* a deletion the storage refused is remembered for the next save */
tx.oncomplete = next;
tx.onerror = tx.onabort = function() {
list.forEach(id => bbALGone.add(String(id))); try { localStorage.setItem("BB_AL_GONE_V1", JSON.stringify(Array.from(bbALGone))); } catch (_g) {}
resolve(false);
};
} catch (_e) {
list.forEach(id => bbALGone.add(String(id))); try { localStorage.setItem("BB_AL_GONE_V1", JSON.stringify(Array.from(bbALGone))); } catch (_g) {}
bbALDropped(db);
resolve(false);
}
};
next();
});
bbALWriteChain = bbALWriteChain.then(del, del);
stored = await bbALWriteChain !== false;
if (stored && list.some(id => bbALGone.has(id))) {
list.forEach(id => bbALGone.delete(id));
try { localStorage.setItem("BB_AL_GONE_V1", JSON.stringify(Array.from(bbALGone))); } catch (_g) {}
}
}
try {
const key = "BB_AUTONOMOUS_LEARNER_FALLBACK_BATCHES", rows = JSON.parse(localStorage.getItem(key) || "[]");
if (Array.isArray(rows) && rows.length) localStorage.setItem(key, JSON.stringify(rows.filter(r => r && !set.has(String(r.id)))));
} catch (_ls) {}
try {
if (mirrorDelete) await mirrorDelete;
if (window.bbDurable) await window.bbDurable.flush();
} catch (_d) {}
bbALInvalidateCaches(true);
bbALMarkSizeEstimateDirty();
try {
bbALVaultQueueDelete(list);
} catch (_vd) {}
return stored ? set.size : 0;
}
function bbALRowHasNoLine(m) {
if (!m || typeof m !== "object") return false;
const real = v => (typeof v === "number" || typeof v === "string" && v.trim() !== "") && Number.isFinite(Number(v));
if (real(m.line)) return false;
if (m.forecastOnly === true || real(m.projection)) return false;
const pick = String(m.pick || "").trim().toUpperCase();
return pick === "NO PLAY" || pick === "NAN";
}
async function bbALPurgeNoLineRecords() {
const doomed = [];
let dropped = 0, trimmed = 0, unsaved = false;
const cut = [];
(Array.isArray(g_bbAL.batches) ? g_bbAL.batches : []).forEach(b => {
if (!b || !Array.isArray(b.markets) || !b.markets.length) return;
const keep = b.markets.filter(m => {
if (!bbALRowHasNoLine(m)) return true;
if (m.result) return true;
return false;
});
if (keep.length === b.markets.length) return;
dropped += b.markets.length - keep.length;
if (!keep.length) {
doomed.push(String(b.id || ""));
return;
}
b.markets = keep;
try { bbALRecomputeBatch(b); } catch (_rE) {}
cut.push(b);
});
for (const b of cut) try { if (await bbALSaveBatch(b) === false) unsaved = true; else trimmed++; } catch (_sE) { unsaved = true; }
let deleted = 0;
const delIds = doomed.filter(Boolean);
if (delIds.length) {
try { deleted = await bbALDeleteBatches(delIds) || 0; } catch (_dE) { deleted = 0; }
}
const failed = unsaved || delIds.length !== doomed.length || delIds.length > 0 && !deleted;
if (dropped) {
if (!failed) g_bbAL.lastNotice = "No-line purge: permanently deleted " + dropped + " market record(s) that had no bookmaker line (" + trimmed + " run(s) trimmed, " + deleted + " run(s) removed entirely). They are never saved again.";
bbALInvalidateCaches(true);
bbALSaveMeta();
bbALNotify();
try { if (typeof engineDebug === "function") engineDebug("BBAL: no-line purge", {
dropped: dropped,
trimmed: trimmed,
deleted: deleted
}); } catch (_lE) {}
}
return {
failed: failed,
dropped: dropped,
trimmed: trimmed,
deleted: deleted
};
}
window.bbALPurgeNoLineRecords = bbALPurgeNoLineRecords;
(function() {
try {
const KEY = "BB_AL_NOLINE_PURGE_DONE_V1";
let tries = 0;
const attempt = function() {
try {
tries++;
if (localStorage.getItem(KEY) === "1") return;
if ((typeof bbALVaultUser !== "function" || !bbALVaultUser()) && tries < 6) {
setTimeout(attempt, 5 * 60 * 1000);
return;
}
Promise.resolve(bbALPurgeNoLineRecords()).then(function(r) {
if (r && r.failed) throw new Error("not all deleted");
try {
localStorage.setItem(KEY, "1");
} catch (_sE) {}
}).catch(function() {
setTimeout(attempt, 15 * 60 * 1000);
});
} catch (_e) {}
};
setTimeout(attempt, 2 * 60 * 1000);
} catch (_e) {}
})();
