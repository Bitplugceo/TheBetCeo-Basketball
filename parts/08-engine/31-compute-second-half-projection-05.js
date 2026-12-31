/* PART of index.html. */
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
