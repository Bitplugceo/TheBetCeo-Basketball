/* PART of index.html. Inside installBBAutonomousLearner, piece 5 of 26. */
function bbALPutBatch(batch) {
if (!batch || !batch.id) return Promise.resolve(false);
try {
if (typeof window.bbRegradeLearnerBatches === "function") {
const _rg = window.bbRegradeLearnerBatches([ batch ]);
if (_rg.changed > 0 && typeof bbALVaultQueueBatch === "function") bbALVaultQueueBatch(batch);
}
} catch (_rgErr) {}
bbALSealOriginalPredictionSnapshot(batch, false);
if (batch.__bbALApproxBytes) { if (!bbALSizeEstimateDirty && bbALApproxBytesById.has(batch.id)) bbALUpdateBatchSizeEstimate(batch); else delete batch.__bbALApproxBytes; } /* it changed, so its size is measured again */
try {
if (window.bbDurable) window.bbDurable.mirrorBatch(batch);
} catch (_dm) {}
if (bbALDB) {
return new Promise(resolve => {
bbALPutQueue.push({
batch: batch,
resolve: resolve
});
if (bbALPutScheduled) return;
bbALPutScheduled = true;
const run = () => {
const items = bbALPutQueue.splice(0, 100);
if (!items.length) {
bbALPutScheduled = false;
return Promise.resolve();
}
return new Promise(done => {
const db = bbALDB;
const fin = ok => {
if (fin.__done) return;
fin.__done = true;
if (!ok) {
items.forEach(i => {
bbALLost.add(i.batch.id);
try {
bbALFallbackBatchWriteQueue.delete(i.batch.id);
bbALFallbackBatchWriteQueue.set(i.batch.id, i.batch);
} catch (_q) {}
});
try {
if (bbALFallbackBatchWriteTimer == null) bbALFallbackBatchWriteTimer = setTimeout(bbALFlushFallbackBatchWrites, 80);
} catch (_t) {}
}
items.forEach(i => i.resolve(ok));
done();
};
if (!db) {
fin(false);
return;
}
try {
const tx = db.transaction([ "batches" ], "readwrite"), store = tx.objectStore("batches");
items.forEach(i => store.put(i.batch));
tx.oncomplete = function() {
fin(true);
};
tx.onerror = function() {
g_bbAL.fallbackWarning = "A batch could not be saved to IndexedDB; queued in the localStorage fallback. Export the learner data soon.";
fin(false);
};
tx.onabort = function() {
fin(false);
};
} catch (_e) {
fin(false);
if (_e && _e.name === "InvalidStateError") bbALDropped(db);
}
}).then(() => {
if (bbALPutQueue.length) return run();
bbALPutScheduled = false;
});
};
bbALWriteChain = bbALWriteChain.then(run, run);
});
}
bbALLost.add(batch.id);
return new Promise(resolve => {
bbALFallbackBatchWriteQueue.delete(batch.id);
bbALFallbackBatchWriteQueue.set(batch.id, batch);
bbALFallbackBatchWriteResolvers.push(resolve);
if (bbALFallbackBatchWriteTimer == null) bbALFallbackBatchWriteTimer = setTimeout(bbALFlushFallbackBatchWrites, 80);
});
}
function bbALSaveBatch(batch) {
try {
bbALVaultQueueBatch(batch);
} catch (_vq) {}
return bbALPutBatch(batch);
}
function bbALRecomputeBatch(batch) {
batch.markets = (Array.isArray(batch.markets) ? batch.markets : []).filter((m) => m && typeof m === "object");
batch.settledMarketCount = batch.markets.filter(m => !!m.result).length;
batch.trainingEligibleCount = batch.markets.filter(m => bbALRecordPregameEligible(batch, m) && m.actualValue != null).length;
batch.status = !batch.markets.length ? "NO MARKETS" : batch.markets.every(m => !!m.result || !!m.settlementNote) ? "SETTLED / REVIEWED" : batch.settledMarketCount ? "PARTLY SETTLED" : "PENDING";
}
const BB_INPUT_REPAIR_VERSION = 5;
const BB_INPUT_REPAIR_STATE_KEY = "BB_INPUT_REPAIR_STATE_V1";
const BB_INPUT_REPAIR_TOLERANCE_PTS = 1;
const BB_INPUT_REPAIR_MIN_GAMES = 1;
const BB_INPUT_REPAIR_WINDOW = 5;
const BB_INPUT_REPAIR_COMPLETION_BOUND_MS = 3.5 * 3600 * 1000;
const BB_INPUT_REPAIR_MARKETS = [ "ft", "h1", "team_a", "team_b", "h1_team_a", "h1_team_b", "winner", "handicap" ];
