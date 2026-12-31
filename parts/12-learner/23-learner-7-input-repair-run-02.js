/* PART of index.html. Inside installBBAutonomousLearner, piece 7 of 26. */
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
