/* PART of index.html. */
row.reason = "Provider endpoints disagree on duplicated boxscore fields; conflicting observations were excluded from possessions and efficiency.";
return row;
}
const componentIssues = [ ...a.componentIssues, ...b.componentIssues.map(x => "OPPONENT_" + x) ];
if (componentIssues.length) {
row.status = "invalid_boxscore_components";
row.componentIssues = componentIssues;
row.reason = "Impossible made/attempted relationships were found: " + componentIssues.join(", ") + ".";
return row;
}
row.componentIssues = [];
if (row.overtime) {
row.status = "overtime_excluded";
row.reason = "Boxscore aggregates include overtime; regulation-only possessions are not available.";
return row;
}
if (args.overtimeVerified !== true) {
row.status = "overtime_status_unverified";
row.reason = "The provider did not positively verify whether boxscore aggregates include overtime; no full-game advanced metrics are eligible.";
return row;
}
if (!Number.isFinite(row.regulationMinutes) || row.regulationMinutes <= 0) {
row.status = "regulation_duration_unverified";
row.reason = "Competition regulation duration is not verified.";
return row;
}
if (missing.length) {
row.status = "missing_boxscore_components";
row.reason = "Missing required non-negative boxscore inputs: " + missing.join(", ") + ".";
return row;
}
const estimatedPossA = bbEstimateTeamPossessions(a.fields.fga, a.fields.fta, a.fields.oreb, a.fields.tov);
const estimatedPossB = bbEstimateTeamPossessions(b.fields.fga, b.fields.fta, b.fields.oreb, b.fields.tov);
if (!(Number.isFinite(estimatedPossA) && Number.isFinite(estimatedPossB) && estimatedPossA > 0 && estimatedPossB > 0)) {
row.status = "invalid_possession_estimate";
row.reason = "Estimated team possessions must be finite and strictly positive; absolute pace plausibility is checked against the fixed limits.";
row.metrics = Object.assign({}, row.metrics || {}, {
estimatedPossessionsTeam: estimatedPossA,
estimatedPossessionsOpponent: estimatedPossB
});
return row;
}
const policyCompetitionId = String(row.paceCompetitionId || row.competitionId || "");
const policy = bbPaceAuditResolveConsistencyPolicy({
competitionId: policyCompetitionId,
seasonId: row.seasonId,
regulationMinutes: row.regulationMinutes
});
const calculatedDisagreement = bbPaceAuditRelativeDisagreement(estimatedPossA, estimatedPossB);
const diagnosticMetrics = {
estimatedPossessionsTeam: estimatedPossA,
estimatedPossessionsOpponent: estimatedPossB,
estimatedPossessionRelativeDifference: Number.isFinite(calculatedDisagreement) ? Number(calculatedDisagreement.toFixed(6)) : null
};
if (!policy.ok) {
row.status = "possession_consistency_unvalidated";
row.reason = policy.reason + " Formula estimates are retained for diagnostics only and cannot enter prediction consumers.";
row.metrics = Object.assign({}, row.metrics || {}, diagnosticMetrics);
return row;
}
row.consistencyPolicy = policy;
if (!(Number.isFinite(calculatedDisagreement) && calculatedDisagreement <= policy.maxRelativeDisagreement)) {
row.status = "possession_disagreement_requires_review";
row.reason = "Team/opponent calculated possession disagreement is larger than the fixed limit.";
row.metrics = Object.assign({}, row.metrics || {}, diagnosticMetrics, {
consistencyPolicy: policy
});
return row;
}
const pointsFor = bbStrictFinite(args.pointsFor) ? Number(args.pointsFor) : NaN, pointsAgainst = bbStrictFinite(args.pointsAgainst) ? Number(args.pointsAgainst) : NaN;
if (!(Number.isFinite(pointsFor) && Number.isInteger(pointsFor) && pointsFor > 0 && Number.isFinite(pointsAgainst) && Number.isInteger(pointsAgainst) && pointsAgainst > 0)) {
row.status = "invalid_regulation_points";
row.reason = "Completed-game points for and against must be finite and positive before ORtg/DRtg can be calculated.";
row.metrics = Object.assign({}, row.metrics || {}, diagnosticMetrics, {
consistencyPolicy: policy
});
return row;
}
const poss = (estimatedPossA + estimatedPossB) / 2;
const paceTeam48 = estimatedPossA * (48 / row.regulationMinutes);
const paceOpponent48 = estimatedPossB * (48 / row.regulationMinutes);
