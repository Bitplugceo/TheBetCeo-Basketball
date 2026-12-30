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
const inp = document.getElementById("engineLockInput"), er = document.getElementById("engineLockError");
pinTyped = 0; if (inp) { inp.value = ""; try { inp.focus(); } catch (_f) {} }
if (er) er.textContent = msg || "";
}
window.__bbLockShow = lockShow;
/* Design: the unlock can end while the app stands open. Then every request waits, so the PIN screen has to come up by itself; without it the app looks frozen. */
function lockEnded() {
const m = window.__bbLockMode;
if (!overlay || m === "checking" || !overlay.classList.contains("hidden") || typeof window.__bbLockTokenNow !== "function" || window.__bbLockTokenNow()) return;
lockShow("Your unlock expired — enter your PIN");
}
window.__bbLockEnded = lockEnded;
setInterval(lockEnded, 15000);
/* unlocked in another tab: this one opens too */
window.addEventListener("storage", function(e) { if (e.key === LOCK_TOKEN_KEY && overlay && !overlay.classList.contains("hidden") && typeof window.__bbLockTokenNow === "function" && window.__bbLockTokenNow()) { lockTurn++; /* an older question no longer counts */ lockBootCheck(true); /* it opens only after the server has said yes */ } });
document.addEventListener("visibilitychange", function() { if (!document.hidden) lockEnded(); });
window.bbEngineRelock = function() { lockShow(""); };
function lockOpened(tokObj) {
lockTurn++;
document.getElementById("engineLockInput").value = ""; pinTyped = 0;
if (tokObj && tokObj.token) window.__bbLockTokenMem = { token: String(tokObj.token), exp: Number(tokObj.exp), kept: (function() { try { return String(localStorage.getItem(LOCK_TOKEN_KEY) || "").indexOf(String(tokObj.token)) >= 0; } catch (_k) { return false; } })() };
overlay.classList.add("hidden");
if (window.__bbLockBlocked > 0) { window.__bbLockBlocked = 0; setTimeout(function() { location.reload(); }, 150); }
}
window.__bbLockMode = lockHeld() ? "worker" : "checking";
function lockHeld() { try { const t = JSON.parse(safeStorage.getItem(LOCK_TOKEN_KEY) || "null"); return !!(t && t.token && Number(t.exp) > Date.now() + 30000); } catch (_h) { return false; } }
const LOCK_NO_PIN = "No PIN is saved on the server, so the engine stays locked";
let lockAgain = 0;
function lockLater(ms) { clearTimeout(lockAgain); lockAgain = setTimeout(function() { if (!window.__bbLockRetries) return; if (document.hidden) return lockLater(5000); lockBootCheck(); }, ms); }
window.addEventListener("online", function() { if (window.__bbLockRetries) lockLater(500); });
/* LOCKED NOTE #39: chosen by the owner, see LOCKED-NOTES.md. */
/* Owner's order (30 Dec 2026): one unlock counts for its 12 hours. While this phone holds one, the app opens at once and no lock is seen, at a new start and when the sport is changed. The server is asked meanwhile: when it says that the unlock does not count, the PIN screen comes. A server that can not be reached closes nothing. */
async function lockBootCheck(other) {
const turn = lockTurn;
let tok = null;
try { tok = JSON.parse(safeStorage.getItem(LOCK_TOKEN_KEY) || "null"); } catch (_t) { tok = null; }
let res = null;
try { res = lockBase ? await lockFetch("/lock/v1/check?token=" + encodeURIComponent(tok && tok.token || "")) : null; } catch (_c) { res = null; }
if (turn !== lockTurn) return;
if (res && res.configured === true) {
window.__bbLockMode = "worker";
if (lockSub) lockSub.textContent = "Enter PIN to unlock";
window.__bbLockRetries = 0;
safeStorage.removeItem("engineUnlocked");
safeStorage.removeItem(UNLOCK_TS_KEY);
if (res.valid === true) lockOpened(tok);
else { safeStorage.removeItem(LOCK_TOKEN_KEY); window.__bbLockTokenMem = null; overlay.classList.remove("hidden"); try { document.getElementById("engineLockInput").focus(); } catch (_f) {} }
return;
}
if (res && res.configured === false) {
window.__bbLockMode = "nopin"; /* a server without a PIN opens nothing */
window.__bbLockRetries = 0;
safeStorage.removeItem("engineUnlocked"); safeStorage.removeItem(UNLOCK_TS_KEY);
overlay.classList.remove("hidden"); if (lockSub) lockSub.textContent = LOCK_NO_PIN;
return;
}
const stays = other !== true && lockHeld(); /* the unlock of this phone counts until its end; the question is asked again */
window.__bbLockMode = stays ? "worker" : "unreachable";
if (stays) overlay.classList.add("hidden"); else overlay.classList.remove("hidden");
if (lockSub && !stays) lockSub.textContent = "Enter PIN to unlock (lock server not reachable — check your connection)";
var _rem429b = typeof bbRate429RemainingMs === "function" ? bbRate429RemainingMs() : 0;
if (_rem429b > 0 && lockSub) lockSub.textContent = "Server cooling down (rate limited) — retrying in " + Math.ceil(_rem429b / 1000) + "s";
window.__bbLockRetries = (window.__bbLockRetries || 0) + 1;
lockLater(Math.max(_rem429b, Math.min(30000, 3000 * Math.pow(2, window.__bbLockRetries - 1))));
}
try { var _pinInp0 = document.getElementById("engineLockInput"); if (_pinInp0) _pinInp0.value = ""; } catch (_pinE0) {}
lockBootCheck();
/* Owner's order (30 Dec 2026): the PIN has six digits. The sixth digit sends it by itself; fewer are never sent by themselves, however slowly somebody types.
     After two wrong ones in a row the PIN on the server may have become longer: then it is sent when typing pauses. The button and Enter send at any time. Nothing about the PIN is kept on the phone. */
const PIN_SIZE = 6;
let pinMissed = 0;
/* until when an unlock counts, by the clock of this phone. A clock that is wrong, or an answer without an end, gets the 12 hours of an unlock from now: the server itself says when it is over */
function lockUntil(exp) { const left = Number(exp) - Date.now(); return left > 6e4 && left < 432e5 + 6e4 ? Number(exp) : Date.now() + 432e5; }
/* the PIN that was sent never stays in the field; one that was typed since then does */
function pinEmptied(val) { const inp = document.getElementById("engineLockInput"); if (inp.value === val) inp.value = ""; pinTyped = inp.value.length; }
async function tryUnlock(own) {
const val = document.getElementById("engineLockInput").value.trim();
const err = document.getElementById("engineLockError");
if (!/^\d{4,8}$/.test(val)) { err.textContent = "Enter your PIN first (4 to 8 digits)"; return; }
{
let r = null;
try { r = lockBase ? await lockFetch("/lock/v1/unlock", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ pin: String(val || "") }) }) : null; } catch (_u) { r = null; }
if (r && r.configured === true) {
window.__bbLockMode = "worker";
if (r.ok === true && r.token) {
r.exp = lockUntil(r.exp); safeStorage.setItem(LOCK_TOKEN_KEY, JSON.stringify({ token: r.token, exp: r.exp }));
err.textContent = "";
pinTyped = pinMissed = 0;
lockOpened({ token: r.token, exp: r.exp });
} else {
if (own === true && !r.error && !r.locked) pinMissed++;
err.textContent = r.error === "not_the_engines_page" ? "The PIN works only on the engine's own page. Open the engine from your home screen or its own address. This page is " + location.host : r.error === "pin_not_4_to_8_digits" ? "The PIN saved on the server is not 4 to 8 digits. Save a new one, then try again" : r.error ? "The lock server can't check your PIN right now — try again in a minute" : r.locked || r.retryInMs > 0 ? "Too many wrong PINs — try again in " + Math.ceil(Number(r.retryInMs || 0) / 1e3) + "s" : "Wrong PIN" + (r.triesLeft != null ? " (" + r.triesLeft + " tries before a wait)" : "");
pinEmptied(val);
}
return;
}
pinEmptied(val);
if (!r) {
if (window.__bbLockLastStatus === 429) err.textContent = (typeof bbRate429Note === "function" ? bbRate429Note("Server is rate-limited.") : "") || "Server is rate-limited \u2014 wait a minute and press Unlock again";
else err.textContent = "Can't reach the lock server — check your connection and try again";
return;
}
window.__bbLockMode = r.configured === false ? "nopin" : "unreachable";
if (r.configured === false) { err.textContent = ""; if (lockSub) lockSub.textContent = LOCK_NO_PIN; return; }
}
err.textContent = "The lock server isn't set up — try again shortly";
}
let lockBusy = false;
async function tryUnlockOnce() { if (lockBusy) return; lockBusy = true; try { await tryUnlock(false); } finally { lockBusy = false; } }
async function unlockByItself() { if (lockBusy) return; lockBusy = true; try { await tryUnlock(true); } finally { lockBusy = false; } }
document.getElementById("engineLockBtn").addEventListener("click", tryUnlockOnce);
document.getElementById("engineLockInput").addEventListener("keydown", function(e) {
if (e.key === "Enter") tryUnlockOnce();
});
let autoTimer = 0;
document.getElementById("engineLockInput").addEventListener("input", function() {
const box = this, v = box.value.trim(), up = v.length > pinTyped; pinTyped = v.length; clearTimeout(autoTimer);
if (!up || !/^\d{6,8}$/.test(v) || pinMissed < 2 && v.length !== PIN_SIZE) return;
const send = function() { if (box.value.trim() !== v) return; if (lockBusy) { autoTimer = setTimeout(send, 200); return; } unlockByItself(); };
if (pinMissed < 2) send(); else autoTimer = setTimeout(send, 900);
});
})();
