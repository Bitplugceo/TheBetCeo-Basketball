/* PART of index.html. */
/* LOCKED INPUT srQuartersFromPeriods: owner order, do not change. */
function srQuartersFromPeriods(per) {
if (!per) return null;
var h = [], a = [], hot = [], aot = [];
for (var i = 1; i <= 8; i++) {
var p = per["p" + i];
if (!p || p.home == null || p.away == null || !bbStrictFinite(p.home) || !bbStrictFinite(p.away) || !Number.isSafeInteger(Number(p.home)) || !Number.isSafeInteger(Number(p.away)) || Number(p.home) < 0 || Number(p.away) < 0) break;
if (i <= 4) {
h.push(Number(p.home));
a.push(Number(p.away));
} else {
hot.push(Number(p.home));
aot.push(Number(p.away));
}
}
if (h.length !== 4 || a.length !== 4 || hot.length !== aot.length) return null;
var regH = h.reduce(function(x, y) {
return x + y;
}, 0), regA = a.reduce(function(x, y) {
return x + y;
}, 0);
if (per.ot && bbStrictFinite(per.ot.home) && bbStrictFinite(per.ot.away)) {
var oH = Number(per.ot.home), oA = Number(per.ot.away);
/* a team may score nothing in an overtime; half points are none */
if (hot.length === 0 && Number.isSafeInteger(oH) && Number.isSafeInteger(oA) && oH >= regH && oA >= regA && (oH > regH || oA > regA)) {
hot.push(oH - regH);
aot.push(oA - regA);
}
}
return {
h: h,
a: a,
hot: hot,
aot: aot
};
}
/* END LOCKED INPUT */
/* LOCKED INPUT srSetQuarterDetail: owner order, do not change. */
function srSetQuarterDetail(side, regulation, overtime) {
if (!side || !Array.isArray(regulation) || regulation.length !== 4) return false;
var q = {
q1: regulation[0],
q2: regulation[1],
q3: regulation[2],
q4: regulation[3]
};
(Array.isArray(overtime) ? overtime : []).forEach(function(v, i) {
q["ot" + (i + 1)] = v;
});
side.quarters = q;
return true;
}
/* END LOCKED INPUT */
/* LOCKED INPUT srSideRegulationPeriodsVerified: owner order, do not change. */
function srSideRegulationPeriodsVerified(side, game) {
if (!srSideHas4(side)) return false;
var q = side.quarters || side.partials || {};
var reg = [ q.q1, q.q2, q.q3, q.q4 ].map(Number);
if (!reg.every(function(v) {
return Number.isSafeInteger(v) && v >= 0;
})) return false;
var final = Number(side.score), regTotal = reg.reduce(function(a, b) {
return a + b;
}, 0);
if (!Number.isSafeInteger(final) || final <= 0 || regTotal > final) return false;
var gap = final - regTotal, extras = [];
for (var i = 1; i <= 4; i++) {
var raw = q["ot" + i];
if (raw == null || String(raw).trim() === "") break;
var v = Number(raw);
if (!Number.isSafeInteger(v) || v < 0) return false;
extras.push(v);
}
if (extras.length) return extras.reduce(function(a, b) {
return a + b;
}, 0) === gap;
return gap === 0 || gap <= 60 && (game && game.overtime === true || side.overtime === true); /* no overtime brings a team more than 60 points */
}
/* END LOCKED INPUT */
/* LOCKED INPUT srGameRegulationPeriodsVerified: owner order, do not change. */
function srGameRegulationPeriodsVerified(game) {
return !!game && srSideRegulationPeriodsVerified(game.home, game) && srSideRegulationPeriodsVerified(game.away, game);
}
/* END LOCKED INPUT */
