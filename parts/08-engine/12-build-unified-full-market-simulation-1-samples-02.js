/* PART of index.html. Inside bbBuildUnifiedFullMarketSimulation, piece 1 of 3. */
var baseAMean = aMean, baseBMean = bMean;
var marginTarget = bbStrictFinite(opts.marginMean) ? Number(opts.marginMean) : NaN, rawMarginMean = aMean - bMean;
if (Number.isFinite(marginTarget) && Math.abs(marginTarget) >= aMean + bMean) return fail("The margin does not fit inside the projected total; no simulation.");
var marginShift = Number.isFinite(marginTarget) ? marginTarget - rawMarginMean : 0;
if (Number.isFinite(marginTarget)) {
aMean += marginShift / 2;
bMean -= marginShift / 2;
}
var seedText = [ league, opts.seedKey || "", String(opts.teamAName || "A"), String(opts.teamBName || "B"), aMean.toFixed(3), bMean.toFixed(3), String(opts.asOf || ""), BB_UNIFIED_SIM_CONFIG.version ].join("|");
var rng = bbQxRng(bbQxSeedOf(seedText));
/* Design: the quarters have random numbers of their own. They shared them with the halves and the full game before, so all those moved by about 0.1 whenever a device had quarter statistics and another had not. */
var quarterRng = bbQxRng(bbQxSeedOf(seedText + "|quarters"));
var samples = {
ft: [],
team_a: [],
team_b: [],
regulation_team_a: [],
regulation_team_b: [],
h1: [],
h2: [],
h1_team_a: [],
h1_team_b: [],
h2_team_a: [],
h2_team_b: [],
margin: [],
winner_margin: [],
handicap_margin: [],
q1: [],
q2: [],
q3: [],
q4: [],
hq: [],
lq: [],
q1_team_a: [],
q1_team_b: [],
q2_team_a: [],
q2_team_b: [],
q3_team_a: [],
q3_team_b: [],
q4_team_a: [],
q4_team_b: []
};
var useH1 = hasH1;
var splitA12 = quarterEnabled ? aShape[0] / Math.max(1e-9, aShape[0] + aShape[1]) : .5;
var splitA34 = quarterEnabled ? aShape[2] / Math.max(1e-9, aShape[2] + aShape[3]) : .5;
var splitB12 = quarterEnabled ? bShape[0] / Math.max(1e-9, bShape[0] + bShape[1]) : .5;
var splitB34 = quarterEnabled ? bShape[2] / Math.max(1e-9, bShape[2] + bShape[3]) : .5;
var q1ProjectionUsedA = false, q1ProjectionUsedB = false;
var q1P1A = bbStrictFinite(opts.q1TeamAProjection) ? Number(opts.q1TeamAProjection) : NaN;
var q1P1B = bbStrictFinite(opts.q1TeamBProjection) ? Number(opts.q1TeamBProjection) : NaN;
var h1BaseA = hasH1 ? h1MeanA : hasH2 ? Math.max(0, aMean - h2MeanA) : NaN;
var h1BaseB = hasH1 ? h1MeanB : hasH2 ? Math.max(0, bMean - h2MeanB) : NaN;
if (quarterEnabled && Number.isFinite(q1P1A) && q1P1A >= 0 && Number.isFinite(h1BaseA) && h1BaseA > 0 && q1P1A <= h1BaseA) {
splitA12 = q1P1A / h1BaseA;
q1ProjectionUsedA = true;
}
if (quarterEnabled && Number.isFinite(q1P1B) && q1P1B >= 0 && Number.isFinite(h1BaseB) && h1BaseB > 0 && q1P1B <= h1BaseB) {
splitB12 = q1P1B / h1BaseB;
q1ProjectionUsedB = true;
}
var p1QuarterSplitReason = null;
var q1P1Supplied = Number.isFinite(q1P1A) || Number.isFinite(q1P1B);
if (quarterEnabled && (Number.isFinite(q1P1A) && !q1ProjectionUsedA || Number.isFinite(q1P1B) && !q1ProjectionUsedB)) p1QuarterSplitReason = "p1_q1_team_projection_exceeds_simulated_half_mean";
if (quarterEnabled && qMeta && qMeta.p1QuarterProjectionUsed === true) {
var p1Bundle = qMeta.p1QuarterProjectionBundle;
var p1Rows = p1Bundle && Array.isArray(p1Bundle.projections) ? p1Bundle.projections : [];
var p1Tol = p1Bundle && p1Bundle.policy && bbStrictFinite(p1Bundle.policy.tolerancePoints) ? Number(p1Bundle.policy.tolerancePoints) : NaN;
var p1ByKey = Object.create(null);
p1Rows.forEach(function(r) {
var k = String(r && r.marketKey || "").toLowerCase();
if (/^q[1-4]$/.test(k) && !p1ByKey[k]) p1ByKey[k] = r;
});
var p1Complete = p1Rows.length === 4 && Object.keys(p1ByKey).length === 4 && Number.isFinite(p1Tol) && p1Tol >= 0 && [ "q1", "q2", "q3", "q4" ].every(function(k) {
return p1ByKey[k] && bbStrictFinite(p1ByKey[k].projA) && Number(p1ByKey[k].projA) >= 0 && bbStrictFinite(p1ByKey[k].projB) && Number(p1ByKey[k].projB) >= 0;
});
var p1H2BaseA = hasH2 ? h2MeanA : Number.isFinite(h1BaseA) ? Math.max(0, aMean - h1BaseA) : NaN;
var p1H2BaseB = hasH2 ? h2MeanB : Number.isFinite(h1BaseB) ? Math.max(0, bMean - h1BaseB) : NaN;
if (!p1Complete) {
p1QuarterSplitReason = p1QuarterSplitReason || "p1_quarter_bundle_incomplete_or_invalid";
} else {
var pa = [ "q1", "q2", "q3", "q4" ].map(function(k) {
return Number(p1ByKey[k].projA);
});
var pb = [ "q1", "q2", "q3", "q4" ].map(function(k) {
return Number(p1ByKey[k].projB);
});
var p1H1A = pa[0] + pa[1], p1H1B = pb[0] + pb[1];
var p1H2A = pa[2] + pa[3], p1H2B = pb[2] + pb[3];
