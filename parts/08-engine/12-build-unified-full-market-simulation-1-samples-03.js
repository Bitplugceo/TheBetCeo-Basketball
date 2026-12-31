/* PART of index.html. Inside bbBuildUnifiedFullMarketSimulation, piece 1 of 3. */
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
