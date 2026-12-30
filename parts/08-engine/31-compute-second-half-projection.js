/* PART of index.html. */
function bbPrefillSecondHalfInputs(league, contextData) {
const root = contextData || typeof AppState !== "undefined" && AppState.context && AppState.context.data || {};
if (typeof bbClearSecondHalfInputSeries === "function") bbClearSecondHalfInputSeries();
const fixture = root.fixtureMeta || root.fixture || root.matchMeta || root.eventMeta || {};
const write = side => {
const pack = root[side]?.overall || {}, teamId = String(root[side]?.teamId || (typeof selectedTeamIds !== "undefined" && selectedTeamIds ? selectedTeamIds[side] : "") || "").trim();
const compId = String(root[side]?.teamCompetitionId || fixture.competitionId || root.competitionId || "").trim() || bbP3ResolveCompetitionId(root, side);
const seasonId = String(fixture.seasonId || root.seasonId || pack.activeSeasonId || "").trim();
const rows = Array.isArray(pack.h2GameRows5) && pack.h2GameRows5.length ? pack.h2GameRows5 : pack.overallGameRows5 || [];
const cut = [ typeof bbResolvePredictionCutoffMs === "function" ? bbResolvePredictionCutoffMs(null, root) : NaN, bbParseEventTimeMs(fixture.eventDate || fixture.startTimestamp || fixture.startTime || root.eventDate || root.predictionDate), Date.now() ].filter(Number.isFinite).reduce((a, b) => Math.min(a, b)), once = new Set, when = r => bbParseEventTimeMs(r.date || r.timeMs);
const selected = rows.filter(r => bbH2RowFits(r, teamId, compId, seasonId, league)).filter(r => {
const id = String(r.eventId || r.id || "").trim();
if (!id || once.has(id) || !(when(r) < cut)) return false;
once.add(id);
return true;
}).sort((a, b) => when(b) - when(a)).slice(0, BB_H2_MODEL_SAMPLE_SIZE);
const p = side.toLowerCase();
if (typeof bbWriteH2InputSeries === "function") {
bbWriteH2InputSeries(p + "2HScored", selected.map(r => r.h2));
bbWriteH2InputSeries(p + "2HAllowed", selected.map(r => r.oh2));
if (typeof g_fetchMeta !== "undefined" && g_fetchMeta && g_fetchMeta[side]) g_fetchMeta[side].h2 = { source: selected.length ? "espn" : "manual" };
} else {
const a = document.getElementById(p + "2HScored"), b = document.getElementById(p + "2HAllowed");
if (a) a.value = selected.map(r => r.h2).join(",");
if (b) b.value = selected.map(r => r.oh2).join(",");
}
try {
if (typeof bbH2PersistModelHistory === "function") bbH2PersistModelHistory(root, side, selected.map(r => ({
id: r.eventId,
time: bbParseEventTimeMs(r.date),
scored: r.h2,
allowed: r.oh2,
modelScored: r.h2,
modelAllowed: r.oh2,
provider: r.provider,
competitionId: r.competitionId || "",
seasonId: r.seasonId || "",
teamId: r.teamId || teamId,
opponentId: r.opponentId || "",
completed: r.completed === true,
regulationScoreVerified: r.regulationScoreVerified === true,
periodsVerified: r.periodsVerified === true,
isHome: r.isHome === true
})));
} catch (_e) {}
return selected.length;
};
const a = write("A"), b = write("B");
return {
ok: a >= 5 && b >= 5,
sampleA: a,
sampleB: b,
source: "the same games as the full-time boxes, regulation time only",
sameEventSample: true
};
}
function bbCombineCorrelatedTotalVolatilityRatio(aRatio, bRatio, rho = BB_TEAM_SCORING_CORRELATION) {
const a = Number(aRatio), b = Number(bRatio), r = Number(rho);
if (!Number.isFinite(a) || !Number.isFinite(b) || !Number.isFinite(r) || a < 0 || b < 0 || r < -1 || r > 1) return NaN;
return Math.sqrt(Math.max(0, a * a + b * b + 2 * r * a * b));
}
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
var asOf = typeof resolvePredictionAsOf === "function" ? resolvePredictionAsOf(root.predictionDate || root.asOf || root.eventDate, root) : null;
cutoff = asOf ? normalizeAsOfCutoff(asOf) : NaN;
}
if (!Number.isFinite(cutoff)) return fail("prediction_cutoff_unavailable");
aAllRows = bbRecentSecondHalfSeries(ids.A, league, cutoff, BB_H2_MODEL_SAMPLE_SIZE, root, "A");
bAllRows = bbRecentSecondHalfSeries(ids.B, league, cutoff, BB_H2_MODEL_SAMPLE_SIZE, root, "B");
aRows = bbH2ModelRows(aAllRows);
bRows = bbH2ModelRows(bAllRows);
bbH2PersistModelHistory(root, "A", aRows);
bbH2PersistModelHistory(root, "B", bRows);
}
if (!manualAValid && aRows.length < 5 && Array.isArray(derA) && derA.length > aRows.length) {
aRows = derA;
derivedUsed = true;
}
if (!manualBValid && bRows.length < 5 && Array.isArray(derB) && derB.length > bRows.length) {
bRows = derB;
derivedUsed = true;
}
if (!manualAValid && aRows.length > 0 && !bbH2InputsHaveText("a2HScored", "a2HAllowed")) {
bbWriteH2InputSeries("a2HScored", aRows.map(function(r) {
return r.scored;
}));
bbWriteH2InputSeries("a2HAllowed", aRows.map(function(r) {
return r.allowed;
}));
}
if (!manualBValid && bRows.length > 0 && !bbH2InputsHaveText("b2HScored", "b2HAllowed")) {
bbWriteH2InputSeries("b2HScored", bRows.map(function(r) {
return r.scored;
}));
bbWriteH2InputSeries("b2HAllowed", bRows.map(function(r) {
return r.allowed;
}));
}
if (!manualAValid && aRows.length < 5 || !manualBValid && bRows.length < 5) return fail("insufficient_verified_or_manual_h2_history");
if (manualAValid) aRows = manualAS.map(function(v, i) {
return {
id: "manual-A-" + i,
time: 0,
scored: v,
allowed: manualAA[i]
};
});
if (manualBValid) bRows = manualBS.map(function(v, i) {
return {
id: "manual-B-" + i,
time: 0,
scored: v,
allowed: manualBA[i]
};
});
var aScored = bbH2ProjectionValues(aRows, "modelScored", "scored");
var aAllowed = bbH2ProjectionValues(aRows, "modelAllowed", "allowed");
var bScored = bbH2ProjectionValues(bRows, "modelScored", "scored");
var bAllowed = bbH2ProjectionValues(bRows, "modelAllowed", "allowed");
var tier = getSampleTier(aScored, bScored, aAllowed, bAllowed);
if (tier === "insufficient") return fail("insufficient_sample");
var mean = function(arr) {
return arr.reduce(function(sum, x) {
return sum + x;
}, 0) / arr.length;
};
var _h2Avg = function(arr) {
var v = weightedRecentAverage(arr, null, league, "h2");
return Number.isFinite(v) ? v : mean(arr);
};
/* Design: Second-half team points work like the full game's; its home court is added after the games against each other. */
var _h2Fallback = typeof getLeagueScoreBase === "function" ? Number(getLeagueScoreBase(league)) / 4 : NaN;
var _h2Base = typeof bbLeagueTeamScoreBase === "function" ? bbLeagueTeamScoreBase(league, _h2Fallback, "h2") : _h2Fallback;
var _h2Formula = bbFormulaInputs([ _h2Avg(aScored), _h2Avg(bAllowed), _h2Avg(bScored), _h2Avg(aAllowed) ], _h2Base, 15);
var _h2Points = bbTeamPoints(_h2Formula), projA = _h2Points.a, projB = _h2Points.b;
var _advancedStatsH2Meta = {
reason: "period-native possession observations unavailable; existing score/period model retained"
};
var _advancedEligibilityH2 = getAdvancedStatsEligibility(league, root.A, root.B, "h2", root);
if (_advancedEligibilityH2.eligible) {
var _advancedProjectionH2 = bbComputePaceAdjustedMatchupProjection(_advancedEligibilityH2.series.A, _advancedEligibilityH2.series.B, _advancedEligibilityH2.periodMinutes, root, "h2");
if (_advancedProjectionH2.eligible) {
_advancedStatsH2Meta = {
source: "challenger_only_not_served",
role: "CHALLENGER_ONLY_NOT_SERVED_PENDING_OUT_OF_SAMPLE_VALIDATION",
challengerProjection: {
teamA: _advancedProjectionH2.projA,
teamB: _advancedProjectionH2.projB
},
period: "h2",
periodMinutes: _advancedEligibilityH2.periodMinutes,
expectedPossessions: _advancedProjectionH2.expectedPossessions,
expectedPacePer48: _advancedProjectionH2.expectedPacePer48,
matchupOrtgA: _advancedProjectionH2.matchupOrtgA,
matchupOrtgB: _advancedProjectionH2.matchupOrtgB,
sampleA: _advancedProjectionH2.sampleA,
sampleB: _advancedProjectionH2.sampleB
};
} else _advancedStatsH2Meta = {
reason: _advancedProjectionH2.reason || "period-native H2 projection unavailable"
};
} else _advancedStatsH2Meta = {
reason: _advancedEligibilityH2.reason || "period-native H2 history unavailable"
};
var volLimit = Number(getMarketVolLimit(league, "h2"));
var aVolRatio = getCombinedOffDefVolatilityRatio(aScored, bAllowed, volLimit);
var bVolRatio = getCombinedOffDefVolatilityRatio(bScored, aAllowed, volLimit);
var h2VolRatio = bbCombineCorrelatedTotalVolatilityRatio(aVolRatio, bVolRatio);
var h2Volatility = Number.isFinite(h2VolRatio) && Number.isFinite(volLimit) ? h2VolRatio * volLimit : NaN;
var h2h = getMassacreH2HSeries("h2", root.fixtureMeta || (typeof getCurrentFixtureMeta === "function" ? getCurrentFixtureMeta() : null), parsed, root);
var h2hA = h2h && h2h.competitionVerified === true && Array.isArray(h2h.A) ? h2h.A.slice(0, BB_H2H_WINDOW).filter(function(v) {
return bbStrictFinite(v) && Number(v) >= 0;
}).map(Number) : [];
var h2hB = h2h && h2h.competitionVerified === true && Array.isArray(h2h.B) ? h2h.B.slice(0, BB_H2H_WINDOW).filter(function(v) {
return bbStrictFinite(v) && Number(v) >= 0;
}).map(Number) : [];
var h2hWeights = h2h && Array.isArray(h2h.weights) ? h2h.weights.slice(0, h2hA.length) : null;
var h2hMean = function(arr) {
if (!h2hWeights || h2hWeights.length !== arr.length) return mean(arr);
var sv = 0, sw = 0;
arr.forEach(function(v, i) {
var w = Number(h2hWeights[i]);
if (Number.isFinite(w) && w > 0) {
sv += v * w;
sw += w;
}
});
return sw > 0 ? sv / sw : mean(arr);
};
var hasH2H = h2hA.length >= Number(BB_PROTECTED_EDGE_POLICY.h2h.minValid) && h2hB.length === h2hA.length;
var h2hWeight = 0;
if (hasH2H) {
var _h2H2HInputs = bbH2HWeightInputs(h2hA.length, h2hB.length, {
marketKey: "h2",
sampleTier: tier,
league: league,
enabled: true,
volRatio: Number.isFinite(h2VolRatio) ? Math.max(1, h2VolRatio) : 1,
injMultA: injMultA,
injMultB: injMultB,
temporalFactor: h2h.temporalFactor,
contextContinuityFactor: h2h.contextContinuityFactor
});
_h2Formula.h = _h2H2HInputs && [ h2hMean(h2hA), h2hMean(h2hB) ].concat(_h2H2HInputs);
h2hWeight = bbTeamPoints(_h2Formula).w;
}
var _hcaA2H = bbHomeCourtSideAdjustment("A", root, league, "h2", .5);
var _h2Rest = [ "A", "B" ].map(function(s) { return bbFatigueShift(s, root, league, "h2", .5).shift; });
var _hcaB2H = bbHomeCourtSideAdjustment("B", root, league, "h2", .5);
var _absenceH2 = bbAbsencePoints(.5) || [ 0, 0 ];
_h2Formula.y = [ (Number(_hcaA2H.shift) || 0) + _h2Rest[0] + _absenceH2[0], (Number(_hcaB2H.shift) || 0) + _h2Rest[1] + _absenceH2[1] ];
var _injuryConfigRawH2 = typeof getParam === "function" && bbStrictFinite(getParam("injuryMult", league, "h2")) ? Number(getParam("injuryMult", league, "h2")) : 1;
if (typeof TUNABLE_PARAM_REGISTRY !== "undefined" && TUNABLE_PARAM_REGISTRY.injuryMult) {
_injuryConfigRawH2 = clampNumber(_injuryConfigRawH2, Number(TUNABLE_PARAM_REGISTRY.injuryMult.min), Number(TUNABLE_PARAM_REGISTRY.injuryMult.max));
}
var injA = clampNumber(1 - (1 - clampNumber(bbStrictFinite(injMultA) ? Number(injMultA) : 1, .3, 1)) * _injuryConfigRawH2, .3, 1);
var injB = clampNumber(1 - (1 - clampNumber(bbStrictFinite(injMultB) ? Number(injMultB) : 1, .3, 1)) * _injuryConfigRawH2, .3, 1);
var injuryFactor = Number(getParam("injuryOppBoostFactor", league, "h2"));
if (!Number.isFinite(injuryFactor)) injuryFactor = INJURY_OPPONENT_BOOST_FACTOR;
if (injA < 1 || injB < 1) _h2Formula.i = [ injA, injB, injuryFactor ];
var _h2Pre = bbTeamPoints(Object.assign({}, _h2Formula, { y: null, i: null }));
_h2Points = bbTeamPoints(_h2Formula);
projA = _h2Points.a;
projB = _h2Points.b;
var total = projA + projB;
if (![ projA, projB, total ].every(function(v) {
return Number.isFinite(v) && v >= 0;
})) return fail("invalid_h2_projection");
return {
ok: true,
reason: "",
projA: projA,
projB: projB,
total: total,
/* LOCKED NOTE #1: chosen by the owner, see LOCKED-NOTES.md. */
preAdjustmentTotal: _h2Pre.a + _h2Pre.b,
formula: _h2Formula,
homeCourtAdjustment: {
A: _hcaA2H,
B: _hcaB2H
},
sampleTier: tier,
fullModel: tier === "full",
hasH2H: hasH2H && h2hWeight > 0,
h2hWeight: h2hWeight,
volatility: h2Volatility,
volatilityRatio: h2VolRatio,
aSeries: aScored,
bSeries: bScored,
aAllowed: aAllowed,
bAllowed: bAllowed,
aRawSeries: bbH2RawValues(aRows, "scored"),
bRawSeries: bbH2RawValues(bRows, "scored"),
aRawAllowed: bbH2RawValues(aRows, "allowed"),
bRawAllowed: bbH2RawValues(bRows, "allowed"),
sampleA: aRows.length,
sampleB: bRows.length,
modelSampleTarget: BB_H2_MODEL_SAMPLE_SIZE,
displaySampleTarget: BB_H2_DISPLAY_SAMPLE_SIZE,
source: manualAValid && manualBValid ? "manual typed second-half scores" : manualAValid || manualBValid ? "manual typed and fetched second-half scores" : derivedUsed ? "fetched exact Q3+Q4 period components" : _leagueKeyH2 === "ncaa" ? "verified NCAA provider regulation second-half scores" : "verified regulation period scores",
advancedStats2HMeta: _advancedStatsH2Meta
};
}
