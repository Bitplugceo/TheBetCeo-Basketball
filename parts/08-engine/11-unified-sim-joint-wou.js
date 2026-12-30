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
function bbUnifiedCalibrateForecastErrorSamples(values, param, nonNegative) {
var arr = Array.isArray(values) ? values.map(Number).filter(Number.isFinite) : [];
if (!arr.length) return [];
if (!param || param.source !== "verified forecast-error ledger" || !bbStrictFinite(param.forecastErrorSD) || Number(param.forecastErrorSD) <= 0) return arr.slice();
if (arr.length < 2) return arr.slice();
var mean = arr.reduce(function(a, b) {
return a + b;
}, 0) / arr.length;
var variance = arr.reduce(function(a, b) {
var d = b - mean;
return a + d * d;
}, 0) / (arr.length - 1);
var currentSd = Math.sqrt(Math.max(0, variance)), targetSd = Number(param.forecastErrorSD);
if (!(currentSd > 0) || !Number.isFinite(currentSd) || !Number.isFinite(targetSd) || targetSd <= 0) return arr.slice();
var bias = bbStrictFinite(param.bias) ? Number(param.bias) : 0;
if (!Number.isFinite(bias)) bias = 0;
var goal = mean + bias, out = arr.map(function(v) {
var x = goal + (v - mean) * (targetSd / currentSd);
return nonNegative ? Math.max(0, x) : x;
});
if (nonNegative && goal > 0) for (var turn = 0; turn < 60; turn++) {
var extra = out.reduce(function(a, b) { return a + b; }, 0) / out.length - goal;
if (!(extra > 1e-6)) break;
out = out.map(function(x) { return Math.max(0, x - extra); });
}
return out.map(Math.round);
}
function bbUnifiedSimNormShape(values) {
if (!Array.isArray(values) || values.length !== 4 || !values.every(bbStrictFinite)) return null;
var a = values.map(Number);
if (a.length !== 4 || !a.every(function(x) {
return Number.isFinite(x) && x >= 0;
})) return null;
var z = a.reduce(function(x, y) {
return x + y;
}, 0);
return z > 0 ? a.map(function(x) {
return x / z;
}) : null;
}
function bbUnifiedSimMarginSummary(margins, line) {
var vals = (Array.isArray(margins) ? margins : []).map(function(x) {
return bbStrictFinite(x) ? Math.round(Number(x)) + Number(line) : NaN;
});
return bbUnifiedSimSummary(vals, 0);
}
function bbUnifiedSimJointWou(sim, line, side, direction) {
var a = sim && sim.samples && sim.samples.margin, t = sim && sim.samples && sim.samples.ft;
if (!Array.isArray(a) || !Array.isArray(t) || a.length !== t.length || !a.length || !bbStrictFinite(line)) return null;
var win = 0, push = 0, loss = 0, winnerOk = 0, winnerOther = 0, totalSupport = 0, totalOther = 0, totalPush = 0, home = String(side || "").toLowerCase() === "home", over = String(direction || "").toLowerCase() === "over";
var n = 0;
for (var i = 0; i < a.length; i++) {
if (!bbStrictFinite(a[i]) || !bbStrictFinite(t[i])) continue;
n++;
var margin = Number(a[i]), total = Number(t[i]), part = margin === 0 ? .5 : (home ? margin > 0 : margin < 0) ? 1 : 0, onLine = total === Number(line), right = !onLine && (over ? total > Number(line) : total < Number(line));
winnerOk += part;
winnerOther += 1 - part;
if (onLine) totalPush++; else if (right) totalSupport++; else totalOther++;
if (onLine) push += part; else if (right) win += part;
loss += onLine || right ? 1 - part : 1;
}
if (!n) return null;
var d = win + loss, wd = winnerOk + winnerOther, td = totalSupport + totalOther;
return {
n: n,
win: win / n,
push: push / n,
loss: loss / n,
conditionalWin: d ? win / d : NaN,
decisiveN: d,
winnerConditional: wd ? winnerOk / wd : NaN,
totalConditional: td ? totalSupport / td : NaN,
totalPush: totalPush,
winnerN: wd,
totalN: td,
source: "same-game joint simulation"
};
}
