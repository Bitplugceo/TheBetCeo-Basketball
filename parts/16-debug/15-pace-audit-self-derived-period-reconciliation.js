/* PART of index.html. */
const BB_PACE_SELF_DERIVED_PERIOD_MAX_REL_DEVIATION = .15;
function bbPaceAuditSelfDerivedPeriodReconciliation(projections, fullGameProjA, fullGameProjB, externalReason) {
const fullA = bbStrictFinite(fullGameProjA) ? Number(fullGameProjA) : NaN, fullB = bbStrictFinite(fullGameProjB) ? Number(fullGameProjB) : NaN;
const list = Array.isArray(projections) ? projections : [];
const valid = list.length === 4 && [ "q1", "q2", "q3", "q4" ].every(q => list.some(x => x && String(x.marketKey || "").toLowerCase() === q)) && list.every(function(x) {
return x && bbStrictFinite(x.projA) && Number(x.projA) > 0 && bbStrictFinite(x.projB) && Number(x.projB) > 0;
});
if (!valid || !(Number.isFinite(fullA) && fullA > 0 && Number.isFinite(fullB) && fullB > 0)) {
return {
eligible: false,
reason: "self_derived_period_reconciliation_inputs_invalid",
projections: list,
externalPolicyReason: externalReason || null
};
}
const sumA = list.reduce(function(t, x) {
return t + Number(x.projA);
}, 0);
const sumB = list.reduce(function(t, x) {
return t + Number(x.projB);
}, 0);
const relA = Math.abs(sumA - fullA) / fullA, relB = Math.abs(sumB - fullB) / fullB;
const maxRel = BB_PACE_SELF_DERIVED_PERIOD_MAX_REL_DEVIATION;
if (!(relA <= maxRel && relB <= maxRel)) {
return {
eligible: false,
reason: "period_to_full_game_projection_reconciliation_failed",
projections: list,
sums: {
teamA: sumA,
teamB: sumB
},
fullGame: {
teamA: fullA,
teamB: fullB
},
relativeDeviation: {
teamA: relA,
teamB: relB,
maximum: maxRel
},
externalPolicyReason: externalReason || null
};
}
const factorA = fullA / sumA, factorB = fullB / sumB;
const scaled = list.map(function(x) {
return Object.assign({}, x, {
projA: Number(x.projA) * factorA,
projB: Number(x.projB) * factorB,
unscaledProjA: Number(x.projA),
unscaledProjB: Number(x.projB)
});
});
const scaledSumA = scaled.reduce(function(t, x) {
return t + x.projA;
}, 0);
