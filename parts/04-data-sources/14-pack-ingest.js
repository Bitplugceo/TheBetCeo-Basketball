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
function bbPackNetGet(url) {
if (typeof window !== "undefined" && window.__bbFreshHistoryRetry === true) return null;
if (!__bbPackNet.size) return null;
if (/\/teams\/[^/?]+\/schedule(?:\?|$)/i.test(String(url || ""))) return null;
const k = bbNetKey(url), e = __bbPackNet.get(k);
if (!e) return null;
if (e.exp <= Date.now()) {
__bbPackNet.delete(k);
return null;
}
try {
if (typeof resolvePredictionAsOf === "function" && resolvePredictionAsOf(null, null)) return null;
} catch (_e) {}
return e;
}
var __bbPacks = new Map;
var __bbPackPair = new Map;
function bbPairKey(lk, a, b) {
a = String(a);
b = String(b);
return lk + ":" + (a < b ? a + ":" + b : b + ":" + a);
}
function bbPackIngest(lk, j) {
const t0 = Date.now();
let n = 0;
if (!j || typeof j !== "object") return 0;
const sums = j.sums || {};
(Array.isArray(j.net) ? j.net : []).forEach(function(e) {
if (e) bbNetPut(e.u, e.d, t0 + (Number(e.ttl) || 120) * 1e3);
});
const packs = j.packs || {};
Object.keys(packs).forEach(function(id) {
const p = packs[id];
if (!p || p.ok === false || Number(p.v) > 2 || p.homeId == null || p.awayId == null) return;
const hyd = function(m) {
if (!m) return;
Object.keys(m).forEach(function(gid) {
const g = m[gid];
if (g && !g.sum && sums[gid]) g.sum = sums[gid];
});
};
hyd(p.a && p.a.games);
hyd(p.b && p.b.games);
hyd(p.h2h && p.h2h.meetings);
p.ok = true;
p.__exp = t0 + (Number(p.ttl) || 120) * 1e3;
p.__netKeys = [];
(Array.isArray(p.net) ? p.net : []).forEach(function(e) {
if (e) {
const k = bbNetPut(e.u, e.d, t0 + (Number(e.ttl) || Number(p.ttl) || 120) * 1e3);
if (k) p.__netKeys.push(k);
}
});
__bbPacks.set(lk + ":" + id, p);
__bbPackPair.set(bbPairKey(lk, p.homeId, p.awayId), p);
n++;
});
const un = j.unchanged || {};
Object.keys(un).forEach(function(id) {
const p = __bbPacks.get(lk + ":" + id);
if (!p) return;
const exp = t0 + (Number(un[id]) || 120) * 1e3;
p.__exp = exp;
(p.__netKeys || []).forEach(function(k) {
const e = __bbPackNet.get(k);
if (e) e.exp = exp;
});
});
return n;
}
function bbPackGet(lk, a, b) {
const p = __bbPackPair.get(bbPairKey(lk, a, b));
return p && p.__exp > Date.now() ? p : null;
}
