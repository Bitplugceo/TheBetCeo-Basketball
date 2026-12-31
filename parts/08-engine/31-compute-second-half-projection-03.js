/* PART of index.html. */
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
