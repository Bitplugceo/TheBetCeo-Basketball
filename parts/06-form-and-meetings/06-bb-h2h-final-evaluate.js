/* PART of index.html. */
var BB_H2H_FINAL = {
enabled: true,
window: BB_H2H_WINDOW,
minMeetings: 2
};
function bbH2HFinalFin(x) {
return bbStrictFinite(x) && Number(x) >= 0;
}
function bbH2HFinalQ4(arr) {
return Array.isArray(arr) && arr.length >= 4 && arr.slice(0, 4).every(function(x) { return bbH2HFinalFin(x) && Number.isSafeInteger(Number(x)) && Number(x) >= 0; });
}
function bbH2HFinalFT(e) {
if (bbH2HFinalFin(e.aFT) && bbH2HFinalFin(e.bFT)) return {
a: Number(e.aFT),
b: Number(e.bFT)
};
if (e.ot === true || e.overtime === true) return null;
if (bbH2HFinalFin(e.aFull) && bbH2HFinalFin(e.bFull)) return {
a: Number(e.aFull),
b: Number(e.bFull)
};
return null;
}
function bbH2HFinalRowValue(e, mk) {
var isA = /_a$/.test(mk), isB = /_b$/.test(mk), v = NaN;
if (/^q[1-4]|^[hl]q$/.test(mk)) {
var ftQ = bbH2HFinalFT(e), sumQ = function(q) { return q.slice(0, 4).reduce(function(z, x) { return z + Number(x); }, 0); };
if (!ftQ || !bbH2HFinalQ4(e.aQ) || !bbH2HFinalQ4(e.bQ) || Math.abs(sumQ(e.aQ) - ftQ.a) >= .5 || Math.abs(sumQ(e.bQ) - ftQ.b) >= .5) return NaN;
}
if (/^q[1-4]$/.test(mk) || mk === "hq" || mk === "lq") {
if (!bbH2HFinalQ4(e.aQ) || !bbH2HFinalQ4(e.bQ)) return NaN;
v = bbQxActualFromQuarters(mk, e.aQ.slice(0, 4).map(function(x, i) {
return Number(x) + Number(e.bQ[i]);
}));
} else if (/^q1_team_[ab]$/.test(mk)) {
if (!bbH2HFinalQ4(e.aQ) || !bbH2HFinalQ4(e.bQ)) return NaN;
v = isA ? Number(e.aQ[0]) : Number(e.bQ[0]);
} else if (mk === "h2") {
var a2 = NaN, b2 = NaN;
if (bbH2HFinalQ4(e.aQ) && bbH2HFinalQ4(e.bQ) && bbH2HFinalFin(e.aFT) && bbH2HFinalFin(e.bFT) && Math.abs(e.aQ.slice(0, 4).reduce(function(z, x) {
return z + Number(x);
}, 0) - Number(e.aFT)) < .5 && Math.abs(e.bQ.slice(0, 4).reduce(function(z, x) {
return z + Number(x);
}, 0) - Number(e.bFT)) < .5) {
a2 = Number(e.aQ[2]) + Number(e.aQ[3]);
b2 = Number(e.bQ[2]) + Number(e.bQ[3]);
} else if (bbH2HFinalFin(e.aH2) && bbH2HFinalFin(e.bH2)) {
a2 = Number(e.aH2);
b2 = Number(e.bH2);
}
if (!Number.isFinite(a2) || !Number.isFinite(b2)) return NaN;
v = a2 + b2;
} else if (mk === "h1" || mk === "h1_team_a" || mk === "h1_team_b") {
if (!e.hasH1 || !bbH2HFinalFin(e.aH1) || !bbH2HFinalFin(e.bH1)) return NaN;
var ftH = bbH2HFinalFT(e);
if (!Number.isInteger(Number(e.aH1)) || !Number.isInteger(Number(e.bH1)) || Number(e.aH1) < 0 || Number(e.bH1) < 0 || ftH && (Number(e.aH1) > ftH.a || Number(e.bH1) > ftH.b)) return NaN;
v = isA ? Number(e.aH1) : isB ? Number(e.bH1) : Number(e.aH1) + Number(e.bH1);
} else if (mk === "ft" || mk === "team_a" || mk === "team_b") {
var ft = bbH2HFinalFT(e);
if (!ft) return NaN;
v = isA ? ft.a : isB ? ft.b : ft.a + ft.b;
}
return bbH2HFinalFin(v) ? Number(v) : NaN;
}
