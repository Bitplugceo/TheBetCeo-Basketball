/* PART of index.html. */
function bbQuartersOf(side) {
try {
if (side && Number(side.regPeriods) === 2) return null;
var q = side && (side.quarters || side.partials);
if (!q) return null;
var v = [ q.q1 ?? q.partials1, q.q2 ?? q.partials2, q.q3 ?? q.partials3, q.q4 ?? q.partials4 ].map(function(x) {
return x == null || String(x).trim() === "" ? NaN : Number(x);
});
if (!v.every(function(x) {
return Number.isSafeInteger(x) && x >= 0;
})) return null;
var sc = Number(side.score);
if (!(Number.isSafeInteger(sc) && sc > 0)) return null;
if (Number.isFinite(sc) && sc > 0) {
var s4 = v[0] + v[1] + v[2] + v[3], otp = typeof bbSideOtPoints === "function" ? bbSideOtPoints(side) : 0;
if (Math.abs(s4 - sc) >= .5 && !(otp > 0 && Math.abs(s4 + otp - sc) < .5)) return null;
}
return v;
} catch (_eQ) {
return null;
}
}
function bbQuartersFromArr(arr, total) {
if (!Array.isArray(arr) || arr.length !== 4 || !arr.every(function(x) {
return Number.isSafeInteger(x) && x >= 0;
})) return null;
return Math.abs(arr[0] + arr[1] + arr[2] + arr[3] - Number(total)) < .5 ? arr : null;
}
function bbLast5FillQuarterBoxes(entries) {
var ok = (entries || []).filter(function(e) {
return e && Array.isArray(e.aQ) && Array.isArray(e.bQ) && e.aQ.length === 4 && e.bQ.length === 4;
});
var set = function(id, arr) {
var el = document.getElementById(id);
if (el) el.value = arr.slice(0, BB_H2H_WINDOW).join(",");
};
BB_H2H_Q_IDS.forEach(function(id) {
var el = document.getElementById(id);
if (el) el.value = "";
});
if (ok.length < 2) return ok.length;
for (var i = 0; i < 4; i++) {
set("aQ" + (i + 1) + "H2H", ok.map(function(e) {
return e.aQ[i];
}));
set("bQ" + (i + 1) + "H2H", ok.map(function(e) {
return e.bQ[i];
}));
}
var tots = ok.map(function(e) {
return e.aQ.map(function(x, i) {
return x + e.bQ[i];
});
});
set("hqH2H", tots.map(function(t) {
return Math.max.apply(null, t);
}));
set("lqH2H", tots.map(function(t) {
return Math.min.apply(null, t);
}));
return ok.length;
}
function bbH2HStrictScoreInt(value) {
if (value == null || typeof value === "boolean" || String(value).trim() === "") return NaN;
var n = Number(value);
return Number.isSafeInteger(n) && n >= 0 ? n : NaN;
}
function bbH2HValidatedQuarterPair(aRaw, bRaw, regARaw, regBRaw) {
if (!Array.isArray(aRaw) || !Array.isArray(bRaw) || aRaw.length !== 4 || bRaw.length !== 4) return null;
var a = aRaw.map(bbH2HStrictScoreInt), b = bRaw.map(bbH2HStrictScoreInt);
var regA = bbH2HStrictScoreInt(regARaw), regB = bbH2HStrictScoreInt(regBRaw);
if (!a.every(Number.isSafeInteger) || !b.every(Number.isSafeInteger) || !Number.isSafeInteger(regA) || !Number.isSafeInteger(regB)) return null;
if (a.reduce(function(x, y) {
return x + y;
}, 0) !== regA || b.reduce(function(x, y) {
return x + y;
}, 0) !== regB) return null;
return {
a: a,
b: b,
regulationA: regA,
regulationB: regB
};
}
