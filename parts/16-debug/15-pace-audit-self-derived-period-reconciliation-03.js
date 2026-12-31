/* PART of index.html. */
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
