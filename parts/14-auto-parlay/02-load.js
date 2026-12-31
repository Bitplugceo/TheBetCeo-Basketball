/* PART of index.html. Inside , piece 1 of 15. */
(function(root) {
"use strict";
var LS_KEY = "BB_AUTOPARLAY_V1";
var S = null;
root.__apRunning = function() { return !!ctx.running; };
var ctx = {
want: false,
running: false,
wake: null,
loadedKey: "",
lastErr: "",
fullView: false,
showAllRows: false,
showAllDk: ""
};
function $(id) {
return document.getElementById(id);
}
function sleep(ms) {
return new Promise(function(r) {
setTimeout(r, ms);
});
}
function esc(s) {
return String(s == null ? "" : s).replace(/[&<>"']/g, function(c) {
return {
"&": "&amp;",
"<": "&lt;",
">": "&gt;",
'"': "&quot;",
"'": "&#39;"
}[c];
});
}
function fin(x) {
return typeof x === "number" && isFinite(x) || typeof x === "string" && x.trim() !== "" && isFinite(Number(x));
}
function clampInt(v, lo, hi, d) {
var n = parseInt(v, 10);
if (!isFinite(n)) return d;
return Math.max(lo, Math.min(hi, n));
}
async function waitFor(fn, timeoutMs, stepMs) {
var t0 = Date.now();
for (;;) {
var v = null;
try {
v = fn();
} catch (e) {
v = null;
}
if (v) return true;
if (Date.now() - t0 > timeoutMs) return false;
await sleep(stepMs || 150);
}
}
function withTimeout(p, ms) {
return Promise.race([ Promise.resolve(p), sleep(ms).then(function() {
return "__timeout__";
}) ]);
}
function dayKeyOf(offset) {
if (typeof getLocalDateKey === "function") return getLocalDateKey(offset);
var d = new Date;
d.setHours(12, 0, 0, 0);
d.setDate(d.getDate() + offset);
return "" + d.getFullYear() + String(d.getMonth() + 1).padStart(2, "0") + String(d.getDate()).padStart(2, "0");
}
function keyToOffset(key) {
var m = String(key || "").match(/^(\d{4})(\d{2})(\d{2})$/);
if (!m) return NaN;
var a = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12, 0, 0, 0), b = new Date;
if (a.getMonth() !== Number(m[2]) - 1 || a.getDate() !== Number(m[3])) return NaN;
b.setHours(12, 0, 0, 0);
return Math.round((a - b) / 864e5);
}
function startMs(g) {
var vals = g ? [ g.eventDate, g.startTime, g.kickoffTime, g.scheduledAt ] : [];
for (var i = 0; i < vals.length; i++) {
var v = vals[i];
if (v == null || v === "") continue;
var text = String(v).trim();
if (/^(?:19|20)\d{6}$/.test(text) || /^\d{4}-\d{2}-\d{2}$/.test(text)) continue;
var hasClock = /^\d{10,13}$/.test(text) || /(?:T|\s)\d{1,2}:\d{2}/.test(text);
if (!hasClock) continue;
var t = typeof bbParseEventTimeMs === "function" ? bbParseEventTimeMs(v) : Date.parse(text);
if (!isFinite(t)) t = Date.parse(text.replace(/^(\d{4}-\d{2}-\d{2})\s+(\d{2}:\d{2})/, "$1T$2"));
if (isFinite(t) && t > 0) return t;
}
return NaN;
}
var AP_KICKOFF_SAFETY_MS = 60 * 1e3;
function kickoffGate(g, providerData, nowValue) {
var now = nowValue != null && Number.isFinite(Number(nowValue)) ? Number(nowValue) : Date.now();
