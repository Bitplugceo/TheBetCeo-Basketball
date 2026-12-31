/* PART of index.html. */
/* Design: While the PIN screen is up, worker requests wait for the unlock; unlocking never reloads the page. */
(function bbLockHold() {
var inner = window.fetch;
var base = String(typeof BB_WORKER_BASE_URL === "string" ? BB_WORKER_BASE_URL : "").replace(/\/+$/, "");
if (typeof inner !== "function" || !base) return;
var HOLD_MS = 6e5;
function ended() { try { if (typeof window.__bbLockEnded === "function") window.__bbLockEnded(); } catch (_n) {} }
function hasTok() { try { return !!(window.__bbLockTokenNow && window.__bbLockTokenNow()); } catch (_e) { return false; } }
function open() { return hasTok(); }
function waitOpen(init) {
return new Promise(function(res, rej) {
var t0 = Date.now(), sig = init && init.signal;
(function poll() {
if (sig && sig.aborted) { var e; try { e = new DOMException("The operation was aborted.", "AbortError"); } catch (_d) { e = new Error("aborted"); e.name = "AbortError"; } return rej(e); }
if (open()) return res();
if (Date.now() - t0 > HOLD_MS) return rej(Object.assign(new TypeError("Failed to fetch (engine locked: enter your PIN)"), { bbLockWaitTimeout: true }));
setTimeout(poll, 400);
})();
});
}
window.fetch = function(input, init) {
var url = "";
try { url = typeof input === "string" ? input : input && input.url ? String(input.url) : String(input || ""); } catch (_u) { url = ""; }
if (!url || url.indexOf(base + "/") !== 0 || url.indexOf(base + "/lock/v1/") === 0) return inner.apply(this, arguments);
var self = this, args = arguments, go = function() { return inner.apply(self, args); };
if (!open()) ended();
var first = open() ? go() : waitOpen(init).then(go);
return first.catch(function(e) {
if (!(e && /engine locked/.test(String(e.message || ""))) || e.bbLockWaitTimeout) throw e;
window.__bbLockBlocked = 0;
return waitOpen(init).then(go);
});
};
})();
(function() {
if (window.bbHeavy) return;
var owner = null, at = 0, beat = 0;
window.bbHeavy = {
acquire: function(name) {
var t = Date.now();
if (owner && t - at < 12e4) return false;
owner = name;
at = t;
clearInterval(beat);
beat = setInterval(function() { if (owner === name && Date.now() - t < 12e5) at = Date.now(); else clearInterval(beat); }, 3e4);
return true;
},
release: function(name) {
if (owner === name) { owner = null; clearInterval(beat); }
},
busy: function() {
return !!owner && Date.now() - at < 12e4;
},
owner: function() {
return owner;
}
};
window.bbIdle = function(fn, delay) {
setTimeout(function() {
var run = function() {
try {
fn();
} catch (_e) {}
};
if (typeof requestIdleCallback === "function") {
try {
requestIdleCallback(run, {
timeout: 1e4
});
return;
} catch (_e) {}
}
setTimeout(run, 0);
}, delay || 0);
};
/* Design: long work is cut into short pieces, so a finger is always answered at once; learning also waits while the finger moves. A hidden page and the background predictor have no finger to answer: nothing waits there. */
window.bbBreath = (function() {
var from = 0, waiting = [], line = typeof MessageChannel === "function" ? new MessageChannel : null;
if (line) line.port1.onmessage = function() { var go = waiting.shift(); if (go) go(); };
var free = function() { return window.__bbShadowRun === true || document.hidden === true; };
var turn = function() { return new Promise(function(go) { if (line) { waiting.push(go); line.port2.postMessage(0); } else setTimeout(go, 0); }); };
var breath = async function(calm) {
if (free() || !breath.due()) return;
await turn();
for (var n = 0; calm && n < 60 && !free() && Date.now() - (Number(window.__bbLastInteract) || 0) < 600; n++) await new Promise(function(go) { setTimeout(go, 250); });
from = performance.now();
};
breath.due = function() { return performance.now() - from > 8; };
return breath;
})();
window.__bbQuietUntil = 0;
window.__bbLastInteract = 0;
window.bbBgOk = function() {
try {
if (document.hidden || window.__bbAutoParlayRunning === true) return false;
