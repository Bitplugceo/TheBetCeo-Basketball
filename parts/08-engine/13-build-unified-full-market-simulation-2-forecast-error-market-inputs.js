/* PART of index.html. Inside bbBuildUnifiedFullMarketSimulation, piece 2 of 3. */
if (p1QuarterSplitReason) quarterEnabled = false;
var qCal = opts.quarterTeamCorrectionDeltas || null;
var betterIn = opts.better && opts.better.own && opts.better.game ? opts.better : null, betterQ = null, ownSplits = null;
if (quarterEnabled && qCal) {
var clampShare = function(x) {
return Math.max(.05, Math.min(.95, x));
};
var whole = function(l) { return [ 0, 1, 2, 3 ].map(function(i) { return Array.isArray(l) && bbStrictFinite(l[i]) ? Number(l[i]) : 0; }); };
var qa = whole(qCal.teamA), qb = whole(qCal.teamB);
var dA12 = (Number(qa[0] || 0) - Number(qa[1] || 0)) / 2, dA34 = (Number(qa[2] || 0) - Number(qa[3] || 0)) / 2;
var dB12 = (Number(qb[0] || 0) - Number(qb[1] || 0)) / 2, dB34 = (Number(qb[2] || 0) - Number(qb[3] || 0)) / 2;
/* with the better number the halves are other ones already; what a proven setting adds belongs to the last-five halves */
var ownHalf = function(k, v) { return betterIn && betterIn.on && bbStrictFinite(betterIn.own[k]) ? Number(betterIn.own[k]) : v; }, ownA1 = ownHalf("a1", h1BaseA), ownB1 = ownHalf("b1", h1BaseB);
if (Number.isFinite(ownA1) && ownA1 > 0) splitA12 = clampShare(splitA12 + dA12 / ownA1);
if (Number.isFinite(ownB1) && ownB1 > 0) splitB12 = clampShare(splitB12 + dB12 / ownB1);
var h2BaseA = betterIn && betterIn.on ? ownHalf("a2", NaN) : hasH2 ? h2MeanA : Number.isFinite(h1BaseA) ? Math.max(0, aMean - h1BaseA) : NaN;
var h2BaseB = betterIn && betterIn.on ? ownHalf("b2", NaN) : hasH2 ? h2MeanB : Number.isFinite(h1BaseB) ? Math.max(0, bMean - h1BaseB) : NaN;
if (Number.isFinite(h2BaseA) && h2BaseA > 0) splitA34 = clampShare(splitA34 + dA34 / h2BaseA);
if (Number.isFinite(h2BaseB) && h2BaseB > 0) splitB34 = clampShare(splitB34 + dB34 / h2BaseB);
}
if (quarterEnabled && betterIn) {
betterQ = window.BBEvidence.betterQuarters([ splitA12, splitA34, splitB12, splitB34 ], betterIn.own, betterIn.game, betterIn.numbers);
if (betterQ && betterIn.on) { ownSplits = [ splitA12, splitA34, splitB12, splitB34 ]; splitA12 = betterQ.shares[0]; splitA34 = betterQ.shares[1]; splitB12 = betterQ.shares[2]; splitB34 = betterQ.shares[3]; }
}
for (var d = 0; d < n; d++) {
if (d > 0 && d % 250 === 0) {
await new Promise(function(resolve) {
setTimeout(resolve, 0);
});
if (typeof opts.shouldAbort === "function" && opts.shouldAbort()) return fail("simulation_cancelled_by_new_fixture_or_run");
if (typeof opts.onProgress === "function") {
try {
opts.onProgress({
completed: d,
total: n,
fraction: d / Math.max(1, n)
});
} catch (_progressErr) {}
}
}
if (d === 0 && typeof opts.onProgress === "function") {
try {
opts.onProgress({
completed: 0,
total: n,
fraction: 0
});
} catch (_progressStartErr) {}
}
var zA = bbUnifiedSimNormal(rng), zB = rho * zA + Math.sqrt(Math.max(0, 1 - rho * rho)) * bbUnifiedSimNormal(rng);
var regulationA = Math.max(0, Math.round(aMean + zA * aP.sd)), regulationB = Math.max(0, Math.round(bMean + zB * bP.sd));
var fullA = regulationA + _otTeamA, fullB = regulationB + _otTeamB;
samples.regulation_team_a.push(regulationA);
samples.regulation_team_b.push(regulationB);
var h1A = NaN, h1B = NaN, h2A = NaN, h2B = NaN;
if (useH1) {
var hzA = bbUnifiedSimNormal(rng), hzB = h1Rho * hzA + Math.sqrt(Math.max(0, 1 - h1Rho * h1Rho)) * bbUnifiedSimNormal(rng);
var h1SeedA = Math.max(.01, h1MeanA + hzA * h1aP.sd), h1SeedB = Math.max(.01, h1MeanB + hzB * h1bP.sd);
{
var h2SeedA = Math.max(.01, h2MeanA + bbUnifiedSimNormal(rng) * h2SplitSdA), h2SeedB = Math.max(.01, h2MeanB + bbUnifiedSimNormal(rng) * h2SplitSdB);
h1A = Math.max(0, Math.min(regulationA, Math.round(regulationA * h1SeedA / (h1SeedA + h2SeedA))));
h1B = Math.max(0, Math.min(regulationB, Math.round(regulationB * h1SeedB / (h1SeedB + h2SeedB))));
}
h2A = regulationA - h1A;
h2B = regulationB - h1B;
samples.h1_team_a.push(h1A);
samples.h1_team_b.push(h1B);
samples.h1.push(h1A + h1B);
samples.h2.push(h2A + h2B);
} else if (hasH2) {
h2A = Math.max(0, Math.min(regulationA, Math.round(h2MeanA + bbUnifiedSimNormal(rng) * h2SplitSdA)));
h2B = Math.max(0, Math.min(regulationB, Math.round(h2MeanB + bbUnifiedSimNormal(rng) * h2SplitSdB)));
h1A = regulationA - h2A;
h1B = regulationB - h2B;
samples.h1.push(h1A + h1B);
samples.h1_team_a.push(h1A);
samples.h1_team_b.push(h1B);
samples.h2.push(h2A + h2B);
}
if (Number.isFinite(h2A) && Number.isFinite(h2B)) {
samples.h2_team_a.push(h2A);
samples.h2_team_b.push(h2B);
}
samples.team_a.push(fullA);
samples.team_b.push(fullB);
samples.ft.push(fullA + fullB);
samples.margin.push(fullA - fullB);
samples.winner_margin.push(fullA - fullB);
samples.handicap_margin.push(fullA - fullB);
if (quarterEnabled) {
var qTeamA = [ 0, 0, 0, 0 ], qTeamB = [ 0, 0, 0, 0 ];
if (useH1 || hasH2) {
var q1A = Math.max(0, Math.min(h1A, Math.round(h1A * splitA12 + bbUnifiedSimNormal(quarterRng) * quarterNoise(qAParam.sd, splitA12, h1aP.sd))));
var q2A = h1A - q1A;
var q1B = Math.max(0, Math.min(h1B, Math.round(h1B * splitB12 + bbUnifiedSimNormal(quarterRng) * quarterNoise(qBParam.sd, splitB12, h1bP.sd))));
var q2B = h1B - q1B;
var q3ScaleA = quarterNoise(q34TeamSd, splitA34, h2TeamSd);
var q3ScaleB = quarterNoise(q34TeamSd, splitB34, h2TeamSd);
var q3A = Math.max(0, Math.min(h2A, Math.round(h2A * splitA34 + bbUnifiedSimNormal(quarterRng) * q3ScaleA)));
var q4A = h2A - q3A;
var q3B = Math.max(0, Math.min(h2B, Math.round(h2B * splitB34 + bbUnifiedSimNormal(quarterRng) * q3ScaleB)));
var q4B = h2B - q3B;
qTeamA = [ q1A, q2A, q3A, q4A ];
qTeamB = [ q1B, q2B, q3B, q4B ];
} else {
var remainA = regulationA, remainB = regulationB, remShapeA = 1, remShapeB = 1;
for (var qidx = 0; qidx < 3; qidx++) {
var shA = Number(aShape[qidx]) / Math.max(1e-9, remShapeA), shB = Number(bShape[qidx]) / Math.max(1e-9, remShapeB);
var qNoiseA = Math.max(2, aP.sd * .28), qNoiseB = Math.max(2, bP.sd * .28);
qTeamA[qidx] = Math.max(0, Math.min(remainA, Math.round(remainA * shA + bbUnifiedSimNormal(quarterRng) * qNoiseA)));
qTeamB[qidx] = Math.max(0, Math.min(remainB, Math.round(remainB * shB + bbUnifiedSimNormal(quarterRng) * qNoiseB)));
remainA -= qTeamA[qidx];
remainB -= qTeamB[qidx];
remShapeA -= Number(aShape[qidx]);
remShapeB -= Number(bShape[qidx]);
}
qTeamA[3] = remainA;
qTeamB[3] = remainB;
}
var qTotals = [ 0, 1, 2, 3 ].map(function(qi) {
return qTeamA[qi] + qTeamB[qi];
});
for (var qi = 0; qi < 4; qi++) {
samples["q" + (qi + 1)].push(qTotals[qi]);
samples["q" + (qi + 1) + "_team_a"].push(qTeamA[qi]);
samples["q" + (qi + 1) + "_team_b"].push(qTeamB[qi]);
}
var highQuarter = Math.max.apply(null, qTotals), lowQuarter = Math.min.apply(null, qTotals);
samples.hq.push(Math.max(0, highQuarter));
samples.lq.push(Math.max(0, lowQuarter));
}
}
if (typeof opts.shouldAbort === "function" && opts.shouldAbort()) return fail("simulation_cancelled_by_new_fixture_or_run");
if (typeof opts.onProgress === "function") {
try {
opts.onProgress({
completed: n,
total: n,
fraction: 1
});
} catch (_progressDoneErr) {}
}
var L = opts.lines || {}, markets = {}, marketSamples = {};
var marketParams = {
ft: ftP,
team_a: aP,
team_b: bP,
h1: h1P,
h2: h2TotalP,
h1_team_a: h1aP,
h1_team_b: h1bP,
q1: q1TotalP,
q2: q2TotalP,
q3: q3TotalP,
q4: q4TotalP,
hq: hqP,
lq: lqP
};
Object.keys(qTeamParams).forEach(function(mk) {
marketParams[mk] = qTeamParams[mk];
});
Object.keys(marketParams).forEach(function(mk) {
if (!Array.isArray(samples[mk])) return;
if (!_otFormatKnown && (mk === "ft" || mk === "team_a" || mk === "team_b")) return;
marketSamples[mk] = bbUnifiedCalibrateForecastErrorSamples(samples[mk], marketParams[mk], true);
});
if (_otFormatKnown && Array.isArray(marketSamples.team_a) && Array.isArray(marketSamples.team_b)) {
const _nJoint = Math.min(marketSamples.team_a.length, marketSamples.team_b.length, samples.regulation_team_a.length, samples.regulation_team_b.length);
const _allocPair = function(total, firstRaw, secondRaw) {
const t = Math.max(0, Math.round(Number(total)));
const a = Math.max(0, Number(firstRaw) || 0), b = Math.max(0, Number(secondRaw) || 0), den = a + b;
if (!(den > 0)) return [ Math.round(t / 2), t - Math.round(t / 2) ];
const first = Math.max(0, Math.min(t, Math.round(t * a / den)));
return [ first, t - first ];
};
for (let i = 0; i < _nJoint; i++) {
const _adjA = Math.max(0, Math.round(Number(marketSamples.team_a[i])));
const _adjB = Math.max(0, Math.round(Number(marketSamples.team_b[i])));
const _rawA = Number(samples.regulation_team_a[i]), _rawB = Number(samples.regulation_team_b[i]);
marketSamples.team_a[i] = _adjA;
marketSamples.team_b[i] = _adjB;
marketSamples.ft[i] = _adjA + _adjB;
const _rawH1A = Number(samples.h1_team_a[i]), _rawH1B = Number(samples.h1_team_b[i]);
if (Array.isArray(samples.h1_team_a) && samples.h1_team_a.length > i && Array.isArray(samples.h1_team_b) && samples.h1_team_b.length > i) {
const _h1A = _allocPair(_adjA, _rawH1A, Math.max(0, _rawA - _rawH1A))[0];
const _h1B = _allocPair(_adjB, _rawH1B, Math.max(0, _rawB - _rawH1B))[0];
marketSamples.h1_team_a = marketSamples.h1_team_a || [];
marketSamples.h1_team_b = marketSamples.h1_team_b || [];
marketSamples.h1_team_a[i] = _h1A;
marketSamples.h1_team_b[i] = _h1B;
marketSamples.h1[i] = _h1A + _h1B;
marketSamples.h2[i] = _adjA - _h1A + (_adjB - _h1B);
}
if (periods === 4 && quarterEnabled) {
const _qa = [ 1, 2, 3, 4 ].map(q => Number(samples["q" + q + "_team_a"][i] || 0));
const _qb = [ 1, 2, 3, 4 ].map(q => Number(samples["q" + q + "_team_b"][i] || 0));
const _h1TotalA = _allocPair(_adjA, _qa[0] + _qa[1], _qa[2] + _qa[3])[0];
const _h1TotalB = _allocPair(_adjB, _qb[0] + _qb[1], _qb[2] + _qb[3])[0];
const _aH1 = _allocPair(_h1TotalA, _qa[0], _qa[1]);
const _aH2 = _allocPair(_adjA - _h1TotalA, _qa[2], _qa[3]);
const _bH1 = _allocPair(_h1TotalB, _qb[0], _qb[1]);
const _bH2 = _allocPair(_adjB - _h1TotalB, _qb[2], _qb[3]);
const _quartersA = [ _aH1[0], _aH1[1], _aH2[0], _aH2[1] ];
const _quartersB = [ _bH1[0], _bH1[1], _bH2[0], _bH2[1] ];
const _qt = [];
for (let q = 0; q < 4; q++) {
marketSamples["q" + (q + 1) + "_team_a"] = marketSamples["q" + (q + 1) + "_team_a"] || [];
marketSamples["q" + (q + 1) + "_team_b"] = marketSamples["q" + (q + 1) + "_team_b"] || [];
marketSamples["q" + (q + 1) + "_team_a"][i] = _quartersA[q];
marketSamples["q" + (q + 1) + "_team_b"][i] = _quartersB[q];
_qt.push(_quartersA[q] + _quartersB[q]);
marketSamples["q" + (q + 1)] = marketSamples["q" + (q + 1)] || [];
marketSamples["q" + (q + 1)][i] = _qt[q];
}
marketSamples.h1[i] = _qt[0] + _qt[1];
marketSamples.h2[i] = _qt[2] + _qt[3];
marketSamples.q1_team_a = marketSamples.q1_team_a || [];
marketSamples.q1_team_b = marketSamples.q1_team_b || [];
marketSamples.q1_team_a[i] = _quartersA[0];
marketSamples.q1_team_b[i] = _quartersB[0];
marketSamples.hq = marketSamples.hq || [];
marketSamples.lq = marketSamples.lq || [];
marketSamples.hq[i] = Math.max.apply(null, _qt);
marketSamples.lq[i] = Math.min.apply(null, _qt);
}
marketSamples.margin = marketSamples.margin || [];
marketSamples.winner_margin = marketSamples.winner_margin || [];
marketSamples.handicap_margin = marketSamples.handicap_margin || [];
marketSamples.margin[i] = _adjA - _adjB;
marketSamples.winner_margin[i] = _adjA - _adjB;
marketSamples.handicap_margin[i] = _adjA - _adjB;
}
}
[ "ft", "team_a", "team_b", "h1", "h2", "h1_team_a", "h1_team_b", "q1", "q2", "q3", "q4", "hq", "lq", "q1_team_a", "q1_team_b" ].forEach(function(mk) {
var arr = marketSamples[mk] || samples[mk], line = L[mk];
if (!_otFormatKnown && (mk === "ft" || mk === "team_a" || mk === "team_b") || !Array.isArray(arr) || !arr.length || !bbStrictFinite(line)) return;
markets[mk] = bbUnifiedSimSummary(arr, Number(line));
});
var paramSources = [ ftP, aP, bP, h1P, h1aP, h1bP, h2TotalP, winnerP, handicapP, q1TotalP, q2TotalP, q3TotalP, q4TotalP, hqP, lqP ].concat(Object.keys(qTeamParams).map(function(mk) {
return qTeamParams[mk];
}));
var forecastErrorMarketInputs = {
ft: bbUnifiedSimForecastErrorInput(ftP),
team_a: bbUnifiedSimForecastErrorInput(aP),
team_b: bbUnifiedSimForecastErrorInput(bP),
h1: bbUnifiedSimForecastErrorInput(h1P),
h2: bbUnifiedSimForecastErrorInput(h2TotalP),
h1_team_a: bbUnifiedSimForecastErrorInput(h1aP),
h1_team_b: bbUnifiedSimForecastErrorInput(h1bP),
winner: bbUnifiedSimForecastErrorInput(winnerP),
handicap: bbUnifiedSimForecastErrorInput(handicapP),
q1: bbUnifiedSimForecastErrorInput(q1TotalP),
q2: bbUnifiedSimForecastErrorInput(q2TotalP),
q3: bbUnifiedSimForecastErrorInput(q3TotalP),
q4: bbUnifiedSimForecastErrorInput(q4TotalP),
hq: bbUnifiedSimForecastErrorInput(hqP),
lq: bbUnifiedSimForecastErrorInput(lqP),
q1_team_a: bbUnifiedSimForecastErrorInput(qTeamParams.q1_team_a),
q1_team_b: bbUnifiedSimForecastErrorInput(qTeamParams.q1_team_b)
};
