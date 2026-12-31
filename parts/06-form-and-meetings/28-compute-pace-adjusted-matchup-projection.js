/* PART of index.html. */
const BB_P2_PERIOD_OBSERVATION_MAX_RATING_PER100 = 300;
function bbComputePaceAdjustedMatchupProjection(aSeries, bSeries, regulationMinutes, contextRoot = null, horizonMarketKey = "") {
const clean = arr => Array.isArray(arr) ? arr.slice(0, (typeof BB_LIVE_FORM_WINDOW === "number" ? BB_LIVE_FORM_WINDOW : 5)).map(Number) : [];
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
const ids = Array.isArray(series && series.eventKeys) && series.eventKeys.length ? series.eventKeys.slice(0, (typeof BB_LIVE_FORM_WINDOW === "number" ? BB_LIVE_FORM_WINDOW : 5)) : Array.isArray(series && series.eventIds) ? series.eventIds.slice(0, (typeof BB_LIVE_FORM_WINDOW === "number" ? BB_LIVE_FORM_WINDOW : 5)) : [];
const values = Array.isArray(series && series.pace) ? series.pace.slice(0, (typeof BB_LIVE_FORM_WINDOW === "number" ? BB_LIVE_FORM_WINDOW : 5)) : [];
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
