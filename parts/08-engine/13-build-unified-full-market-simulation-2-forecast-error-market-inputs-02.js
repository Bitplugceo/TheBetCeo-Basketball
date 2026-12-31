/* PART of index.html. Inside bbBuildUnifiedFullMarketSimulation, piece 2 of 3. */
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
