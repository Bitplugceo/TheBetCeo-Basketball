/* PART of index.html. */
try {
if (typeof window !== "undefined" && typeof window.addEventListener === "function") {
window.addEventListener("storage", function(ev) {
if (!ev || ev.key === "BB_TEAM_RESULTS_V1" || ev.key === "BB_QX_STORE_V1") bbQxIndexInvalidate();
});
}
} catch (_bbQxCacheListenerError) {}
function bbIsOtEvent(ev) {
if (!ev || typeof ev !== "object") return false;
return String(ev.status && ev.status.type || "") === "afterExtraTime" || Number(ev.homeScore && ev.homeScore.overtime) > 0 || Number(ev.awayScore && ev.awayScore.overtime) > 0;
}
function bbSeasonKeyOf(rec) {
return rec.ut + "|" + rec.se;
}
function bbPerVal(rec, isHome, period, regulationPeriods) {
if (period === "ft") {
var ft = Number(isHome ? rec.hr : rec.ar);
return Number.isSafeInteger(ft) && ft >= 0 ? ft : NaN;
}
var p = isHome ? rec.hp : rec.ap;
if (!p) return NaN;
var g = function(i) {
return p[i] == null ? NaN : Number(p[i]);
};
var reg = Number(isHome ? rec.hr : rec.ar);
if (!Number.isSafeInteger(reg) || reg < 0) return NaN;
if (/^q[1-4]$/.test(String(period || ""))) {
if (regulationPeriods !== 4) return NaN;
var qIndex = Number(String(period).slice(1)) - 1;
var qValues = [ g(0), g(1), g(2), g(3) ];
if (!qValues.every(function(x) {
return Number.isSafeInteger(x) && x >= 0;
})) return NaN;
if (Math.abs(qValues.reduce(function(a, b) {
return a + b;
}, 0) - reg) >= .5) return NaN;
return qValues[qIndex];
}
if (period === "h1") {
var p1 = g(0), p2 = g(1);
if (!Number.isSafeInteger(p1) || !Number.isSafeInteger(p2) || p1 < 0 || p2 < 0) return NaN;
if ((regulationPeriods === 2 || p.length < 4) && Math.abs(p1 + p2 - reg) < .5) return p1;
var p3 = g(2), p4 = g(3);
if (Number.isSafeInteger(p3) && Number.isSafeInteger(p4) && p3 >= 0 && p4 >= 0 && Math.abs(p1 + p2 + p3 + p4 - reg) < .5) return p1 + p2;
return NaN;
}
if (period === "h2") {
if (regulationPeriods === 2) {
var h1 = g(0), h2 = g(1);
return Number.isSafeInteger(h1) && Number.isSafeInteger(h2) && h1 >= 0 && h2 >= 0 && Math.abs(h1 + h2 - reg) < .5 ? h2 : NaN;
}
if (regulationPeriods === 4) {
var q1 = g(0), q2 = g(1), q3 = g(2), q4 = g(3);
return [ q1, q2, q3, q4 ].every(function(x) {
return Number.isSafeInteger(x) && x >= 0;
}) && Math.abs(q1 + q2 + q3 + q4 - reg) < .5 ? q3 + q4 : NaN;
}
return NaN;
}
return NaN;
}
