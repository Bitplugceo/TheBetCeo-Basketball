/* PART of index.html. */
const BB_PACE_SELF_DERIVED_PERIOD_MAX_REL_DEVIATION = .15;
function bbPaceAuditSelfDerivedPeriodReconciliation(projections, fullGameProjA, fullGameProjB, externalReason) {
const fullA = bbStrictFinite(fullGameProjA) ? Number(fullGameProjA) : NaN, fullB = bbStrictFinite(fullGameProjB) ? Number(fullGameProjB) : NaN;
const list = Array.isArray(projections) ? projections : [];
const valid = list.length === 4 && [ "q1", "q2", "q3", "q4" ].every(q => list.some(x => x && String(x.marketKey || "").toLowerCase() === q)) && list.every(function(x) {
return x && bbStrictFinite(x.projA) && Number(x.projA) > 0 && bbStrictFinite(x.projB) && Number(x.projB) > 0;
});
if (!valid || !(Number.isFinite(fullA) && fullA > 0 && Number.isFinite(fullB) && fullB > 0)) {
return {
eligible: false,
reason: "self_derived_period_reconciliation_inputs_invalid",
projections: list,
externalPolicyReason: externalReason || null
};
}
const sumA = list.reduce(function(t, x) {
return t + Number(x.projA);
}, 0);
const sumB = list.reduce(function(t, x) {
return t + Number(x.projB);
}, 0);
const relA = Math.abs(sumA - fullA) / fullA, relB = Math.abs(sumB - fullB) / fullB;
const maxRel = BB_PACE_SELF_DERIVED_PERIOD_MAX_REL_DEVIATION;
if (!(relA <= maxRel && relB <= maxRel)) {
return {
eligible: false,
reason: "period_to_full_game_projection_reconciliation_failed",
projections: list,
sums: {
teamA: sumA,
teamB: sumB
},
fullGame: {
teamA: fullA,
teamB: fullB
},
relativeDeviation: {
teamA: relA,
teamB: relB,
maximum: maxRel
},
externalPolicyReason: externalReason || null
};
}
const factorA = fullA / sumA, factorB = fullB / sumB;
const scaled = list.map(function(x) {
return Object.assign({}, x, {
projA: Number(x.projA) * factorA,
projB: Number(x.projB) * factorB,
unscaledProjA: Number(x.projA),
unscaledProjB: Number(x.projB)
});
});
const scaledSumA = scaled.reduce(function(t, x) {
return t + x.projA;
}, 0);
const scaledSumB = scaled.reduce(function(t, x) {
return t + x.projB;
}, 0);
return {
eligible: true,
validated: false,
selfDerived: true,
provenance: "SELF_DERIVED_NOT_INDEPENDENTLY_VALIDATED",
reason: "Period-native team projections scaled proportionally to the accepted full-game team projections (self-derived, not independently validated).",
projections: scaled,
unscaledProjections: list,
sums: {
teamA: scaledSumA,
teamB: scaledSumB
},
unscaledSums: {
teamA: sumA,
teamB: sumB
},
fullGame: {
teamA: fullA,
teamB: fullB
},
differences: {
teamA: Math.abs(scaledSumA - fullA),
teamB: Math.abs(scaledSumB - fullB)
},
scaling: {
factorA: factorA,
factorB: factorB,
relativeDeviation: {
teamA: relA,
teamB: relB
},
maxRelativeDeviation: maxRel
},
policy: {
ok: true,
tier: "self_derived_proportional",
selfDerived: true,
validated: false,
provenance: "SELF_DERIVED_NOT_INDEPENDENTLY_VALIDATED",
maxRelativeDeviation: maxRel,
tolerancePoints: 1e-6,
simulationTolerancePoints: maxRel * (fullA + fullB),
basis: "proportional_scaling_to_full_game_with_documented_15pct_fail_closed_bound",
externalPolicyReason: externalReason || null
}
};
}
function bbPaceAuditBuildQuarterProjectionBundle(league, contextRoot, fullGameProjA, fullGameProjB, anchorSource) {
const root = contextRoot || {};
if (getLeagueRegulationPeriods(league) !== 4) return {
eligible: false,
reconciledBundleEligible: false,
reason: "quarter_periods_not_verified_for_competition",
byMarket: {}
};
if (!(bbStrictFinite(fullGameProjA) && Number(fullGameProjA) > 0 && bbStrictFinite(fullGameProjB) && Number(fullGameProjB) > 0)) return {
eligible: false,
reconciledBundleEligible: false,
reason: "full_game_anchor_unavailable",
byMarket: {}
};
const byMarket = {}, projections = [];
for (const key of [ "q1", "q2", "q3", "q4" ]) {
const e = getAdvancedStatsEligibility(league, root.A, root.B, key, root);
if (!e.eligible) {
byMarket[key] = {
eligible: false,
reason: e.reason || "period_eligibility_unavailable"
};
continue;
}
const p = bbComputePaceAdjustedMatchupProjection(e.series.A, e.series.B, e.periodMinutes, root, key);
if (!p.eligible) {
byMarket[key] = {
eligible: false,
reason: p.reason || "period_projection_unavailable",
sampleA: p.sampleA,
sampleB: p.sampleB
};
continue;
}
const item = {
marketKey: key,
projA: p.projA,
projB: p.projB,
expectedPossessions: p.expectedPossessions,
sampleA: p.sampleA,
sampleB: p.sampleB,
pacePer48: p.expectedPacePer48
};
byMarket[key] = Object.assign({
eligible: true
}, item);
projections.push(item);
}
const all = projections.length === 4 && [ "q1", "q2", "q3", "q4" ].every(k => byMarket[k] && byMarket[k].eligible === true);
const common = {
byMarket: byMarket,
anchorSource: String(anchorSource || "unknown"),
partialMarketUseAllowed: !all,
availableMarketKeys: Object.keys(byMarket).filter(k => byMarket[k].eligible),
unavailableMarketKeys: Object.keys(byMarket).filter(k => !byMarket[k].eligible)
};
if (!all) return Object.assign({
eligible: false,
reconciledBundleEligible: false,
reason: "one_or_more_quarter_markets_unavailable; independent eligible quarters retained",
projections: projections
}, common);
const _sd = bbPaceAuditSelfDerivedPeriodReconciliation(projections, fullGameProjA, fullGameProjB, "");
return Object.assign(_sd, common, {
reconciledBundleEligible: _sd.eligible === true
});
}
function bbPaceAuditSelfDerivedRatingRange(competitionId, seasonId, externalReason) {
return {
available: true,
competitionId: competitionId || null,
seasonId: seasonId || null,
scope: "competition",
meanOffensiveRatingPer100: null,
meanDefensiveRatingAllowedPer100: null,
minimumRatingPer100: 60,
maximumRatingPer100: 160,
validated: false,
selfDerived: true,
tier: "self_derived_structural",
externalPolicyReason: String(externalReason || "No valid external competition rating-range policy is configured."),
method: "self_derived_structural_bounds_equal_blend_benchmark"
};
}
function bbPaceAuditResolveCompetitionEfficiencyBaseline(contextRoot) {
const root = contextRoot || (typeof AppState !== "undefined" && AppState.context && AppState.context.data || {});
const fixture = root.fixtureMeta || root.fixture || root.matchMeta || root.eventMeta || {};
const competitionId = String(bbPaceAuditCompetitionIdentity(fixture, root.league || root.leagueKey) || fixture.competitionId || fixture.competitionID || fixture.competition_id || root.competitionId || (typeof bbModelCompetitionId === "function" ? bbModelCompetitionId(root) : "") || "").trim();
const seasonId = String(fixture.seasonId || root.seasonId || "").trim();
if (!competitionId) return {
available: false,
reason: "Exact target competition identity is unavailable; no competition efficiency range can be resolved.",
competitionId: null,
seasonId: seasonId || null
};
return bbPaceAuditSelfDerivedRatingRange(competitionId, seasonId, "");
}
