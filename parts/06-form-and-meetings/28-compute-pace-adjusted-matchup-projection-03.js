/* PART of index.html. */
function selectedFeatureLength(series) {
const ids = series && (series.featureEventIds || series.eventIds);
return Array.isArray(ids) ? ids.length : 0;
}
return {
eligible: true,
source: "verified_boxscore_possessions",
modelVersion: "BB-IMPLEMENTATION-3-LAST5-EFFICIENCY",
sampleA: Math.min(aO.length, aD.length, aP.length),
sampleB: Math.min(bO.length, bD.length, bP.length),
offenseA: aOrtg,
defenseAllowedA: aDrtg,
offenseB: bOrtg,
defenseAllowedB: bDrtg,
paceA: aPace,
paceB: bPace,
baseExpectedPossessions: baseExpectedPossessions,
paceSource: "recent_verified_unique_games",
pacePer48Unadjusted: pacePer48,
paceAdjustedPer48: adjustedPacePer48,
expectedPacePer48: adjustedPacePer48,
expectedPossessions: expectedPossessions,
paceDeduplication: {
method: "unique_provider_event_mean_across_both_team_schedules",
uniqueEventCount: uniquePaces.length,
sharedEventCount: Array.from(paceByEvent.values()).filter(row => row.sides.length > 1).length,
eventIdentity: "explicit verified canonical fixture key where supplied; otherwise provider-qualified event ID; cross-provider alias mapping remains externally unverified"
},
matchupOrtgA: matchupOrtgA,
matchupOrtgB: matchupOrtgB,
projA: projA,
projB: projB,
featureEvidence: featureEvidence,
efficiencyMethod: "team_ortg_vs_opponent_drtg_equal_blend_benchmark",
competitionBaseline: competitionBaseline,
fourFactorMethod: "cross_matched_offense_and_opponent_defensive_allowance"
};
}
function getLineSanityBands(league) {
const _lk = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league) : String(league || "").toLowerCase().trim();
const cfg = LEAGUE_CONFIG_MAP[_lk.toUpperCase()];
if (cfg && bbStrictFinite(cfg.sanityMin) && bbStrictFinite(cfg.sanityMax)) {
return {
ft: [ cfg.sanityMin, cfg.sanityMax ],
h1: [ cfg.sanityMin * .46, cfg.sanityMax * .54 ],
team: [ cfg.sanityMin * .44, cfg.sanityMax * .56 ],
h1Team: [ cfg.sanityMin * .44 * .46, cfg.sanityMax * .56 * .54 ]
};
}
const eb = LEAGUE_BASES[_lk] || LEAGUE_BASES.unknown;
const sanityMin = eb * .72;
const sanityMax = eb * 1.28;
return {
ft: [ sanityMin, sanityMax ],
h1: [ sanityMin * .46, sanityMax * .54 ],
team: [ sanityMin * .44, sanityMax * .56 ],
h1Team: [ sanityMin * .44 * .46, sanityMax * .56 * .54 ]
};
}
