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
