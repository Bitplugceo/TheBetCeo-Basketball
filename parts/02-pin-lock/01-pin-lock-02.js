/* PART of index.html. */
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
