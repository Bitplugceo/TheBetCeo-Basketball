/* PART of index.html. */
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
