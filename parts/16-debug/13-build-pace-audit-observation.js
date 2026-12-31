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
