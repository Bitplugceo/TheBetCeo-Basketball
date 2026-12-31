/* PART of index.html. */
var q1Sd = NaN;
if (q1Window.length) {
var q1Avg = q1Window.reduce(function(a, b) {
return a + b;
}, 0) / q1Window.length;
q1Sd = Math.sqrt(q1Window.reduce(function(a, b) {
return a + (b - q1Avg) * (b - q1Avg);
}, 0) / q1Window.length);
}
return {
shape: out.map(function(v) {
return v / sum;
}),
n: n,
lambda: lam,
q1Mean: q1Mean,
q1Sd: q1Sd,
periodIndex: _periodIndex,
windowMode: bbLastWindowMode(league || "", "q" + (_periodIndex + 1)),
scoreMode: mode,
opponentAdjustedGames: adjustedGames,
opponentAdjustmentEnabled: !!(opponentContext && opponentContext.ok)
};
}
function bbQxRng(seed) {
var a = seed >>> 0;
return function() {
a = a + 1831565813 >>> 0;
var t = a;
t = Math.imul(t ^ t >>> 15, t | 1);
t ^= t + Math.imul(t ^ t >>> 7, t | 61);
return ((t ^ t >>> 14) >>> 0) / 4294967296;
};
}
function bbQxSeedOf(str) {
var h = 2166136261;
for (var i = 0; i < str.length; i++) {
h ^= str.charCodeAt(i);
h = Math.imul(h, 16777619);
}
return h >>> 0;
}
function bbQxSummarise(arr, line, calArr) {
arr = Array.isArray(arr) ? arr.filter(bbStrictFinite).map(Number) : [];
var n = arr.length, sum = 0, sq = 0, over = 0, under = 0, i, v;
var sorted = arr.slice().sort(function(a, b) {
return a - b;
});
if (!n) return {
mean: NaN,
sd: NaN,
median: NaN,
p10: NaN,
p90: NaN,
pOver: NaN,
pUnder: NaN,
pushRate: NaN,
pOverCal: NaN,
pUnderCal: NaN
};
for (i = 0; i < n; i++) {
v = arr[i];
sum += v;
sq += v * v;
if (Number.isFinite(line)) {
if (v > line) over++; else if (v < line) under++;
}
}
var mean = sum / n, sd = Math.sqrt(Math.max(0, sq / n - mean * mean));
var dec = over + under, pO = dec > 0 ? over / dec : NaN, pU = dec > 0 ? under / dec : NaN;
var cOver = 0, cUnder = 0;
if (calArr && Number.isFinite(line)) {
calArr.forEach(function(x) {
if (x > line) cOver++; else if (x < line) cUnder++;
});
}
var cd = cOver + cUnder;
return {
mean: mean,
sd: sd,
median: n % 2 ? sorted[Math.floor(n / 2)] : (sorted[n / 2 - 1] + sorted[n / 2]) / 2,
p10: sorted[Math.max(0, Math.ceil(n * .1) - 1)],
p90: sorted[Math.max(0, Math.ceil(n * .9) - 1)],
pOver: pO,
pUnder: pU,
pushRate: Number.isFinite(line) ? (n - dec) / n : NaN,
pOverCal: cd ? cOver / cd : NaN,
pUnderCal: cd ? cUnder / cd : NaN
};
}
