/* PART of index.html. */
function bbComputeSecondHalfProjection(league, parsed, contextData, injMultA = 1, injMultB = 1) {
var root = contextData || (typeof AppState !== "undefined" ? AppState.context && AppState.context.data : null) || {};
var fail = function(reason) {
return {
ok: false,
reason: reason,
projA: NaN,
projB: NaN,
total: NaN,
edge: NaN,
sampleTier: "insufficient",
fullModel: false,
hasH2H: false,
h2hWeight: 0,
volatility: NaN,
volatilityRatio: NaN,
aSeries: [],
bSeries: []
};
};
const _leagueKeyH2 = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league) : String(league || "").toLowerCase().trim();
var regPeriods = getLeagueRegulationPeriods(league);
if (_leagueKeyH2 === "ncaa" && regPeriods !== 2) return fail("NCAA two-period competition format is not verified");
if (regPeriods !== 2 && regPeriods !== 4) return fail("unverified_period_format");
var manualAS = bbReadH2InputSeries("a2HScored"), manualAA = bbReadH2InputSeries("a2HAllowed");
var manualBS = bbReadH2InputSeries("b2HScored"), manualBA = bbReadH2InputSeries("b2HAllowed");
/* Design: ten typed numbers count; loading fills the same boxes, so the source is asked too. */
var _h2Typed = function(side, own, other) {
return own.length === BB_H2_MODEL_SAMPLE_SIZE && other.length === own.length && !isFetchedAuthoritative(side, root, "h2");
};
var manualAValid = _h2Typed("A", manualAS, manualAA);
var manualBValid = _h2Typed("B", manualBS, manualBA);
var ids = null, aAllRows = [], bAllRows = [], aRows = [], bRows = [];
var derA = null, derB = null, derivedUsed = false;
if (!(manualAValid && manualBValid)) {
ids = { A: bbP3ResolveTeamId(root, "A"), B: bbP3ResolveTeamId(root, "B") };
if (!ids.A || !ids.B || String(ids.A) === String(ids.B)) {
ids = null;
var _derCutoff = typeof bbResolvePredictionCutoffMs === "function" ? bbResolvePredictionCutoffMs(null, root) : NaN;
if (!Number.isFinite(_derCutoff)) {
var _derAsOf = typeof resolvePredictionAsOf === "function" ? resolvePredictionAsOf(root.predictionDate || root.asOf || root.eventDate, root) : null;
_derCutoff = _derAsOf ? normalizeAsOfCutoff(_derAsOf) : NaN;
}
if (Number.isFinite(_derCutoff) && typeof bbNCAASecondHalfSeriesForSide === "function") {
derA = bbNCAASecondHalfSeriesForSide("A", root, _derCutoff, BB_H2_MODEL_SAMPLE_SIZE);
derB = bbNCAASecondHalfSeriesForSide("B", root, _derCutoff, BB_H2_MODEL_SAMPLE_SIZE);
derivedUsed = !!(Array.isArray(derA) && derA.length && Array.isArray(derB) && derB.length);
}
if (!derivedUsed) return fail("team_ids_unresolved");
}
}
if (ids) {
var cutoff = typeof bbResolvePredictionCutoffMs === "function" ? bbResolvePredictionCutoffMs(null, root) : NaN;
if (!Number.isFinite(cutoff)) {
