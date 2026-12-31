/* PART of index.html. */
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
