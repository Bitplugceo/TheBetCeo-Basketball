/* PART of index.html. */
(function() {
if (typeof window.engineDebug === "function") return;
var queue = window.__BB_EARLY_DEBUG_QUEUE__ = [];
function earlyEngineDebug(message, extra) {
try {
queue.push({
message: String(message),
extra: extra === undefined ? null : extra,
at: Date.now()
});
if (queue.length > 50) queue.shift();
console.warn("[BB Engine early log]", String(message), extra);
} catch (_earlyLogError) {}
}
earlyEngineDebug.__bbEarly = true;
window.engineDebug = earlyEngineDebug;
var attempts = 0;
(function replay() {
try {
if (typeof window.engineDebug === "function" && !window.engineDebug.__bbEarly) {
queue.splice(0).forEach(function(q) {
try {
window.engineDebug(q.message, q.extra);
} catch (_replayError) {}
});
return;
}
} catch (_replayOuter) {}
if (++attempts < 60) setTimeout(replay, 250);
})();
})();
var BB_MON_SHORT = [ "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec" ];
function bbToDate12(v) {
if (v === null || v === undefined || v === "") return null;
if (v instanceof Date || Object.prototype.toString.call(v) === "[object Date]") return Number.isFinite(v.getTime()) ? new Date(v.getTime()) : null;
if (typeof v === "number" || typeof v === "string" && /^\d+$/.test(v.trim())) {
var raw = String(v).trim();
if (/^\d{8}$/.test(raw)) {
var yy = Number(raw.slice(0, 4)), mm = Number(raw.slice(4, 6)), dd = Number(raw.slice(6, 8));
if (yy < 1900 || yy > 2100 || mm < 1 || mm > 12 || dd < 1 || dd > 31) return null;
var compactDate = new Date(yy, mm - 1, dd);
if (compactDate.getFullYear() !== yy || compactDate.getMonth() !== mm - 1 || compactDate.getDate() !== dd) return null;
return compactDate;
}
if (!/^\d{9,10}$/.test(raw) && !/^\d{13}$/.test(raw)) return null;
var n = Number(raw);
if (!Number.isFinite(n)) return null;
var epochMs = /^\d{13}$/.test(raw) ? n : n * 1e3;
var epochDate = new Date(epochMs);
return Number.isFinite(epochDate.getTime()) ? epochDate : null;
}
if (typeof v !== "string") return null;
var isoText = v.trim();
if (!/^\d{4}-\d{2}-\d{2}(?:[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d{1,9})?)?)?(?:Z|[+-]\d{2}:?\d{2})?$/.test(isoText)) return null;
var d = new Date(isoText);
if (!Number.isFinite(d.getTime())) return null;
var ym = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoText);
if (ym) {
var chk = new Date(Date.UTC(Number(ym[1]), Number(ym[2]) - 1, Number(ym[3])));
if (chk.getUTCFullYear() !== Number(ym[1]) || chk.getUTCMonth() !== Number(ym[2]) - 1 || chk.getUTCDate() !== Number(ym[3])) return null;
if (isoText.length === 10) return new Date(Number(ym[1]), Number(ym[2]) - 1, Number(ym[3]));
}
return d;
}
function bbFmt12Time(v, withSeconds) {
var d = bbToDate12(v);
if (!d) return "time not known";
var h = d.getHours(), ap = h >= 12 ? "PM" : "AM";
h = h % 12;
if (h === 0) h = 12;
return h + ":" + String(d.getMinutes()).padStart(2, "0") + (withSeconds ? ":" + String(d.getSeconds()).padStart(2, "0") : "") + " " + ap;
}
function bbFmt12DateTime(v) {
var d = bbToDate12(v);
if (!d) return "time not known";
return d.getDate() + " " + BB_MON_SHORT[d.getMonth()] + " " + d.getFullYear() + " at " + bbFmt12Time(d);
}
