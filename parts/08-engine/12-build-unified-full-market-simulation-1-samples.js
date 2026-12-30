/* PART of index.html. Inside bbBuildUnifiedFullMarketSimulation, piece 1 of 3. */
async function bbBuildUnifiedFullMarketSimulation(opts) {
opts = opts || {};
var aMean = Number(opts.teamAFT), bMean = Number(opts.teamBFT);
var fail = function(reason) {
return {
ok: false,
reason: reason,
version: BB_UNIFIED_SIM_CONFIG.version,
simulations: 0,
markets: {},
samples: null,
meta: {}
};
};
if (!(Number.isFinite(aMean) && aMean > 0 && Number.isFinite(bMean) && bMean > 0)) return fail("Both full-game team projections are required.");
if (typeof bbQxRng !== "function" || typeof bbQxSeedOf !== "function") return fail("Deterministic simulation utilities are unavailable.");
var league = String(opts.league || ""), periods = Number(opts.periods) || 0, n = BB_UNIFIED_SIM_CONFIG.simulations;
var _regMinutes = typeof getLeagueRegulationMinutes === "function" ? Number(getLeagueRegulationMinutes(league)) : NaN;
var _otFormatKnown = _regMinutes === 40 || _regMinutes === 48;
var _otMarginSeed = bbStrictFinite(opts.marginMean) ? Number(opts.marginMean) : aMean - bMean;
var _configuredOtTeamA = _otFormatKnown && typeof bbOtAllowance === "function" ? bbStrictFinite(opts.overtimeTeamAAllowance) ? Number(opts.overtimeTeamAAllowance) : Number(bbOtAllowance(league, "team_a", _otMarginSeed)) || 0 : 0;
var _configuredOtTeamB = _otFormatKnown && typeof bbOtAllowance === "function" ? bbStrictFinite(opts.overtimeTeamBAllowance) ? Number(opts.overtimeTeamBAllowance) : Number(bbOtAllowance(league, "team_b", _otMarginSeed)) || 0 : 0;
var _otTeamA = 0, _otTeamB = 0, _otTotal = 0;
var _bbSimMean = function(xs) {
if (!Array.isArray(xs) || !xs.length) return NaN;
return xs.reduce(function(a, b) {
return a + Number(b || 0);
}, 0) / xs.length;
};
var ftP = bbUnifiedSimParam(league, "ft", 16), aP = bbUnifiedSimParam(league, "team_a", 11), bP = bbUnifiedSimParam(league, "team_b", 11);
var h1P = bbUnifiedSimParam(league, "h1", Math.max(6, ftP.sd * .62)), h1aP = bbUnifiedSimParam(league, "h1_team_a", Math.max(4, aP.sd * .62)), h1bP = bbUnifiedSimParam(league, "h1_team_b", Math.max(4, bP.sd * .62));
var qTeamParams = {
q1_team_a: bbUnifiedSimParam(league, "q1_team_a", Math.max(2, aP.sd * .28)),
q1_team_b: bbUnifiedSimParam(league, "q1_team_b", Math.max(2, bP.sd * .28))
};
var qAParam = qTeamParams.q1_team_a, qBParam = qTeamParams.q1_team_b;
var winnerP = bbUnifiedSimParam(league, "winner", Math.max(4, Math.sqrt(aP.sd * aP.sd + bP.sd * bP.sd)));
var handicapP = bbUnifiedSimParam(league, "handicap", Math.max(4, Math.sqrt(aP.sd * aP.sd + bP.sd * bP.sd)));
var q1TotalP = bbUnifiedSimParam(league, "q1", Math.max(3, ftP.sd * .2)), q2TotalP = bbUnifiedSimParam(league, "q2", Math.max(3, ftP.sd * .2));
var q3TotalP = bbUnifiedSimParam(league, "q3", Math.max(3, ftP.sd * .2)), q4TotalP = bbUnifiedSimParam(league, "q4", Math.max(3, ftP.sd * .2));
var qExtFallback = Math.max(3, Math.sqrt(q1TotalP.sd * q1TotalP.sd + q2TotalP.sd * q2TotalP.sd + q3TotalP.sd * q3TotalP.sd + q4TotalP.sd * q4TotalP.sd) / 2);
var hqP = bbUnifiedSimParam(league, "hq", qExtFallback), lqP = bbUnifiedSimParam(league, "lq", qExtFallback);
/* Design: a quarter is cut from a half that already varies, so it gets only the spread that is still missing up to its own set spread. */
var q34TeamSd = Math.sqrt((q3TotalP.sd * q3TotalP.sd + q4TotalP.sd * q4TotalP.sd) / 4), h2TeamSd = Math.max(6, ftP.sd * .62) / Math.SQRT2;
var quarterNoise = function(teamSd, split, halfSd) {
return Math.sqrt(Math.max(1, teamSd * teamSd - split * split * halfSd * halfSd));
};
var rho = 0, rawRho = 0;
if (aP.sd > 0 && bP.sd > 0 && ftP.sd > 0) {
rawRho = (ftP.sd * ftP.sd - aP.sd * aP.sd - bP.sd * bP.sd) / (2 * aP.sd * bP.sd);
if (!Number.isFinite(rawRho) || rawRho < -.85 - 1e-9 || rawRho > .85 + 1e-9) return fail("Full-game team-score covariance is infeasible under the configured correlation bound; simulation refused instead of clipping covariance.");
rho = rawRho;
}
var h1Rho = 0, rawH1Rho = 0;
if (h1aP.sd > 0 && h1bP.sd > 0 && h1P.sd > 0) {
rawH1Rho = (h1P.sd * h1P.sd - h1aP.sd * h1aP.sd - h1bP.sd * h1bP.sd) / (2 * h1aP.sd * h1bP.sd);
if (!Number.isFinite(rawH1Rho) || rawH1Rho < -.85 - 1e-9 || rawH1Rho > .85 + 1e-9) return fail("First-half team-score covariance is infeasible under the configured correlation bound; simulation refused instead of clipping covariance.");
h1Rho = rawH1Rho;
}
var h1MeanA = Number(opts.teamA1H), h1MeanB = Number(opts.teamB1H), h2MeanA = Number(opts.teamA2H), h2MeanB = Number(opts.teamB2H);
var hasH1 = Number.isFinite(h1MeanA) && h1MeanA >= 0 && Number.isFinite(h1MeanB) && h1MeanB >= 0;
var hasH2 = Number.isFinite(h2MeanA) && h2MeanA >= 0 && Number.isFinite(h2MeanB) && h2MeanB >= 0;
var h2SplitSdA = Math.max(4, aP.sd * .62), h2SplitSdB = Math.max(4, bP.sd * .62);
var h2TotalP = bbUnifiedSimParam(league, "h2", Math.max(6, ftP.sd * .62));
if (hasH1) {
var targetH2A = Number.isFinite(h2MeanA) && h2MeanA >= 0 ? h2MeanA : Math.max(0, aMean - h1MeanA);
var targetH2B = Number.isFinite(h2MeanB) && h2MeanB >= 0 ? h2MeanB : Math.max(0, bMean - h1MeanB);
var sa = h1MeanA + targetH2A, sb = h1MeanB + targetH2B;
h1MeanA = sa > 0 ? aMean * h1MeanA / sa : aMean * .5;
h1MeanB = sb > 0 ? bMean * h1MeanB / sb : bMean * .5;
h2MeanA = Math.max(0, aMean - h1MeanA);
h2MeanB = Math.max(0, bMean - h1MeanB);
}
var qMeta = opts.quarterMeta || null, quarterEnabled = false, aShape = null, bShape = null;
if (periods === 4 && opts.quarterModelOk === true && qMeta) {
var aOffRows = Array.isArray(qMeta.teamAOffenseQuarterShares) ? qMeta.teamAOffenseQuarterShares : [];
var bDefRows = Array.isArray(qMeta.teamBDefenseAllowedQuarterShares) ? qMeta.teamBDefenseAllowedQuarterShares : [];
var bOffRows = Array.isArray(qMeta.teamBOffenseQuarterShares) ? qMeta.teamBOffenseQuarterShares : [];
var aDefRows = Array.isArray(qMeta.teamADefenseAllowedQuarterShares) ? qMeta.teamADefenseAllowedQuarterShares : [];
var aMatch = [], bMatch = [];
for (var qiShape = 0; qiShape < 4; qiShape++) {
var aOffShape = bbUnifiedSimNormShape(aOffRows[qiShape]), bDefShape = bbUnifiedSimNormShape(bDefRows[qiShape]);
var bOffShape = bbUnifiedSimNormShape(bOffRows[qiShape]), aDefShape = bbUnifiedSimNormShape(aDefRows[qiShape]);
var wq = Number(qMeta.learnedOffenseWeights && qMeta.learnedOffenseWeights[qiShape]);
if (!Number.isFinite(wq)) wq = .5;
wq = bbUnifiedSimClamp(wq, .3, .7);
if (!aOffShape || !bDefShape || !bOffShape || !aDefShape) {
aMatch = [];
bMatch = [];
break;
}
aMatch.push(wq * aOffShape[qiShape] + (1 - wq) * bDefShape[qiShape]);
bMatch.push(wq * bOffShape[qiShape] + (1 - wq) * aDefShape[qiShape]);
}
if (aMatch.length === 4 && bMatch.length === 4) {
aShape = bbUnifiedSimNormShape(aMatch);
bShape = bbUnifiedSimNormShape(bMatch);
quarterEnabled = !!(aShape && bShape);
}
}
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
var p1NoIndependentHalves = !hasH1 && !hasH2 && !Number.isFinite(h1BaseA) && !Number.isFinite(h1BaseB) && !Number.isFinite(p1H2BaseA) && !Number.isFinite(p1H2BaseB);
if (p1NoIndependentHalves) {
var p1BundleReconcilesToFt = p1H1A > 0 && p1H1B > 0 && p1H2A > 0 && p1H2B > 0 && Math.abs(p1H1A + p1H2A - aMean) <= p1Tol && Math.abs(p1H1B + p1H2B - bMean) <= p1Tol;
if (p1BundleReconcilesToFt) {
h1BaseA = p1H1A;
h1BaseB = p1H1B;
p1H2BaseA = p1H2A;
p1H2BaseB = p1H2B;
splitA12 = pa[0] / p1H1A;
splitB12 = pb[0] / p1H1B;
splitA34 = pa[2] / p1H2A;
splitB34 = pb[2] / p1H2B;
q1ProjectionUsedA = true;
q1ProjectionUsedB = true;
if (p1QuarterSplitReason === "p1_q1_team_projection_exceeds_simulated_half_mean") p1QuarterSplitReason = null;
} else {
p1QuarterSplitReason = p1QuarterSplitReason || "p1_quarter_bundle_does_not_reconcile_to_regulation_team_means";
}
} else {
var halvesReconcile = Number.isFinite(h1BaseA) && Number.isFinite(h1BaseB) && Number.isFinite(p1H2BaseA) && Number.isFinite(p1H2BaseB) && Math.abs(p1H1A - h1BaseA) <= p1Tol && Math.abs(p1H1B - h1BaseB) <= p1Tol && Math.abs(p1H2A - p1H2BaseA) <= p1Tol && Math.abs(p1H2B - p1H2BaseB) <= p1Tol && p1H2A > 0 && p1H2B > 0;
if (!halvesReconcile) p1QuarterSplitReason = p1QuarterSplitReason || "p1_quarter_team_points_do_not_reconcile_to_simulation_half_means"; else {
splitA34 = pa[2] / p1H2A;
splitB34 = pb[2] / p1H2B;
}
}
}
} else if (quarterEnabled && qMeta && qMeta.p1QuarterProjectionPartial === true) {
var p1PartialBundle = qMeta.p1QuarterProjectionBundle;
var p1PartialByMarket = p1PartialBundle && p1PartialBundle.byMarket && typeof p1PartialBundle.byMarket === "object" ? p1PartialBundle.byMarket : {};
var p1PartialUsed = Array.isArray(qMeta.p1QuarterProjectionMarketsUsed) ? qMeta.p1QuarterProjectionMarketsUsed : [];
var p1Q3 = p1PartialUsed.indexOf("q3") >= 0 ? p1PartialByMarket.q3 : null;
var p1Q4 = p1PartialUsed.indexOf("q4") >= 0 ? p1PartialByMarket.q4 : null;
var p1H2BaseA = hasH2 ? h2MeanA : Number.isFinite(h1BaseA) ? Math.max(0, aMean - h1BaseA) : NaN;
var p1H2BaseB = hasH2 ? h2MeanB : Number.isFinite(h1BaseB) ? Math.max(0, bMean - h1BaseB) : NaN;
var p1PartialRowValid = function(r) {
return !!(r && r.eligible === true && bbStrictFinite(r.projA) && Number(r.projA) >= 0 && bbStrictFinite(r.projB) && Number(r.projB) >= 0);
};
if (p1Q3 || p1Q4) {
if (p1Q3 && !p1PartialRowValid(p1Q3) || p1Q4 && !p1PartialRowValid(p1Q4)) {
p1QuarterSplitReason = p1QuarterSplitReason || "partial_p1_q3_q4_projection_invalid";
} else {
var p1PartialSplit = function(half, q3, q4, side) {
if (!(Number.isFinite(half) && half > 0)) return NaN;
var has3 = !!q3, has4 = !!q4;
if (!has3 && !has4) return null;
var v3 = has3 ? Number(q3[side]) : NaN, v4 = has4 ? Number(q4[side]) : NaN;
if (has3 && has4) {
var sum = v3 + v4;
return Number.isFinite(sum) && sum > 0 && Math.abs(sum - half) <= BB_PACE_SELF_DERIVED_PERIOD_MAX_REL_DEVIATION * half ? v3 / sum : NaN;
}
if (has3) return v3 <= half + 1e-6 ? Math.max(0, Math.min(1, v3 / half)) : NaN;
return v4 <= half + 1e-6 ? Math.max(0, Math.min(1, (half - v4) / half)) : NaN;
};
var p1PartialRatioA = p1PartialSplit(p1H2BaseA, p1Q3, p1Q4, "projA");
var p1PartialRatioB = p1PartialSplit(p1H2BaseB, p1Q3, p1Q4, "projB");
if (p1PartialRatioA !== null || p1PartialRatioB !== null) {
if (!(Number.isFinite(p1PartialRatioA) && Number.isFinite(p1PartialRatioB))) p1QuarterSplitReason = p1QuarterSplitReason || "partial_p1_q3_q4_team_points_do_not_reconcile_to_simulation_h2_means"; else {
splitA34 = p1PartialRatioA;
splitB34 = p1PartialRatioB;
}
}
}
}
}
