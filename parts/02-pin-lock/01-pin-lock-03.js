/* PART of index.html. */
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
