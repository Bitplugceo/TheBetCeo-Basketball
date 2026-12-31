/* PART of index.html. */
(function() {
const storageLost = {};
const storageMemory = Object.create(null);
function recordEarlyStorageError(operation, key, error) {
try {
const diagnostics = Array.isArray(window.__BB_EARLY_STORAGE_DIAGNOSTICS__) ? window.__BB_EARLY_STORAGE_DIAGNOSTICS__ : window.__BB_EARLY_STORAGE_DIAGNOSTICS__ = [];
diagnostics.push({
operation: operation,
key: String(key || ""),
message: String(error && error.message || error || "storage unavailable"),
at: Date.now()
});
if (diagnostics.length > 10) diagnostics.splice(0, diagnostics.length - 10);
} catch (_diagnosticError) {}
}
const storageDeleted = new Set();
const safeStorage = function() {
let backend = null;
try {
backend = window.localStorage;
} catch (error) {
recordEarlyStorageError("open", "", error);
}
const again = function() {
if (!backend) return;
for (const k of Object.keys(storageMemory)) try { backend.setItem(k, storageMemory[k]); delete storageMemory[k]; delete storageLost[k]; } catch (e) {}
for (const k of Array.from(storageDeleted)) try { backend.removeItem(k); storageDeleted.delete(k); delete storageLost[k]; } catch (e) {}
};
return {
getItem: function(key) {
again();
if (storageLost[key]) return Object.prototype.hasOwnProperty.call(storageMemory, key) ? storageMemory[key] : null;
try {
if (backend) {
const value = backend.getItem(key);
if (value !== null && value !== undefined) return value;
}
} catch (error) {
recordEarlyStorageError("get", key, error);
}
return Object.prototype.hasOwnProperty.call(storageMemory, key) ? storageMemory[key] : null;
},
setItem: function(key, value) {
const text = String(value);
storageDeleted.delete(key);
try {
if (backend) {
backend.setItem(key, text);
delete storageMemory[key];
delete storageLost[key];
return;
}
} catch (error) {
recordEarlyStorageError("set", key, error);
}
storageMemory[key] = text;
storageLost[key] = 1;
},
removeItem: function(key) {
try {
if (backend) backend.removeItem(key);
delete storageLost[key];
storageDeleted.delete(key);
} catch (error) {
storageLost[key] = 1;
storageDeleted.add(key);
recordEarlyStorageError("remove", key, error);
}
delete storageMemory[key];
}
};
}();
const overlay = document.getElementById("engineLockOverlay");
const UNLOCK_TS_KEY = "engineUnlockedAt";
const LOCK_TOKEN_KEY = "BB_LOCK_TOKEN_V2";
const lockBase = typeof BB_WORKER_BASE_URL === "string" ? BB_WORKER_BASE_URL.replace(/\/+$/, "") : "";
const lockSub = overlay ? overlay.querySelector(".engine-lock-sub") : null;
async function lockFetch(path, init) {
const ctl = new AbortController();
const to = setTimeout(function() { try { ctl.abort(); } catch (_a) {} }, 8000);
try {
const r = await fetch(lockBase + path, Object.assign({ cache: "no-store", signal: ctl.signal }, init || {}));
try { window.__bbLockLastStatus = r ? Number(r.status) : 0; } catch (_ls) { window.__bbLockLastStatus = 0; }
const j = await r.json().catch(function() { return null; });
if (j && j.configured === false && !r.ok) return null; /* only a good answer opens the engine without a PIN */
return j && typeof j === "object" ? j : null;
} finally { clearTimeout(to); }
}
/* Design: every lock and unlock counts; an answer of the lock server that was asked for before the last one is dropped. */
let lockTurn = 0, pinTyped = 0;
function lockShow(msg) {
lockTurn++;
window.__bbLockTokenMem = null;
try { safeStorage.removeItem(LOCK_TOKEN_KEY); safeStorage.removeItem("engineUnlocked"); safeStorage.removeItem(UNLOCK_TS_KEY); } catch (_r) {}
if (!overlay) return;
overlay.classList.remove("hidden");
