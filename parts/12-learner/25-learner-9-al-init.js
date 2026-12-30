/* PART of index.html. Inside installBBAutonomousLearner, piece 9 of 26. */
function bbALInit() {
if (bbALInitPromise) return bbALInitPromise;
const myGen = ++bbALInitGen;
let _noCache = false, _assigned = false;
const _failOpen = function(why) {
if (bbALInitGen === myGen) {
_noCache = true;
if (_assigned) bbALInitPromise = null;
}
g_bbAL.dbStatus = "fallback";
g_bbAL.fallbackWarning = "IndexedDB open failed: " + why;
};
bbALInitPromise = new Promise(resolve => {
if (!window.indexedDB) {
g_bbAL.dbStatus = "local fallback";
g_bbAL.fallbackWarning = "IndexedDB is unavailable in this browser context. A small localStorage fallback is active; export backups regularly.";
try {
const meta = JSON.parse(localStorage.getItem("BB_AUTONOMOUS_LEARNER_FALLBACK_META") || "null");
if (meta) bbALMergeMeta(meta);
const rows = JSON.parse(localStorage.getItem("BB_AUTONOMOUS_LEARNER_FALLBACK_BATCHES") || "[]");
if (Array.isArray(rows)) g_bbAL.batches = rows.filter(b => b && b.id && !bbALGone.has(String(b.id)));
} catch (_e) {}
bbALPendingWrites.forEach(b => { const ix = g_bbAL.batches.findIndex(x => x.id === b.id); if (ix >= 0) g_bbAL.batches[ix] = b; else g_bbAL.batches.push(b); }); /* they stay in the row: they are written right after this */
bbALInvalidateCaches(true);
bbALMarkSizeEstimateDirty();
g_bbAL.dbStatus = "local fallback";
bbALNotify();
try {
setTimeout(function() {
bbALVaultRestore();
}, 2500);
} catch (_vr) {}
resolve(false);
return;
}
let req;
try {
req = indexedDB.open(BB_AL_DB_NAME, BB_AL_DB_VERSION);
} catch (e) {
_failOpen(String(e && e.message || e));
resolve(false);
return;
}
const _openTo = setTimeout(function() {
try {
if (req && req.result) req.result.close();
} catch (_e) {}
_failOpen("open timed out");
resolve(false);
}, 7e3);
req.onblocked = function() {
clearTimeout(_openTo);
_failOpen("blocked by another tab");
resolve(false);
};
req.onupgradeneeded = function(ev) {
bbALStores(ev.target.result);
};
req.onerror = function() {
clearTimeout(_openTo);
if (bbALInitGen === myGen) bbALInitPromise = null;
g_bbAL.dbStatus = "fallback";
g_bbAL.fallbackWarning = "IndexedDB could not open. Local browser storage fallback enabled.";
try {
const meta = JSON.parse(localStorage.getItem("BB_AUTONOMOUS_LEARNER_FALLBACK_META") || "null");
if (meta) bbALMergeMeta(meta);
const rows = JSON.parse(localStorage.getItem("BB_AUTONOMOUS_LEARNER_FALLBACK_BATCHES") || "[]");
if (Array.isArray(rows)) g_bbAL.batches = rows.filter(b => b && b.id && !bbALGone.has(String(b.id)));
} catch (_e) {}
bbALPendingWrites.forEach(b => { const ix = g_bbAL.batches.findIndex(x => x.id === b.id); if (ix >= 0) g_bbAL.batches[ix] = b; else g_bbAL.batches.push(b); }); /* they stay in the row: they are written right after this */
bbALInvalidateCaches(true);
bbALMarkSizeEstimateDirty();
try {
setTimeout(function() {
bbALVaultRestore();
}, 2500);
} catch (_vr) {}
resolve(false);
};
req.onsuccess = function() {
clearTimeout(_openTo);
if (bbALInitPromise !== null && bbALInitGen !== myGen) {
try {
req.result.close();
} catch (_e) {}
return;
}
bbALDB = req.result;
bbALDB.onclose = function() { bbALDropped(this); };
bbALDB.onversionchange = function() {
try {
bbALDB.close();
} catch (_e) {}
bbALDB = null;
g_bbAL.dbStatus = "closed";
if (bbALInitGen === myGen) bbALInitPromise = null;
};
try {
const tx = bbALDB.transaction([ "meta", "batches" ], "readonly");
const mr = tx.objectStore("meta").get("main");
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
function bbALLegacyMarketKey(raw) {
const k = String(raw || "other").toLowerCase().trim().replace(/[\s-]+/g, "_");
const aliases = {
full_game_total: "ft",
full_time_total: "ft",
ft_total: "ft",
game_total: "ft",
full_total: "ft",
total: "ft",
first_half: "h1",
first_half_total: "h1",
firsthalf: "h1",
h1_total: "h1",
"1h": "h1",
"1h_total": "h1",
second_half: "h2",
second_half_total: "h2",
h2_total: "h2",
"2h": "h2",
team_total_a: "team_a",
team_a_total: "team_a",
team_total_b: "team_b",
team_b_total: "team_b",
winner_ml: "winner",
moneyline: "winner",
money_line: "winner",
spread: "handicap",
point_spread: "handicap",
highest_quarter: "hq",
lowest_quarter: "lq",
q1_total: "q1",
q2_total: "q2",
q3_total: "q3",
q4_total: "q4"
};
return aliases[k] || k;
}
