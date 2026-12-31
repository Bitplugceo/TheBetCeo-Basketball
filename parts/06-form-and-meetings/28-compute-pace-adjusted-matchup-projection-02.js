/* PART of index.html. */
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
