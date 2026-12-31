/* PART of index.html. Inside installBBAutonomousLearner, piece 4 of 26. */
setInterval(function() {
try {
if (bbALVaultUser() && (bbALVaultMetaPending || bbALVaultBatchQueue.size || bbALVaultDeleteQueue.length)) bbALVaultFlush();
} catch (_e) {}
}, BB_AL_VAULT_SWEEP_MS);
let bbALVaultRetryTimer = null;
let bbALVaultRetryDelayMs = 0, bbALVaultRetryDueAt = 0;
function bbALVaultScheduleRestore(delayMs) {
const dueAt = Date.now() + Math.max(0, Number(delayMs) || 0);
if (bbALVaultRetryTimer != null) {
if (dueAt >= bbALVaultRetryDueAt) return;
clearTimeout(bbALVaultRetryTimer);
}
bbALVaultRetryDueAt = dueAt;
bbALVaultRetryTimer = setTimeout(function() {
bbALVaultRetryTimer = null;
Promise.resolve(bbALVaultRestore(false)).then(function(ok) {
if (!ok && !document.hidden) {
bbALVaultRetryDelayMs = Math.min(9e5, (bbALVaultRetryDelayMs || 6e4) * 2);
bbALVaultScheduleRestore(bbALVaultRetryDelayMs);
} else if (ok) {
bbALVaultRetryDelayMs = 0;
}
}).catch(function(_e) {});
}, Math.max(0, Number(delayMs) || 0));
}
setInterval(function() {
try {
if (!document.hidden) bbALVaultScheduleRestore(0);
} catch (_e) {}
}, 30 * 60 * 1000);
document.addEventListener("visibilitychange", function() {
try {
if (document.visibilityState === "visible") bbALVaultScheduleRestore(2e3);
} catch (_e) {}
});
let bbALUnread = 0;
function bbALSaveMeta() {
if (bbALUnread) return;
const meta = {
key: "main",
schemaVersion: BB_AL_SCHEMA_VERSION,
mode: g_bbAL.mode,
thresholdMultipliers: g_bbAL.thresholdMultipliers,
models: g_bbAL.models,
changes: (Array.isArray(g_bbAL.changes) ? g_bbAL.changes : []).slice(-BB_AL_MAX_CHANGE_LOG),
canaries: (Array.isArray(g_bbAL.canaries) ? g_bbAL.canaries : []).slice(-200),
lastTrainingAt: g_bbAL.lastTrainingAt,
lastTrainingBatchCount: g_bbAL.lastTrainingBatchCount,
lastTrainingSettledKeys: g_bbAL.lastTrainingSettledKeys,
lastTrainingSummary: g_bbAL.lastTrainingSummary,
lastNotice: g_bbAL.lastNotice,
purgedUnsettled: Number(g_bbAL.purgedUnsettled) || 0,
legacyTrackerImported: g_bbAL.legacyTrackerImported,
legacyShadowImported: g_bbAL.legacyShadowImported,
legacyMigrationStatus: g_bbAL.legacyMigrationStatus,
legacyTrackerScanned: g_bbAL.legacyTrackerScanned,
legacyShadowScanned: g_bbAL.legacyShadowScanned
};
try {
if (window.bbDurable) window.bbDurable.mirrorMeta(meta);
} catch (_dm) {}
if (bbALDB) {
try {
const tx = bbALDB.transaction([ "meta" ], "readwrite");
tx.objectStore("meta").put(meta);
tx.onerror = function() {
g_bbAL.dbStatus = "write warning";
g_bbAL.fallbackWarning = "IndexedDB meta write failed; export a backup.";
};
} catch (e) {
if (e && e.name === "InvalidStateError") bbALDropped(bbALDB);
g_bbAL.fallbackWarning = "Could not persist learner state: " + String(e && e.message || e);
}
} else {
try {
localStorage.setItem("BB_AUTONOMOUS_LEARNER_FALLBACK_META", JSON.stringify(meta));
} catch (_e) {
g_bbAL.fallbackWarning = "Fallback storage is full. Export a backup and clear old site data only after preserving it.";
}
}
try {
bbALVaultQueueMeta(meta);
} catch (_vq) {}
}
