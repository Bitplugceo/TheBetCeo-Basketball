/* PART of index.html. */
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
