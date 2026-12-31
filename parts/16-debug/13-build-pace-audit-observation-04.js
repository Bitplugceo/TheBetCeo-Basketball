/* PART of index.html. */
const pace48 = poss * (48 / row.regulationMinutes);
if ([ pace48, paceTeam48, paceOpponent48 ].some(v => !Number.isFinite(v) || v < policy.minimumPacePer48 || v > policy.maximumPacePer48)) {
row.status = "pace_outside_validated_competition_range";
row.reason = "Team, opponent or average per-48 pace falls outside the fixed limits.";
row.metrics = Object.assign({}, row.metrics || {}, diagnosticMetrics, {
paceTeamPer48: paceTeam48,
paceOpponentPer48: paceOpponent48,
pacePer48: pace48,
consistencyPolicy: policy
});
return row;
}
row.metrics = Object.assign({}, diagnosticMetrics, {
possessionsTeam: Number(estimatedPossA.toFixed(3)),
possessionsOpponent: Number(estimatedPossB.toFixed(3)),
averagePossessions: Number(poss.toFixed(3)),
paceTeamPer48: Number(paceTeam48.toFixed(3)),
paceOpponentPer48: Number(paceOpponent48.toFixed(3)),
pacePer48: Number(pace48.toFixed(3)),
possessionDifference: Number(Math.abs(estimatedPossA - estimatedPossB).toFixed(3)),
possessionRelativeDifference: Number(calculatedDisagreement.toFixed(6)),
possessionCoefficient: BB_FT_POSSESSION_COEFFICIENT,
possessionMethod: "FGA - ORB + TOV + coefficient * FTA",
possessionSource: "calculated_boxscore_estimate",
consistencyPolicy: policy,
ortg: Number((100 * pointsFor / poss).toFixed(3)),
drtg: Number((100 * pointsAgainst / poss).toFixed(3)),
ortgOwnPossessions: Number((100 * pointsFor / estimatedPossA).toFixed(3)),
drtgOpponentPossessions: Number((100 * pointsAgainst / estimatedPossB).toFixed(3)),
ratingBasis: "two_team_average_possessions",
boxScoreFeatures: {
team: bbBuildPaceAuditFeatureSide(a.fields, a.extras || {}, b.extras || {}, pointsFor, b.fields),
opponent: bbBuildPaceAuditFeatureSide(b.fields, b.extras || {}, a.extras || {}, pointsAgainst, a.fields)
}
});
row.status = !!args.advanced ? row.playerFallbackAttempted ? "available_with_review_flags" : "available" : "complete_inputs_calculator_rejected";
row.reason = !!args.advanced ? "The box score is complete and inside the fixed pace limits." : "Inputs pass source validation but the existing advanced-statistics calculator did not accept them.";
return row;
}
function logDebug(message, extra) {
if (typeof engineDebug === "function") engineDebug(message, extra);
}
