/* PART of index.html. Inside installBBAutonomousLearner, piece 1 of 26. */
function bbALInvalidateCaches(includeRows) {
if (includeRows !== false) {
bbALMarketRowsCache = null;
bbALSettledGateIndexCache = null;
bbALForecastErrorRowsCache.clear();
bbALForecastErrorProfileCache.clear();
bbALTrainingRowsCache.clear();
bbALThresholdEventsCache.clear();
}
bbALInsightsCache = null;
}
function bbALMarkSizeEstimateDirty() {
bbALSizeEstimateDirty = true;
}
function bbALNum(v) {
return typeof v === "number" ? (Number.isFinite(v) ? v : null) : typeof v === "string" && v.trim() !== "" && Number.isFinite(Number(v)) ? Number(v) : null;
}
function bbALDateMs(v) {
    if (v == null || v === "" || typeof v === "boolean") return null;
    if (typeof v === "string" && /^\d{9,13}(\.\d+)?$/.test(v.trim())) v = Number(v); /* a time that was stored as text */
if (typeof v === "number" && Number.isFinite(v)) return v < 1e12 ? v * 1e3 : v;
const n = Date.parse(String(v));
return Number.isFinite(n) ? n : null;
}
function bbALNormalizeName(v) {
let s = String(v || "").trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\u00f8/g, "o").replace(/\u00e6/g, "ae").replace(/\u0142/g, "l").replace(/\u0111/g, "d").replace(/\u00df/g, "ss");
try {
if (typeof normalizeTeamName === "function") s = String(normalizeTeamName(s) || s).toLowerCase();
} catch (_e) {}
return s.replace(/[^\p{L}\p{N}]+/gu, " ").trim().replace(/\s+/g, " ");
}
function bbALEscape(v) {
return String(v == null ? "" : v).replace(/[&<>"']/g, function(c) {
return {
"&": "&amp;",
"<": "&lt;",
">": "&gt;",
'"': "&quot;",
"'": "&#39;"
}[c];
});
}
function bbALSafeClone(value, depth, limits) {
const d = depth == null ? 0 : depth;
const cap = limits || {
nodes: 0,
maxNodes: 1500
};
cap.nodes++;
if (cap.nodes > cap.maxNodes || d > 5) return "[truncated]";
if (value == null || typeof value === "boolean") return value;
if (typeof value === "number") return Number.isFinite(value) ? value : null;
if (typeof value === "string") return value.length > 500 ? value.slice(0, 500) + "…" : value;
if (typeof value === "function" || typeof value === "undefined") return undefined;
if (Array.isArray(value)) return value.slice(0, 60).map(x => bbALSafeClone(x, d + 1, cap));
if (typeof value === "object") {
const out = {};
let count = 0;
for (const k of Object.keys(value)) {
if (k === "__proto__" || k === "constructor" || k === "prototype") continue;
if (++count > 160) {
out.__truncatedKeys = true;
break;
}
const cloned = bbALSafeClone(value[k], d + 1, cap);
if (cloned !== undefined) out[k] = cloned;
}
return out;
}
return String(value);
}
function bbALCanonicalJson(obj) {
const open = new Set, walk = v => {
if (v && typeof v.toJSON === "function") v = v.toJSON();
if (v == null || typeof v !== "object") return typeof v === "bigint" ? JSON.stringify(String(v)) : JSON.stringify(v);
if (open.has(v)) return '"[circle]"';
open.add(v);
const out = Array.isArray(v) ? "[" + v.map(x => walk(x) ?? "null").join(",") + "]" : "{" + Object.keys(v).sort().map(k => [ k, walk(v[k]) ]).filter(p => p[1] !== undefined).map(p => JSON.stringify(p[0]) + ":" + p[1]).join(",") + "}";
open.delete(v);
return out;
};
return walk(obj);
}
function bbALHash(s) {
let h = 2166136261;
const t = String(s || "");
for (let i = 0; i < t.length; i++) {
h ^= t.charCodeAt(i);
h = Math.imul(h, 16777619);
}
return (h >>> 0).toString(36);
}
