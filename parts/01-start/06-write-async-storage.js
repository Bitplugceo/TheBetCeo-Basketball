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
function initBBDatabase() {
if (_bbDbPromise) return _bbDbPromise;
const p = (async () => {
let db = null;
let migrated = false;
try {
db = await _bbIdbOpenOnce(1, undefined, true);
} catch (err) {
if (err && err.name === "VersionError") {
db = await _bbIdbOpenOnce(null, undefined, false);
if (!db.objectStoreNames.contains(BB_STORE_NAME)) {
const v = Number(db.version) || 1;
try {
db.close();
} catch (_c0) {}
if (_bbDbHandle === db) _bbDbHandle = null;
db = await _bbIdbOpenOnce(v + 1, undefined, true);
migrated = true;
}
} else throw err;
}
if (db && !db.objectStoreNames.contains(BB_STORE_NAME)) {
const v = Number(db.version) || 1;
try {
db.close();
} catch (_c1) {}
if (_bbDbHandle === db) _bbDbHandle = null;
db = await _bbIdbOpenOnce(v + 1, undefined, true);
migrated = true;
}
if (!db || !db.objectStoreNames.contains(BB_STORE_NAME)) {
throw _bbNoteIdbFailure("schema", new Error("IndexedDB " + BB_STORE_NAME + " store missing after schema migration (db version " + (db && db.version) + ")"));
}
if (migrated) {
engineDebug("IndexedDB schema migration applied: created missing object store without touching existing stores or data", {
db: BB_DB_NAME,
store: BB_STORE_NAME,
version: db.version
});
}
return db;
})();
_bbDbPromise = p;
p.catch(() => {
if (_bbDbPromise === p) _bbDbPromise = null;
});
return p;
}
function _bbIdbTxOnce(mode, work, timeoutMs) {
return initBBDatabase().then(db => new Promise((resolve, reject) => {
let done = false;
let result;
const finish = (fn, v) => {
if (done) return;
done = true;
clearTimeout(t);
fn(v);
};
let tx;
const t = setTimeout(() => {
finish(reject, _bbNoteIdbFailure("tx-timeout", new Error("IndexedDB " + mode + " timeout (" + (timeoutMs || 5e3) + "ms)")));
try {
if (tx) tx.abort();
} catch (_a) {}
_bbResetDb();
}, timeoutMs || 5e3);
try {
tx = db.transaction(BB_STORE_NAME, mode);
} catch (e) {
_bbResetDb();
finish(reject, _bbNoteIdbFailure("tx-create", e));
return;
}
let noted = false;
tx.oncomplete = () => finish(resolve, result);
const failed = (stage, err) => {
if (!done) finish(reject, noted ? err : _bbNoteIdbFailure(stage, err));
};
tx.onabort = () => failed("tx-abort", tx.error || new Error("IndexedDB transaction aborted"));
tx.onerror = () => failed("tx-error", tx.error || new Error("IndexedDB transaction error"));
try {
const req = work(tx.objectStore(BB_STORE_NAME));
if (req) {
req.onsuccess = () => {
result = req.result;
};
req.onerror = () => {
noted = true;
_bbNoteIdbFailure("request", req.error || new Error("IndexedDB request failed"));
};
}
} catch (e) {
finish(reject, _bbNoteIdbFailure("request-throw", e));
try {
tx.abort();
} catch (_a) {}
}
}));
}
function _bbIdbTx(mode, work, timeoutMs) {
return _bbIdbTxOnce(mode, work, timeoutMs).catch(err => {
const _name = (err && err.name) || "";
const _msg = String((err && err.message) || err || "");
const _retryable = _name === "InvalidStateError" || /connection is closing|database connection is closing|already closed/i.test(_msg);
if (!_retryable) throw err;
_bbResetDb();
return _bbIdbTxOnce(mode, work, timeoutMs);
});
}
async function readAsyncStorage(key) {
try {
return await _bbIdbTx("readonly", store => store.get(key), 4e3);
} catch (err) {
try {
const raw = localStorage.getItem(key);
if (raw === null) return undefined;
try {
return JSON.parse(raw);
} catch (e) {
return raw;
}
} catch (lsErr) {
console.error("[BB Engine] readAsyncStorage localStorage fallback failed", lsErr);
return undefined;
}
}
}
const BB_TRACKER_HEAVY_FIELDS = [ "diagnostics", "fatigueDiagnostics", "fatigueDiag", "advancedStatsDiagnostic", "volatilityDiagnostic", "engineABSnapshot", "integrityDecisionPath", "calibrationProvenance", "marketIntegrity" ];
function bbLeanTrackerJson(value, dropSnapshots) {
try {
const parsed = typeof value === "string" ? JSON.parse(value) : JSON.parse(JSON.stringify(value));
const lean = p => {
if (!p || typeof p !== "object") return p;
const o = {
...p
};
BB_TRACKER_HEAVY_FIELDS.forEach(k => delete o[k]);
if (dropSnapshots) delete o.snapshot;
return o;
};
if (Array.isArray(parsed.activePicks)) parsed.activePicks = parsed.activePicks.map(lean);
if (Array.isArray(parsed.archivedPicks)) parsed.archivedPicks = parsed.archivedPicks.map(lean);
return JSON.stringify(parsed);
} catch (_e) {
return null;
}
}
function bbPruneTrackerJsonArchived(value, keepArchived, dropSnapshots) {
try {
const base = bbLeanTrackerJson(value, dropSnapshots);
if (!base) return null;
const parsed = JSON.parse(base);
if (Array.isArray(parsed.archivedPicks)) {
const _ts = p => bbTrackerPickAgeRefMs(p) || 0;
parsed.archivedPicks = parsed.archivedPicks.slice().sort((a, b) => _ts(b) - _ts(a)).slice(0, Math.max(0, Number(keepArchived) || 0));
}
return JSON.stringify(parsed);
} catch (_e) {
return null;
}
}
async function writeAsyncStorage(key, value) {
try {
await _bbIdbTx("readwrite", store => {
store.put(value, key);
return null;
}, 6e3);
try {
localStorage.removeItem(key);
} catch (_old) {}
return typeof value === "string" ? value : JSON.stringify(value);
} catch (err) {
try {
let serialized = typeof value === "string" ? value : JSON.stringify(value);
if (serialized.length > 45e5 && serialized.includes('"archivedPicks"')) serialized = bbLeanTrackerJson(serialized, false) || serialized;
localStorage.setItem(key, serialized);
var _idbErrName = (err && err.name) || "UnknownError";
var _idbErrMsg = String((err && err.message) || err || "unknown");
var _idbStage = "unknown";
try { var _diag = bbIdbDiagnostics(); if (_diag.last && _diag.last.stage) _idbStage = _diag.last.stage; } catch (_dg) {}
console.warn("[BB Engine] writeAsyncStorage: IndexedDB unavailable (" + _idbErrName + " at " + _idbStage + "), using localStorage fallback.", {
key: key
});
try {
var ban = document.getElementById("bbSaveFailedBanner");
if (!ban) {
ban = document.createElement("div");
ban.id = "bbSaveFailedBanner";
ban.style.cssText = "position:fixed;top:0;left:0;right:0;z-index:100000;background:#8b1a1a;color:#fff;padding:10px 14px;font-weight:900;text-align:center;cursor:pointer";
ban.textContent = "⚠ IndexedDB write failed (" + _idbErrName + " · " + _idbStage + ") — tracker saved to localStorage only; click to dismiss";
ban.onclick = function() {
ban.style.display = "none";
};
(document.body || document.documentElement).appendChild(ban);
} else {
ban.style.display = "block";
}
if (typeof reportSoftFailure === "function") reportSoftFailure("writeAsyncStorage-idb", new Error("IndexedDB write failed [scope=writeAsyncStorage-idb stage=" + _idbStage + " name=" + _idbErrName + " msg=" + _idbErrMsg + " key=" + key + " fallback=localStorage at=" + new Date().toISOString() + "]"));
} catch (_ban) {
if (typeof reportSoftFailure === "function") reportSoftFailure("empty-catch", _ban);
}
return serialized;
} catch (lsErr) {
if (lsErr.name === "QuotaExceededError" && typeof value === "string" && value.includes('"archivedPicks"')) {
const _rescueLadder = [
{ label: "lean", json: bbLeanTrackerJson(value, true) },
{ label: "archived-200", json: bbPruneTrackerJsonArchived(value, 200, true) },
{ label: "archived-50", json: bbPruneTrackerJsonArchived(value, 50, true) },
{ label: "archived-0", json: bbPruneTrackerJsonArchived(value, 0, true) }
];
let _rescued = false;
for (const _rung of _rescueLadder) {
if (!_rung.json) continue;
try {
localStorage.setItem(key, _rung.json);
console.warn("[BB Engine] writeAsyncStorage quota rescue saved a reduced tracker payload", { key: key, rung: _rung.label, bytes: _rung.json.length });
engineDebug("storage quota rescue applied", { key: key, rung: _rung.label, bytes: _rung.json.length });
_rescued = true;
return _rung.json;
} catch (_rungErr) {}
}
if (!_rescued) engineDebug("writeAsyncStorage quota rescue exhausted — localStorage still full", { key: key });
}
try {
let bar = document.getElementById("bbSaveLost");
if (!bar) {
bar = document.createElement("div");
bar.id = "bbSaveLost";
bar.style.cssText = "position:fixed;left:8px;right:8px;bottom:8px;z-index:99999;background:#7f1d1d;color:#fff;padding:10px 12px;border-radius:8px;font-size:12px;cursor:pointer";
bar.onclick = function() { bar.style.display = "none"; };
(document.body || document.documentElement).appendChild(bar);
}
bar.textContent = "⚠ The storage of this phone is full or closed: this save did not happen. Tap to close.";
bar.style.display = "block";
if (typeof reportSoftFailure === "function") reportSoftFailure("writeAsyncStorage-quota", lsErr);
} catch (_bar) {}
console.error("[BB Engine] writeAsyncStorage localStorage fallback failed — data NOT saved:", lsErr?.name, lsErr?.message);
engineDebug("storage write failed", {
key: key,
error: lsErr?.name || String(lsErr)
});
return false;
}
}
}
const TRACKER_USER_KEY_STORAGE = "bb_engine_tracker_user_key";
const TRACKER_LOCAL_STATE_PREFIX = "bb_engine_tracker_state_";
const TRACKER_SAVE_DEBOUNCE_MS = 1e4;
const TRACKER_NETWORK_TIMEOUT_MS = BB_CONFIG.timeouts.fetch;
const BB_TRACKER_UPLOAD_TIMEOUT_MS = 30e3;
function bbTrackerSyncErrorLabel(err) {
const m = String(err && err.message || err || "").toLowerCase();
if (typeof navigator !== "undefined" && navigator && navigator.onLine === false) return "device offline — will retry";
if (m.includes("abort") || m.includes("timeout") || m.includes("timed out")) return "upload timed out (slow connection) — will retry";
return "Worker did not answer — will retry";
}
const TRACKER_FIXED_USER_KEY = "THE_BET_CEO_KEY_H";
