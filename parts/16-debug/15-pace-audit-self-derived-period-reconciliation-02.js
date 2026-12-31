/* PART of index.html. */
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
