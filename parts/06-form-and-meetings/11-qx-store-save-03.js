/* PART of index.html. */
function bbQxStoreLoad() {
try {
var durableRaw = window.bbDurable && window.bbDurable.getBig ? window.bbDurable.getBig(BB_QX_STORE_KEY) : null;
var localRaw = null;
try {
localRaw = localStorage.getItem(BB_QX_STORE_KEY);
} catch (_ls) {}
var parseStore = function(raw) {
try {
if (!raw) return null;
var __m = window.__bbQxParseMemo || (window.__bbQxParseMemo = []);
for (var __i = 0; __i < __m.length; __i++) if (__m[__i].raw === raw) return __m[__i].val;
var v = JSON.parse(raw);
v = v && typeof v === "object" && !Array.isArray(v) ? v : null;
__m.unshift({
raw: raw,
val: v
});
if (__m.length > 3) __m.length = 3;
return v;
} catch (_e) {
return null;
}
};
/* Design: as long as no part of the store changed, the store that was put together last is used again. */
var last = bbQxStoreLoad.last;
if (last && last.of === BB_QX_STORE_MEMORY && last.ver === window.__bbQxVer && last.local === localRaw && last.durable === durableRaw) return BB_QX_STORE_MEMORY;
var sources = [ BB_QX_STORE_MEMORY, parseStore(localRaw), parseStore(durableRaw) ], out = {
games: {},
teams: {}
};
sources.forEach(function(src) {
if (!src) return;
Object.keys(src).forEach(function(k) { if (k !== "games" && k !== "teams") out[k] = src[k]; });
bbQxTake(out.games, src.games, true);
bbQxTake(out.teams, src.teams);
});
BB_QX_STORE_MEMORY = out;
bbQxStoreLoad.last = { of: out, ver: window.__bbQxVer, local: localRaw, durable: durableRaw };
BB_QX_STORE_STATUS.backend = durableRaw != null ? "IndexedDB" : "IndexedDB/localStorage migration";
BB_QX_STORE_STATUS.readError = null;
BB_QX_STORE_STATUS.persisted = !!(window.bbDurable && window.bbDurable.status && window.bbDurable.status().idbOk) || !!localRaw;
if (!window.__bbQxDurableReadScheduled && window.bbDurable && window.bbDurable.ready) {
window.__bbQxDurableReadScheduled = true;
window.bbDurable.ready().then(function() {
try {
var dr = window.bbDurable.getBig(BB_QX_STORE_KEY);
if (!dr) return;
var d = parseStore(dr);
if (!d) return;
var merged = {
games: {},
teams: {}
};
[ BB_QX_STORE_MEMORY, d ].forEach(function(src) {
Object.keys(src).forEach(function(k) { if (k !== "games" && k !== "teams") merged[k] = src[k]; });
bbQxTake(merged.games, src.games, true);
bbQxTake(merged.teams, src.teams);
});
BB_QX_STORE_MEMORY = merged;
BB_QX_STORE_STATUS.backend = "IndexedDB";
BB_QX_STORE_STATUS.persisted = true;
try {
if (typeof window.bbOmegaRefreshFacts === "function") window.bbOmegaRefreshFacts();
} catch (_e) {}
} catch (_e) {}
}).catch(function() {});
}
return BB_QX_STORE_MEMORY;
} catch (e) {
BB_QX_STORE_STATUS.backend = "memory";
BB_QX_STORE_STATUS.persisted = false;
BB_QX_STORE_STATUS.readError = String(e && e.message || e || "storage read failed");
return BB_QX_STORE_MEMORY;
}
}
/* Design: many games are saved one after the other; their writes of the whole store are collected for a short time. */
function bbQxFlushSoon() {
return new Promise(function(res) {
setTimeout(function() {
bbQxFlushSoon.p = null;
try { Promise.resolve(window.bbDurable.flushBig()).then(res, function() { res(false); }); } catch (_e) { res(false); }
}, 400);
});
}
