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
