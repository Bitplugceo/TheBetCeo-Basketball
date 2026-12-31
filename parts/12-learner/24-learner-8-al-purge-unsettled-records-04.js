/* PART of index.html. Inside installBBAutonomousLearner, piece 8 of 26. */
function bbALRefreshSizeEstimate() {
if (!bbALSizeEstimateDirty) return;
try {
const next = new Map;
let total = 0;
g_bbAL.batches.forEach(b => {
if (!b || !b.id) return;
const estimate = Math.max(1024, bbALEstimateBatchBytes(b));
b.__bbALApproxBytes = estimate;
next.set(b.id, estimate);
total += estimate;
});
bbALApproxBytesById = next;
g_bbAL.storageBytesEstimate = total;
bbALSizeEstimateDirty = false;
} catch (_e) {
g_bbAL.storageBytesEstimate = 0;
}
}
function bbALUpdateBatchSizeEstimate(batch) {
/* Design: the size of all records is measured when the page that shows it is opened, not at every save. */
if (bbALSizeEstimateDirty || !batch || !batch.id) return;
const oldBytes = Number(bbALApproxBytesById.get(batch.id)) || 0;
const nextBytes = bbALEstimateBatchBytes(batch);
batch.__bbALApproxBytes = nextBytes;
bbALApproxBytesById.set(batch.id, nextBytes);
g_bbAL.storageBytesEstimate = Math.max(0, Number(g_bbAL.storageBytesEstimate) - oldBytes + nextBytes);
}
function bbALNotify() {
window.__bbLegacyLedgerRevision = (Number(window.__bbLegacyLedgerRevision) || 0) + 1;
bbALInvalidateCaches(false);
if (typeof renderConfigsPanel === "function" && typeof isTrackerConfigsView === "function" && isTrackerConfigsView()) {
try {
renderConfigsPanel();
} catch (_e) {}
}
}
