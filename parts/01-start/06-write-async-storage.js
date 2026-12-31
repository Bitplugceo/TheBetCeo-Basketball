/* PART of index.html. */
function bbTrackerPickAgeRefMs(pick) {
if (!pick) return 0;
const parse = v => typeof safeParseDate === "function" ? safeParseDate(v) : Date.parse(String(v || "")) || 0;
return parse(pick.eventDate) || parse(pick.createdAt) || parse(pick.settledAt) || parse(pick.manualSettledAt) || 0;
}
function bbTrackerPickOnPage(pick, nowMs) {
if (!pick) return false;
const ref = bbTrackerPickAgeRefMs(pick);
if (!ref) return bbTrackerStatusCategory(pick) === "pending";
return TableView.onPage(ref, nowMs);
}
const TRACKER_API_URL = WORKER_BASE_URL + "/cloud-sync";
const BB_DB_NAME = "BBEngineData";
const BB_STORE_NAME = "trackerStore";
let _bbDbPromise = null;
let _bbDbHandle = null;
const __bbIdbFailures = [];
function _bbNoteIdbFailure(stage, err) {
const rec = { stage: String(stage || "unknown"), name: (err && err.name) || null, message: (err && err.message) || String(err || "unknown"), at: new Date().toISOString() };
try { __bbIdbFailures.push(rec); if (__bbIdbFailures.length > 20) __bbIdbFailures.shift(); } catch (_e) {}
try { window.__bbIdbLastFailure = rec; } catch (_w) { try { globalThis.__bbIdbLastFailure = rec; } catch (_g) {} }
return rec;
}
function bbIdbDiagnostics() {
return { failures: __bbIdbFailures.slice(), last: __bbIdbFailures.length ? __bbIdbFailures[__bbIdbFailures.length - 1] : null, open: !!_bbDbHandle };
}
try { window.bbIdbDiagnostics = bbIdbDiagnostics; } catch (_w2) { try { globalThis.bbIdbDiagnostics = bbIdbDiagnostics; } catch (_g2) {} }
function _bbResetDb() {
try {
if (_bbDbHandle) _bbDbHandle.close();
} catch (_c) {}
_bbDbHandle = null;
_bbDbPromise = null;
}
function _bbIdbOpenOnce(versionOrNull, timeoutMs, createIfMissing) {
return new Promise((resolve, reject) => {
let settled = false;
const timer = setTimeout(() => {
if (settled) return;
settled = true;
reject(_bbNoteIdbFailure("open-timeout", new Error("IndexedDB open timeout (" + (timeoutMs || 4e3) + "ms, version=" + versionOrNull + ")")));
}, timeoutMs || 4e3);
let request;
try {
request = versionOrNull == null ? indexedDB.open(BB_DB_NAME) : indexedDB.open(BB_DB_NAME, versionOrNull);
} catch (e) {
clearTimeout(timer);
settled = true;
reject(_bbNoteIdbFailure("open-throw", e));
return;
}
request.onupgradeneeded = e => {
if (createIfMissing === false) return;
if (!e.target.result.objectStoreNames.contains(BB_STORE_NAME)) {
e.target.result.createObjectStore(BB_STORE_NAME);
}
};
request.onsuccess = () => {
const db = request.result;
clearTimeout(timer);
if (settled) {
try {
db.close();
} catch (_c) {}
return;
}
settled = true;
db.onclose = () => {
if (_bbDbHandle === db) _bbResetDb();
};
db.onversionchange = () => {
try {
db.close();
} catch (_c) {}
if (_bbDbHandle === db) _bbResetDb();
};
_bbDbHandle = db;
resolve(db);
};
request.onerror = () => {
clearTimeout(timer);
if (settled) return;
settled = true;
reject(_bbNoteIdbFailure("open", request.error || new Error("IndexedDB open failed")));
};
request.onblocked = () => {
_bbNoteIdbFailure("open-blocked", new Error("IndexedDB open/upgrade blocked by another open connection (tab or window holding an older version)"));
};
});
}
