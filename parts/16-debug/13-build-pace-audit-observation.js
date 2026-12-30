/* PART of index.html. */
function bbBuildPaceAuditPeriodMetrics(args) {
args = args || {};
const source = args.periodBoxscores && typeof args.periodBoxscores === "object" ? args.periodBoxscores : {};
const periods = {};
const keys = [ "h1", "h2", "q1", "q2", "q3", "q4" ];
keys.forEach(function(key) {
const item = source[key];
if (!item || typeof item !== "object") return;
const a = bbPaceAuditReadInputs(item.team);
const b = bbPaceAuditReadInputs(item.opponent);
const missing = a.missing.map(x => "team." + x).concat(b.missing.map(x => "opponent." + x));
const pointsFor = bbStrictFinite(item.pointsFor) ? Number(item.pointsFor) : NaN, pointsAgainst = bbStrictFinite(item.pointsAgainst) ? Number(item.pointsAgainst) : NaN;
const durationMinutes = Number(item.durationMinutes);
const expectedDurationMinutes = typeof bbPaceAuditPeriodDurationMinutes === "function" ? bbPaceAuditPeriodDurationMinutes(args.league, key) : NaN;
const result = {
status: "period_boxscore_components_missing",
reason: "Period-native FGA, FTA, OREB, TOV and scores are not complete.",
missingComponents: missing,
metrics: null
};
if (!Number.isFinite(expectedDurationMinutes) || !Number.isFinite(durationMinutes) || Math.abs(durationMinutes - expectedDurationMinutes) > 1e-6) {
result.status = "period_duration_unverified";
result.reason = "Period duration does not match the verified regulation structure for this competition.";
periods[key] = result;
return;
}
if (missing.length || !(Number.isFinite(pointsFor) && Number.isInteger(pointsFor) && pointsFor >= 0 && Number.isFinite(pointsAgainst) && Number.isInteger(pointsAgainst) && pointsAgainst >= 0)) {
periods[key] = result;
return;
}
if (a.componentIssues.length || b.componentIssues.length) {
result.status = "invalid_period_boxscore_components";
result.reason = "Period boxscore contains impossible made/attempted relationships.";
periods[key] = result;
return;
}
const possA = bbEstimateTeamPossessions(a.fields.fga, a.fields.fta, a.fields.oreb, a.fields.tov);
const possB = bbEstimateTeamPossessions(b.fields.fga, b.fields.fta, b.fields.oreb, b.fields.tov);
const periodCompetitionId = String(args.paceCompetitionId || args.competitionId || bbPaceAuditCompetitionIdentity(args, args.league) || "");
const policy = bbPaceAuditResolveConsistencyPolicy({
competitionId: periodCompetitionId,
seasonId: args.seasonId,
periodKey: key,
regulationMinutes: Number(args.regulationMinutes || (typeof getLeagueRegulationMinutes === "function" ? getLeagueRegulationMinutes(args.league) : NaN))
});
const disagreement = bbPaceAuditRelativeDisagreement(possA, possB);
result.metrics = {
estimatedPossessionsTeam: possA,
estimatedPossessionsOpponent: possB,
possessionRelativeDifference: Number.isFinite(disagreement) ? Number(disagreement.toFixed(6)) : null,
durationMinutes: durationMinutes
};
if (!policy.ok) {
result.status = "possession_consistency_unvalidated";
result.reason = policy.reason;
periods[key] = result;
return;
}
if (!(Number.isFinite(disagreement) && disagreement <= policy.maxRelativeDisagreement)) {
result.status = "possession_disagreement_requires_review";
result.reason = "Period team/opponent possession disagreement is larger than the fixed limit.";
periods[key] = result;
return;
}
if (!(Number.isFinite(possA) && possA > 0 && Number.isFinite(possB) && possB > 0)) {
result.status = "invalid_period_possession_estimate";
result.reason = "Period possession estimates must be finite and positive; a full-game possession floor is not applicable to a period.";
periods[key] = result;
return;
}
const meanPoss = (possA + possB) / 2;
const paceTeamPer48 = possA * 48 / durationMinutes;
const paceOpponentPer48 = possB * 48 / durationMinutes;
const pacePer48 = meanPoss * 48 / durationMinutes;
const ortg = 100 * pointsFor / meanPoss;
const drtg = 100 * pointsAgainst / meanPoss;
const ortgOwnPossessions = 100 * pointsFor / possA;
const drtgOpponentPossessions = 100 * pointsAgainst / possB;
if (![ pacePer48, paceTeamPer48, paceOpponentPer48, ortg, drtg ].every(Number.isFinite) || pacePer48 <= 0 || ortg < 0 || drtg < 0) {
result.status = "invalid_period_metrics";
result.reason = "Period pace or efficiency calculation is non-finite or non-positive.";
periods[key] = result;
return;
}
if ([ pacePer48, paceTeamPer48, paceOpponentPer48 ].some(v => v < policy.minimumPacePer48 || v > policy.maximumPacePer48)) {
result.status = "period_pace_outside_validated_range";
result.reason = "Period pace falls outside the evidence-validated competition/period range.";
periods[key] = result;
return;
}
result.status = "available";
result.reason = "The box score of this part is complete and inside the fixed pace limits.";
result.metrics = {
possessionsTeam: possA,
possessionsOpponent: possB,
averagePossessions: meanPoss,
pacePer48: pacePer48,
paceTeamPer48: paceTeamPer48,
paceOpponentPer48: paceOpponentPer48,
ortg: ortg,
drtg: drtg,
ortgOwnPossessions: ortgOwnPossessions,
drtgOpponentPossessions: drtgOpponentPossessions,
ratingBasis: "two_team_average_possessions",
durationMinutes: durationMinutes,
possessionRelativeDifference: disagreement,
possessionMethod: "FGA - ORB + TOV + 0.44 * FTA",
possessionCoefficient: BB_FT_POSSESSION_COEFFICIENT,
consistencyPolicy: policy
};
periods[key] = result;
});
return periods;
}
function bbBuildPaceAuditObservation(args) {
args = args || {};
const a = bbPaceAuditReadInputs(args.sMapMine);
const b = bbPaceAuditReadInputs(args.sMapOpp);
const missing = [];
a.missing.forEach(k => missing.push("team." + k));
b.missing.forEach(k => missing.push("opponent." + k));
const row = {
eventId: String(args.eventId || ""),
date: args.date || null,
competitionId: args.competitionId == null ? null : String(args.competitionId),
paceCompetitionId: String(args.paceCompetitionId || args.competitionId || bbPaceAuditCompetitionIdentity(args, args.league) || "") || null,
feedScopeVerified: args.feedScopeVerified === true,
feedScopeProvider: args.feedScopeProvider || null,
feedScopeKey: args.feedScopeKey || null,
feedCompetitionCode: args.feedCompetitionCode || null,
feedSeasonCode: args.feedSeasonCode || null,
seasonId: args.seasonId == null ? null : String(args.seasonId),
competitionName: String(args.competitionName || ""),
league: String(args.league || ""),
teamId: String(args.teamId || ""),
opponentId: String(args.opponentId || ""),
provider: String(args.provider || "espn"),
completed: args.completed === true,
overtime: args.overtime === true,
overtimeVerified: args.overtimeVerified === true,
regulationMinutes: Number.isFinite(Number(args.regulationMinutes)) ? Number(args.regulationMinutes) : null,
playerFallbackAttempted: args.playerFallbackAttempted === true,
playerFallbackSkippedBecauseFgaPresent: args.playerFallbackSkippedBecauseFgaPresent === true,
team: a.fields,
opponent: b.fields,
missingComponents: missing,
existingCalculatorAccepted: !!args.advanced,
status: "not_checked",
reason: "",
metrics: null,
periods: args.boxscorePresent && args.teamRowsPresent && args.overtime !== true && !(Array.isArray(args.componentConflicts) && args.componentConflicts.length) ? bbBuildPaceAuditPeriodMetrics(args) : {},
periodBoxscores: args.periodBoxscores && typeof args.periodBoxscores === "object" ? args.periodBoxscores : null,
periodDataEvidence: args.periodDataEvidence && typeof args.periodDataEvidence === "object" ? args.periodDataEvidence : null,
consistencyPolicy: null
};
if (args.boxscorePresent && args.teamRowsPresent) {
row.metrics = {
boxScoreFeatures: {
team: bbBuildPaceAuditFeatureSide(a.fields, a.extras, b.extras, Number(args.pointsFor), b.fields),
opponent: bbBuildPaceAuditFeatureSide(b.fields, b.extras, a.extras, Number(args.pointsAgainst), a.fields)
},
flags: [],
missingPossessionComponents: missing.slice()
};
}
if (!args.boxscorePresent) {
row.status = "boxscore_missing";
row.reason = "Provider summary contains no team boxscore.";
return row;
}
if (!args.teamRowsPresent) {
row.status = "team_boxscore_missing";
row.reason = "Could not identify both teams in the provider boxscore.";
return row;
}
if (Array.isArray(args.componentConflicts) && args.componentConflicts.length) {
row.status = "boxscore_component_conflict";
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
