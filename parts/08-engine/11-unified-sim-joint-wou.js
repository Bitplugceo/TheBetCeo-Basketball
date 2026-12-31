/* PART of index.html. */
var BB_UNIFIED_SIM_CONFIG = Object.freeze({
version: "unified_full_market_sim_v4_regulation_periods_ot_inclusive_ft",
simulations: 6e3,
minValid: 5e3,
probabilityTolerance: 1e-9,
directionConfidenceZ: 1.96
});
function bbUnifiedSimClamp(v, lo, hi) {
return Math.max(lo, Math.min(hi, Number(v)));
}
function bbUnifiedSimParam(league, marketKey, fallback) {
try {
var p = typeof bbSignalModelParams === "function" ? bbSignalModelParams(league, marketKey) : null;
var sd = p && Number(p.sd);
if (Number.isFinite(sd) && sd > 0) return {
sd: sd,
source: p.forecastErrorSD != null ? "verified forecast-error ledger" : "league-scaled conservative prior",
forecastErrorSD: bbStrictFinite(p.forecastErrorSD) ? Number(p.forecastErrorSD) : null,
forecastErrorN: Number(p.forecastErrorN || 0),
bias: bbStrictFinite(p.forecastErrorBias) ? Number(p.forecastErrorBias) : 0,
scope: p.forecastErrorScope || null
};
} catch (_e) {}
return {
sd: Number.isFinite(Number(fallback)) && Number(fallback) > 0 ? Number(fallback) : 10,
source: "conservative fallback prior",
forecastErrorSD: null,
forecastErrorN: 0,
bias: 0,
scope: null
};
}
function bbUnifiedSimNormal(rng) {
var u = Math.max(1e-12, rng()), v = rng();
return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}
function bbUnifiedSimSummary(values, line) {
var arr = Array.isArray(values) ? values.filter(bbStrictFinite).map(Number) : [], n = arr.length, hasLine = bbStrictFinite(line);
if (!n) return {
n: 0,
mean: NaN,
sd: NaN,
median: NaN,
p10: NaN,
p90: NaN,
over: NaN,
under: NaN,
push: NaN,
conditionalOver: NaN,
conditionalUnder: NaN,
decisiveN: 0,
overSE: NaN,
underSE: NaN,
pushSE: NaN
};
var sum = 0, sq = 0, ov = 0, un = 0, pu = 0, sorted = arr.slice().sort(function(a, b) {
return a - b;
});
for (var i = 0; i < n; i++) {
var x = arr[i];
sum += x;
sq += x * x;
if (hasLine) {
if (x > Number(line)) ov++; else if (x < Number(line)) un++; else pu++;
}
}
var mean = sum / n, denom = ov + un, pOver = hasLine ? ov / n : NaN, pUnder = hasLine ? un / n : NaN, pPush = hasLine ? pu / n : NaN;
return {
n: n,
mean: mean,
sd: Math.sqrt(Math.max(0, sq / n - mean * mean)),
median: n % 2 ? sorted[Math.floor(n / 2)] : (sorted[n / 2 - 1] + sorted[n / 2]) / 2,
p10: sorted[Math.max(0, Math.ceil(n * .1) - 1)],
p90: sorted[Math.max(0, Math.ceil(n * .9) - 1)],
over: pOver,
under: pUnder,
push: pPush,
conditionalOver: denom ? ov / denom : NaN,
conditionalUnder: denom ? un / denom : NaN,
decisiveN: hasLine ? denom : 0,
overSE: hasLine ? Math.sqrt(pOver * (1 - pOver) / n) : NaN,
underSE: hasLine ? Math.sqrt(pUnder * (1 - pUnder) / n) : NaN,
pushSE: hasLine ? Math.sqrt(pPush * (1 - pPush) / n) : NaN
};
}
