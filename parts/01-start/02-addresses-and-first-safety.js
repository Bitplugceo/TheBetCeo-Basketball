/* PART of index.html. */
var BB_WORKER_BASE_URL = "https://thebetceo-engine.ridwantunde636.workers.dev";
function bbWorkerBase() {
return BB_WORKER_BASE_URL;
}
(function bbLockFetchGate() {
var nf = window.fetch;
if (typeof nf !== "function") return;
var base = String(BB_WORKER_BASE_URL || "").replace(/\/+$/, "");
if (!base) return;
window.__bbLockBlocked = 0;
function lockToken() {
var t = window.__bbLockTokenMem || null; if (t && t.kept) t = null; /* the stored one counts: locked in another tab is locked here too */
if (t && !(Number(t.exp) > Date.now() + 30000)) t = null;
if (!t) { try { t = JSON.parse(localStorage.getItem("BB_LOCK_TOKEN_V2") || "null"); } catch (_e) { t = null; } }
return t && t.token && Number(t.exp) > Date.now() + 30000 ? String(t.token) : "";
}
window.__bbLockTokenNow = lockToken;
/* a request of the page itself that has no limit of its own is given up after a minute and a half: one that hangs would hold up every later one of its kind */
function limited(input, init) {
if (init && init.signal || typeof input !== "string" || typeof AbortController !== "function") return init;
var c = new AbortController(); setTimeout(function () { var e = new Error("no answer in time"); e.name = "TimeoutError"; try { c.abort(e); } catch (_e) { } }, 90000);
return Object.assign({}, init, { signal: c.signal });
}
/* Design: Before a request that carries a header of our own, the browser first asks the server for permission, and that
   question counts against the day's limit like a request. So the user key travels in the address, as the lock token does,
   and text is sent as plain text. */
function plainRequest(u, init) {
var h = init && init.headers, user = "", keep = {}, changed = false;
if (!h || u.indexOf(base + "/bb/") === 0) return { url: u, init: init };
new Headers(h).forEach(function (v, k) {
if (k === "x-engine-user") { user = v; changed = true; }
else if (k === "x-engine-call-site" || k === "cache-control") changed = true;
else if (k === "content-type" && /^application\/json/i.test(v) && typeof init.body === "string") { keep[k] = "text/plain;charset=UTF-8"; changed = true; }
else keep[k] = v;
});
if (!changed) return { url: u, init: init };
if (user && !/[?&]user=/.test(u)) u += (u.indexOf("?") >= 0 ? "&" : "?") + "user=" + encodeURIComponent(user);
return { url: u, init: Object.assign({}, init, { headers: keep }) };
}
window.fetch = function (input, init) {
var url = "";
try { url = typeof input === "string" ? input : input && input.url ? String(input.url) : String(input || ""); } catch (_u) { url = ""; }
if (!url || url.indexOf(base + "/") !== 0 || url.indexOf(base + "/lock/v1/") === 0) return nf.apply(this, arguments);
var tok = lockToken();
if (!tok) {
window.__bbLockBlocked++;
return Promise.reject(new TypeError("Failed to fetch (engine locked: enter your PIN)"));
}
var hashAt = url.indexOf("#"), core = hashAt >= 0 ? url.slice(0, hashAt) : url, frag = hashAt >= 0 ? url.slice(hashAt) : "";
var plain = { url: core, init: init };
try { plain = plainRequest(core, init); } catch (_h) {}
var u2 = plain.url + (plain.url.indexOf("?") >= 0 ? "&" : "?") + "lk=" + encodeURIComponent(tok) + frag;
var req = typeof input === "string" || !input || !input.url ? u2 : new Request(u2, input);
return nf.call(this, req, limited(req, plain.init)).then(function (res) {
if (!res || res.status !== 401) return res;
return res.clone().json().catch(function () { return null; }).then(function (j) {
if (!j || j.error !== "pin_required") return res;
try { if (typeof window.__bbLockShow === "function") window.__bbLockShow("Your unlock expired — enter your PIN"); } catch (_s) {}
window.__bbLockBlocked++;
throw new TypeError("Failed to fetch (engine locked: enter your PIN)");
});
});
};
})();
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
var t = Date.now();
if (t < window.__bbQuietUntil) return false;
if (t - window.__bbLastInteract < 2500) return false;
} catch (_e) {}
return true;
};
function quiet(ms) {
window.__bbQuietUntil = Date.now() + ms;
}
function touched() {
window.__bbLastInteract = Date.now();
}
document.addEventListener("visibilitychange", function() {
if (!document.hidden) quiet(8e3);
});
window.addEventListener("pageshow", function() {
quiet(8e3);
});
quiet(6e3);
[ "touchstart", "touchmove", "pointerdown", "keydown", "wheel" ].forEach(function(ev) {
document.addEventListener(ev, touched, {
passive: true,
capture: true
});
});
window.addEventListener("scroll", touched, {
passive: true,
capture: true
});
})();
