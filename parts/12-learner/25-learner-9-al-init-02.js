/* PART of index.html. Inside installBBAutonomousLearner, piece 9 of 26. */
const br = tx.objectStore("batches").openCursor();
let metaDone = false, batchesDone = false, readFailed = false, metaVal = null, batchesVal = [];
const done = function() {
if (!metaDone || !batchesDone) return;
if (readFailed) {
g_bbAL.dbStatus = "IndexedDB read failed; keeping previous in-memory state";
g_bbAL.lastNotice = g_bbAL.lastNotice || "Ledger read failed; previous in-memory state kept.";
bbALUnread++;
bbALNotify();
resolve(false);
/* what stands in the storage is kept; it is read again by itself */
if (bbALUnread < 6) setTimeout(function () {
const db = bbALDB; bbALDB = null; try { if (db) { db.onclose = null; db.close(); } } catch (_e) {}
bbALInitPromise = null; bbALInit();
}, 3000 * bbALUnread);
return;
}
bbALUnread = 0;
if (metaVal) bbALMergeMeta(metaVal);
g_bbAL.batches = (Array.isArray(batchesVal) ? batchesVal : []).filter(b => b && b.id && !bbALGone.has(String(b.id)));
try {
if (typeof window.bbRegradeLearnerBatches === "function") {
const _rg = window.bbRegradeLearnerBatches(g_bbAL.batches);
const _changed = new Set(_rg.changedBatchIds || []);
g_bbAL.batches.forEach(b => { if (_changed.has(String(b.id))) bbALSaveBatch(b); });
}
} catch (_rgErr) {}
if (bbALGone.size) try { const gone = Array.from(bbALGone), t = bbALDB.transaction([ "batches" ], "readwrite"), s = t.objectStore("batches"); gone.forEach(id => s.delete(id)); t.oncomplete = () => { gone.forEach(id => bbALGone.delete(id)); bbALGoneSave(); }; } catch (_g) {}
setTimeout(bbALCompactFlush, 20000);
bbALInvalidateCaches(true);
bbALMarkSizeEstimateDirty();
bbALPendingWrites.splice(0).forEach(b => {
const ix = g_bbAL.batches.findIndex(x => x.id === b.id);
if (ix >= 0) g_bbAL.batches[ix] = b; else g_bbAL.batches.push(b);
bbALPutBatch(b);
});
try {
const key = "BB_AUTONOMOUS_LEARNER_FALLBACK_BATCHES", left = JSON.parse(localStorage.getItem(key) || "[]");
if (Array.isArray(left) && left.length)
Promise.all(left.filter(b => b && b.id && !bbALGone.has(String(b.id)) && !g_bbAL.batches.some(x => x.id === b.id)).map(b => {
g_bbAL.batches.push(b);
return bbALPutBatch(b);
})).then(done => {
if (done.every(x => x !== false)) localStorage.removeItem(key);
});
} catch (_left) {}
g_bbAL.dbStatus = "IndexedDB persistent";
g_bbAL.lastNotice = g_bbAL.lastNotice || "Ledger loaded";
bbALSaveMeta();
bbALNotify();
try {
if (window.bbDurable) setTimeout(function() {
window.bbDurable.syncLedger({
getBatches: function() {
return g_bbAL.batches;
},
add: function(b) {
b = bbALDeviceCopy(b);
g_bbAL.batches.push(b);
bbALPutBatch(b);
},
mergeMeta: function(m) {
bbALMergeMeta(m);
},
finish: function(n) {
bbALInvalidateCaches(true);
bbALMarkSizeEstimateDirty();
g_bbAL.lastNotice = "Recovered " + n + " runs from the durable copy.";
bbALSaveMeta();
bbALNotify();
}
});
}, 1200);
} catch (_ds) {}
try {
setTimeout(function() {
bbALVaultRestore();
}, 2500);
} catch (_vr) {}
resolve(true);
};
mr.onsuccess = function() {
metaVal = mr.result || null;
metaDone = true;
done();
};
mr.onerror = function() {
readFailed = true;
metaDone = true;
done();
};
br.onsuccess = function() {
const cursor = br.result;
if (cursor) {
