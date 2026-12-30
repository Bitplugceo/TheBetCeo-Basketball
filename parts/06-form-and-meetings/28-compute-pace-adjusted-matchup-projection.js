/* PART of index.html. */
const BB_P2_PERIOD_OBSERVATION_MAX_RATING_PER100 = 300;
function bbComputePaceAdjustedMatchupProjection(aSeries, bSeries, regulationMinutes, contextRoot = null, horizonMarketKey = "") {
const clean = arr => Array.isArray(arr) ? arr.slice(0, (typeof BB_LIVE_FORM_WINDOW === "number" ? BB_LIVE_FORM_WINDOW : 10)).map(Number) : [];
const _seriesAligned = sr => {
if (!sr || !Array.isArray(sr.ortg) || !Array.isArray(sr.drtg) || !Array.isArray(sr.pace)) return false;
const n = Math.min(sr.ortg.length, sr.drtg.length, sr.pace.length);
if (!(n >= 5 && n <= 20)) return false;
const ids = Array.isArray(sr.eventKeys) && sr.eventKeys.length ? sr.eventKeys.slice(0, n) : Array.isArray(sr.eventIds) ? sr.eventIds.slice(0, n) : [];
return sr.ortg.length === n && sr.drtg.length === n && sr.pace.length === n && Array.isArray(ids) && ids.length === n && new Set(ids.map(x => String(x || "").trim())).size === n && ids.every(x => !!String(x || "").trim()) && sr.ortg.slice(0, n).length === n && sr.drtg.slice(0, n).length === n && sr.pace.slice(0, n).length === n && ids.slice(0, n).every(v => !!String(v || "").trim()) && sr.ortg.slice(0, n).every(v => bbStrictFinite(v) && Number(v) > 0) && sr.drtg.slice(0, n).every(v => bbStrictFinite(v) && Number(v) > 0) && sr.pace.slice(0, n).every(v => bbStrictFinite(v) && Number(v) > 0);
};
if (!_seriesAligned(aSeries) || !_seriesAligned(bSeries)) return {
eligible: false,
reason: "advanced_series_invalid_or_misaligned"
};
const aO = clean(aSeries.ortg), aD = clean(aSeries.drtg), aP = clean(aSeries.pace);
const bO = clean(bSeries.ortg), bD = clean(bSeries.drtg), bP = clean(bSeries.pace);
if (!(Number.isFinite(regulationMinutes) && regulationMinutes > 0)) return {
eligible: false,
reason: "regulation_duration_unverified",
sampleA: aO.length,
sampleB: bO.length
};
const mean = xs => xs.slice(0, 20).reduce((a, b) => a + b, 0) / Math.min(20, xs.length);
const paceWeightedRating = (ratings, paces) => {
const r = ratings.slice(0, 20), w = paces.slice(0, 20);
let sw = 0, swr = 0;
for (let i = 0; i < r.length; i++) {
sw += w[i];
swr += r[i] * w[i];
}
return sw > 0 ? swr / sw : NaN;
};
const aOrtg = paceWeightedRating(aO, aP), aDrtg = paceWeightedRating(aD, aP), aPace = mean(aP), bOrtg = paceWeightedRating(bO, bP), bDrtg = paceWeightedRating(bD, bP), bPace = mean(bP);
const competitionBaseline = bbPaceAuditResolveCompetitionEfficiencyBaseline(contextRoot);
if (!competitionBaseline.available) return {
eligible: false,
reason: "validated_competition_efficiency_range_unavailable",
competitionBaseline: competitionBaseline,
sampleA: Math.min(aO.length, aD.length, aP.length),
sampleB: Math.min(bO.length, bD.length, bP.length)
};
const _p2Period = aSeries && aSeries.periodNative === true || bSeries && bSeries.periodNative === true;
const _p2LooseObs = _p2Period && competitionBaseline.tier === "self_derived_structural";
const observedRatings = aO.concat(aD, bO, bD);
const _p2ObsOutside = value => _p2LooseObs ? !(value > 0 && value <= BB_P2_PERIOD_OBSERVATION_MAX_RATING_PER100) : value < competitionBaseline.minimumRatingPer100 || value > competitionBaseline.maximumRatingPer100;
const _p2AggOutside = _p2LooseObs && [ aOrtg, aDrtg, bOrtg, bDrtg ].some(value => !(value >= competitionBaseline.minimumRatingPer100 && value <= competitionBaseline.maximumRatingPer100));
if (observedRatings.some(_p2ObsOutside) || _p2AggOutside) return {
eligible: false,
reason: "historical_efficiency_outside_validated_competition_range",
competitionBaseline: competitionBaseline,
sampleA: Math.min(aO.length, aD.length, aP.length),
sampleB: Math.min(bO.length, bD.length, bP.length)
};
{
const _keysOf = s => Array.isArray(s.eventKeys) && s.eventKeys.length ? s.eventKeys : s.eventIds;
const aKeys = _keysOf(aSeries), bKeys = _keysOf(bSeries), aRatingsByEvent = new Map;
aKeys.forEach((k, i) => aRatingsByEvent.set(String(k).trim(), {
ortg: Number(aSeries.ortg[i]),
drtg: Number(aSeries.drtg[i])
}));
for (let i = 0; i < bKeys.length; i++) {
const prior = aRatingsByEvent.get(String(bKeys[i]).trim());
if (!prior) continue;
if (Math.abs(prior.ortg - Number(bSeries.drtg[i])) > .02 || Math.abs(prior.drtg - Number(bSeries.ortg[i])) > .02) return {
eligible: false,
reason: "shared_event_rating_orientation_conflict",
sampleA: aO.length,
sampleB: bO.length,
conflictingEventKey: String(bKeys[i]).trim()
};
}
}
const paceByEvent = new Map;
for (const [series, sideLabel] of [ [ aSeries, "A" ], [ bSeries, "B" ] ]) {
const ids = Array.isArray(series && series.eventKeys) && series.eventKeys.length ? series.eventKeys.slice(0, (typeof BB_LIVE_FORM_WINDOW === "number" ? BB_LIVE_FORM_WINDOW : 10)) : Array.isArray(series && series.eventIds) ? series.eventIds.slice(0, (typeof BB_LIVE_FORM_WINDOW === "number" ? BB_LIVE_FORM_WINDOW : 10)) : [];
const values = Array.isArray(series && series.pace) ? series.pace.slice(0, (typeof BB_LIVE_FORM_WINDOW === "number" ? BB_LIVE_FORM_WINDOW : 10)) : [];
if (ids.length !== values.length || !ids.length) return {
eligible: false,
reason: "pace_event_identity_unaligned",
sampleA: aO.length,
sampleB: bO.length
};
for (let i = 0; i < ids.length; i++) {
const eventKey = String(ids[i] == null ? "" : ids[i]).trim();
const value = Number(values[i]);
if (!eventKey || !(Number.isFinite(value) && value > 0)) return {
eligible: false,
reason: "pace_event_identity_or_value_invalid",
sampleA: aO.length,
sampleB: bO.length
};
const prior = paceByEvent.get(eventKey);
if (prior) {
if (Number(prior.value.toFixed(3)) !== Number(value.toFixed(3))) return {
eligible: false,
reason: "shared_event_pace_conflict",
sampleA: aO.length,
sampleB: bO.length,
conflictingEventKey: eventKey
};
prior.sides.push(sideLabel);
} else {
paceByEvent.set(eventKey, {
value: value,
sides: [ sideLabel ]
});
}
}
}
const uniquePaces = Array.from(paceByEvent.values()).map(row => row.value);
const recentPacePer48 = uniquePaces.reduce((sum, value) => sum + value, 0) / uniquePaces.length;
const pacePer48 = recentPacePer48;
const ranges = [ aSeries.paceRange, bSeries.paceRange ];
if (ranges.some(r => !r || !Number.isFinite(Number(r.minimumPacePer48)) || !Number.isFinite(Number(r.maximumPacePer48)))) return {
eligible: false,
reason: "validated_pace_range_missing"
};
const minimumPacePer48 = Math.max(...ranges.map(r => Number(r.minimumPacePer48)));
const maximumPacePer48 = Math.min(...ranges.map(r => Number(r.maximumPacePer48)));
if (!(Number.isFinite(minimumPacePer48) && Number.isFinite(maximumPacePer48) && maximumPacePer48 >= minimumPacePer48)) return {
eligible: false,
reason: "validated_pace_ranges_conflict"
};
const baseExpectedPossessions = pacePer48 * (regulationMinutes / 48);
const expectedPossessions = baseExpectedPossessions;
const adjustedPacePer48 = expectedPossessions * 48 / regulationMinutes;
if (!Number.isFinite(adjustedPacePer48) || adjustedPacePer48 < minimumPacePer48 || adjustedPacePer48 > maximumPacePer48) return {
eligible: false,
reason: "context_adjusted_pace_outside_validated_range",
baseExpectedPossessions: baseExpectedPossessions,
expectedPossessions: expectedPossessions,
minimumPacePer48: minimumPacePer48,
maximumPacePer48: maximumPacePer48
};
const matchupOrtgA = (aOrtg + bDrtg) / 2;
const matchupOrtgB = (bOrtg + aDrtg) / 2;
if ([ matchupOrtgA, matchupOrtgB ].some(value => value < competitionBaseline.minimumRatingPer100 || value > competitionBaseline.maximumRatingPer100)) return {
eligible: false,
reason: "matchup_efficiency_outside_validated_competition_range",
competitionBaseline: competitionBaseline,
matchupOrtgA: matchupOrtgA,
matchupOrtgB: matchupOrtgB,
sampleA: Math.min(aO.length, aD.length, aP.length),
sampleB: Math.min(bO.length, bD.length, bP.length)
};
const projA = expectedPossessions * matchupOrtgA / 100;
const projB = expectedPossessions * matchupOrtgB / 100;
if (![ expectedPossessions, matchupOrtgA, matchupOrtgB, projA, projB ].every(Number.isFinite) || expectedPossessions <= 0 || matchupOrtgA < 0 || matchupOrtgB < 0 || projA < 0 || projB < 0) return {
eligible: false,
reason: "advanced_projection_invalid",
sampleA: aO.length,
sampleB: bO.length
};
const featureKeys = [ "efg", "twoPointPct", "ts", "tovPct", "orebPct", "drebPct", "freeThrowRate", "fieldGoalPct", "threePointPct", "freeThrowPct", "threePointAttemptRate" ];
const avgFeature = rows => {
const vals = (Array.isArray(rows) ? rows.slice(0, BB_LIVE_FORM_WINDOW) : []).filter(v => v != null && v !== "").map(Number).filter(Number.isFinite);
return vals.length ? Number((vals.reduce((x, y) => x + y, 0) / vals.length).toFixed(5)) : null;
};
const summarizeFeatures = (series, bucket) => {
const src = series && series.features && series.features[bucket || "A"] ? series.features[bucket || "A"] : {};
return Object.fromEntries(featureKeys.map(k => [ k, avgFeature(src[k]) ]));
};
const combineMatchupFactors = (offense, opponentAllowed) => Object.fromEntries(featureKeys.map(k => {
const vals = [ offense[k], opponentAllowed[k] ].filter(Number.isFinite);
return [ k, vals.length ? Number((vals.reduce((x, y) => x + y, 0) / vals.length).toFixed(5)) : null ];
}));
const aOffense = summarizeFeatures(aSeries, "A");
const aAllowed = summarizeFeatures(aSeries, "B");
const bOffense = summarizeFeatures(bSeries, "A");
const bAllowed = summarizeFeatures(bSeries, "B");
const matchupFactorsA = combineMatchupFactors(aOffense, bAllowed);
const matchupFactorsB = combineMatchupFactors(bOffense, aAllowed);
const factorKeys = [ "efg", "tovPct", "orebPct", "freeThrowRate" ];
const featureEvidence = {
teamA: aOffense,
teamB: bOffense,
offenseA: aOffense,
offenseB: bOffense,
defenseAllowedA: aAllowed,
defenseAllowedB: bAllowed,
matchupA: matchupFactorsA,
matchupB: matchupFactorsB,
featureSampleA: Number(aSeries && aSeries.featureSampleSize) || selectedFeatureLength(aSeries),
featureSampleB: Number(bSeries && bSeries.featureSampleSize) || selectedFeatureLength(bSeries),
availableA: featureKeys.filter(k => Number.isFinite(aOffense[k])),
availableB: featureKeys.filter(k => Number.isFinite(bOffense[k])),
fourFactorKeys: factorKeys,
fourFactorMatchupAvailableA: factorKeys.filter(k => Number.isFinite(matchupFactorsA[k])),
fourFactorMatchupAvailableB: factorKeys.filter(k => Number.isFinite(matchupFactorsB[k]))
};
function selectedFeatureLength(series) {
const ids = series && (series.featureEventIds || series.eventIds);
return Array.isArray(ids) ? ids.length : 0;
}
return {
eligible: true,
source: "verified_boxscore_possessions",
modelVersion: "BB-IMPLEMENTATION-3-LAST10-EFFICIENCY",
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
