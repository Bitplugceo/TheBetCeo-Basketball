/* PART of index.html. Inside installBBAutonomousLearner, piece 9 of 26. */
const _small = bbALDeviceCopy(cursor.value);
if (_small !== cursor.value) bbALCompactRewrite.push(_small.id);
batchesVal.push(_small);
cursor.continue();
} else {
batchesDone = true;
done();
}
};
br.onerror = function() {
readFailed = true;
batchesDone = true;
done();
};
} catch (_e) {
g_bbAL.dbStatus = "IndexedDB open / read warning";
resolve(false);
}
};
});
_assigned = true;
if (_noCache && bbALInitGen === myGen) {
const _failed = bbALInitPromise;
bbALInitPromise = null;
return _failed;
}
return bbALInitPromise;
}
function bbALMergeMeta(meta) {
if (!meta || typeof meta !== "object") return;
if ([ "GUARD", "LEARN", "OFF" ].includes(String(meta.mode || "").toUpperCase())) g_bbAL.mode = String(meta.mode).toUpperCase();
g_bbAL.thresholdMultipliers = Object.assign({}, BB_AL_HARDCODED_DEFAULTS.thresholdMultipliers || {}, meta.thresholdMultipliers || {});
g_bbAL.models = Object.assign({}, BB_AL_HARDCODED_DEFAULTS.projectionModels || {}, meta.models || {});
if (Array.isArray(meta.changes)) g_bbAL.changes = meta.changes.slice(-BB_AL_MAX_CHANGE_LOG);
if (Array.isArray(meta.canaries)) g_bbAL.canaries = meta.canaries.slice(-200);
g_bbAL.lastTrainingAt = meta.lastTrainingAt || null;
g_bbAL.lastTrainingBatchCount = Number(meta.lastTrainingBatchCount) || 0;
g_bbAL.lastTrainingSettledKeys = Number(meta.lastTrainingSettledKeys) || 0;
g_bbAL.lastTrainingSummary = meta.lastTrainingSummary || {};
g_bbAL.lastNotice = meta.lastNotice || g_bbAL.lastNotice;
g_bbAL.purgedUnsettled = Math.max(Number(g_bbAL.purgedUnsettled) || 0, Number(meta.purgedUnsettled) || 0);
g_bbAL.legacyTrackerImported = Number(meta.legacyTrackerImported) || 0;
g_bbAL.legacyShadowImported = Number(meta.legacyShadowImported) || 0;
g_bbAL.legacyMigrationStatus = meta.legacyMigrationStatus || "NOT STARTED";
g_bbAL.legacyTrackerScanned = !!meta.legacyTrackerScanned;
g_bbAL.legacyShadowScanned = !!meta.legacyShadowScanned;
}
function bbALAddBatch(batch) {
if (!batch || !batch.id) return false;
if (!(Number(batch.eventDateMs) > 0) && !(Array.isArray(batch.markets) ? batch.markets : []).some(m => m && m.result)) return false;
const ix = g_bbAL.batches.findIndex(b => b && b.id === batch.id);
if (ix >= 0) {
const prior = g_bbAL.batches[ix];
if (!batch.originalPredictionSnapshot && prior && prior.originalPredictionSnapshot) {
batch.originalPredictionSnapshot = prior.originalPredictionSnapshot;
batch.originalPredictionIntegrity = prior.originalPredictionIntegrity || "VERIFIED";
}
bbALSealOriginalPredictionSnapshot(batch, false);
g_bbAL.batches[ix] = batch;
} else {
bbALSealOriginalPredictionSnapshot(batch, false);
g_bbAL.batches.push(batch);
}
bbALInvalidateCaches(true);
bbALUpdateBatchSizeEstimate(batch);
if (!bbALDB && g_bbAL.dbStatus === "opening") bbALPendingWrites.push(batch); else bbALSaveBatch(batch);
return true;
}
function bbALGetLegacyTrackerState() {
try {
if (typeof AppState !== "undefined" && AppState && AppState.tracker && AppState.tracker.state) return AppState.tracker.state;
} catch (_e) {}
try {
if (window.AppState && window.AppState.tracker && window.AppState.tracker.state) return window.AppState.tracker.state;
} catch (_e) {}
try {
if (typeof g_trackerState !== "undefined" && g_trackerState) return g_trackerState;
} catch (_e) {}
try {
if (window.g_trackerState) return window.g_trackerState;
} catch (_e) {}
return null;
}
