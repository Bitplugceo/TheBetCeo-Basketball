/* PART of index.html. */
var __bbCaps = {
at: 0,
caps: null,
p: null,
failures: 0,
lastFailAt: 0
};
var BB_CAPS_MAX_AGE_MS = 15 * 60 * 1e3;
var BB_CAPS_MAX_CONSECUTIVE_FAILURES = 2;
function bbWorkerCaps() {
try {
var c = __bbCaps, now = Date.now();
if (c.caps && c.at && now - c.at > BB_CAPS_MAX_AGE_MS) {
c.caps = null;
c.failures = 0;
}
if (!c.p && typeof WORKER_BASE_URL !== "undefined" && WORKER_BASE_URL && now - c.at > (c.caps ? 3e5 : 6e4)) {
c.at = now;
c.p = bbProbeWorker().then(function() {
c.p = null;
}, function() {
c.p = null;
});
}
return c.caps;
} catch (_e) {
return null;
}
}
async function bbProbeWorker() {
const ctrl = new AbortController;
const tm = setTimeout(() => ctrl.abort(), 2500);
try {
const r = await fetch(WORKER_BASE_URL + "/bb/health", {
signal: ctrl.signal,
cache: "no-store"
});
if (!r.ok) {
__bbCaps.failures++;
__bbCaps.lastFailAt = Date.now();
if (__bbCaps.failures >= BB_CAPS_MAX_CONSECUTIVE_FAILURES) __bbCaps.caps = null;
return null;
}
const j = await r.json();
if (j && j.ok && j.caps && typeof j.caps === "object") {
__bbCaps.caps = j.caps;
__bbCaps.at = Date.now();
__bbCaps.failures = 0;
} else {
__bbCaps.failures++;
__bbCaps.lastFailAt = Date.now();
if (__bbCaps.failures >= BB_CAPS_MAX_CONSECUTIVE_FAILURES) __bbCaps.caps = null;
}
} catch (_e) {
__bbCaps.failures++;
__bbCaps.lastFailAt = Date.now();
if (__bbCaps.failures >= BB_CAPS_MAX_CONSECUTIVE_FAILURES) __bbCaps.caps = null;
} finally {
clearTimeout(tm);
}
return __bbCaps.caps;
}
async function bbWorkerReady() {
bbWorkerCaps();
try {
if (__bbCaps.p) await __bbCaps.p;
} catch (_e) {}
return __bbCaps.caps;
}
setTimeout(function() {
try {
bbWorkerCaps();
} catch (_e) {}
}, 1500);
var __bbPackNet = new Map;
function bbNetKey(u) {
u = String(u == null ? "" : u);
u = u.replace(/([?&])_=\d+(&|$)/, function(m, p, e) {
return e === "&" ? p : "";
});
return u.replace(/[?&]$/, "");
}
function bbNetPut(u, d, expAt) {
if (!u || d == null) return null;
const k = bbNetKey(u);
__bbPackNet.set(k, {
d: d,
exp: expAt
});
if (__bbPackNet.size > 800) __bbPackNet.delete(__bbPackNet.keys().next().value);
return k;
}
