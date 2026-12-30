/* PART of index.html. */
function bbResolveQ1TeamTotalProjection(teamSide, fullTeamProjection, qxMeta, historicalQ1Share) {
const side = String(teamSide || "").toUpperCase();
if (side !== "A" && side !== "B") return {
available: false,
reason: "team_side_invalid",
source: "unavailable"
};
const full = bbStrictFinite(fullTeamProjection) ? Number(fullTeamProjection) : NaN;
if (!(Number.isFinite(full) && full > 0)) return {
available: false,
reason: "full_game_team_projection_invalid",
source: "unavailable"
};
const meta = qxMeta || {};
if (meta.p1QuarterProjectionUsed === true) {
const bundle = meta.p1QuarterProjectionBundle;
const rows = bundle && Array.isArray(bundle.projections) ? bundle.projections : [];
const q1 = rows.find(row => String(row && row.marketKey || "").toLowerCase() === "q1") || null;
const toleranceRaw = bundle && bundle.policy && bundle.policy.tolerancePoints;
const tolerance = bbStrictFinite(toleranceRaw) ? Number(toleranceRaw) : NaN;
const fullGameA = bundle && bundle.fullGame && bbStrictFinite(bundle.fullGame.teamA) ? Number(bundle.fullGame.teamA) : NaN;
const fullGameB = bundle && bundle.fullGame && bbStrictFinite(bundle.fullGame.teamB) ? Number(bundle.fullGame.teamB) : NaN;
const fullRef = side === "A" ? fullGameA : fullGameB;
const q1Raw = q1 ? side === "A" ? q1.projA : q1.projB : null;
const p1Projection = bbStrictFinite(q1Raw) ? Number(q1Raw) : NaN;
const rowKeys = rows.map(row => String(row && row.marketKey || "").toLowerCase());
const rowsValid = rows.length === 4 && new Set(rowKeys).size === 4 && [ "q1", "q2", "q3", "q4" ].every(key => rowKeys.includes(key)) && rows.every(row => row && bbStrictFinite(row.projA) && Number(row.projA) > 0 && bbStrictFinite(row.projB) && Number(row.projB) > 0);
const sumA = rowsValid ? rows.reduce((sum, row) => sum + Number(row.projA), 0) : NaN;
const sumB = rowsValid ? rows.reduce((sum, row) => sum + Number(row.projB), 0) : NaN;
const fullMatches = Number.isFinite(tolerance) && tolerance >= 0 && Number.isFinite(fullRef) && Math.abs(fullRef - full) <= tolerance && Number.isFinite(fullGameA) && Number.isFinite(fullGameB) && Number.isFinite(sumA) && Number.isFinite(sumB) && Math.abs(sumA - fullGameA) <= tolerance && Math.abs(sumB - fullGameB) <= tolerance;
if (bundle && bundle.eligible === true && rowsValid && fullMatches && Number.isFinite(p1Projection) && p1Projection > 0 && p1Projection <= full + tolerance) {
return {
available: true,
projection: p1Projection,
source: "p1_opponent_adjusted_period_possessions",
usedP1: true,
historicalShare: bbStrictFinite(historicalQ1Share) ? Number(historicalQ1Share) : null,
reconciliationTolerance: tolerance
};
}
}
if (meta.p1QuarterProjectionPartial === true && Array.isArray(meta.p1QuarterProjectionMarketsUsed) && meta.p1QuarterProjectionMarketsUsed.indexOf("q1") >= 0) {
const q1m = meta.p1QuarterProjectionBundle && meta.p1QuarterProjectionBundle.byMarket && meta.p1QuarterProjectionBundle.byMarket.q1;
const q1RawPartial = q1m && q1m.eligible === true ? side === "A" ? q1m.projA : q1m.projB : null;
const q1Partial = bbStrictFinite(q1RawPartial) ? Number(q1RawPartial) : NaN;
if (Number.isFinite(q1Partial) && q1Partial > 0 && q1Partial <= full * .5) {
return {
available: true,
projection: q1Partial,
source: "p1_opponent_adjusted_period_possessions_independent_quarter",
usedP1: true,
independentQuarter: true,
historicalShare: bbStrictFinite(historicalQ1Share) ? Number(historicalQ1Share) : null
};
}
}
const share = bbStrictFinite(historicalQ1Share) ? Number(historicalQ1Share) : NaN;
if (!(Number.isFinite(share) && share > 0 && share <= .5)) return {
available: false,
reason: "team_q1_projection_and_historical_share_unavailable",
source: "unavailable"
};
return {
available: true,
projection: full * share,
source: "historical_team_q1_share_fallback",
usedP1: false,
fallbackReason: meta.p1QuarterProjectionReason || (meta.p1QuarterProjectionUsed === true ? "p1_quarter_bundle_failed_team_side_reconciliation" : "validated_p1_quarter_bundle_unavailable"),
historicalShare: share
};
}
