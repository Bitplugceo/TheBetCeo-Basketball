/* PART of index.html. */
const BB_FT_POSSESSION_COEFFICIENT = .44;
function bbEstimateTeamPossessions(fga, fta, oreb, tov) {
if (!(bbStrictFinite(fga) && Number(fga) > 0 && bbStrictFinite(fta) && Number(fta) >= 0 && bbStrictFinite(oreb) && Number(oreb) >= 0 && bbStrictFinite(tov) && Number(tov) >= 0)) return NaN;
return Number(fga) + BB_FT_POSSESSION_COEFFICIENT * Number(fta) - Number(oreb) + Number(tov);
}
function calculateAdvancedMetrics(sMapMine, sMapOpp, ptsMine, ptsOpp, regMinutes, league, competitionId = "", seasonId = "") {
const mine = bbPaceAuditReadInputs(sMapMine);
const opponent = bbPaceAuditReadInputs(sMapOpp);
if (!mine.complete || !opponent.complete || mine.componentIssues.length || opponent.componentIssues.length) return null;
if (!(bbStrictFinite(ptsMine) && Number.isInteger(Number(ptsMine)) && Number(ptsMine) >= 0 && bbStrictFinite(ptsOpp) && Number.isInteger(Number(ptsOpp)) && Number(ptsOpp) >= 0)) return null;
const possM = bbEstimateTeamPossessions(mine.fields.fga, mine.fields.fta, mine.fields.oreb, mine.fields.tov);
const possO = bbEstimateTeamPossessions(opponent.fields.fga, opponent.fields.fta, opponent.fields.oreb, opponent.fields.tov);
if (!(Number.isFinite(possM) && Number.isFinite(possO) && possM > 0 && possO > 0)) return null;
if (!(bbStrictFinite(regMinutes) && Number(regMinutes) > 0)) return null;
const policy = bbPaceAuditResolveConsistencyPolicy({
competitionId: competitionId,
seasonId: seasonId,
regulationMinutes: Number(regMinutes)
});
const relativeDisagreement = bbPaceAuditRelativeDisagreement(possM, possO);
if (!policy.ok || !Number.isFinite(relativeDisagreement) || relativeDisagreement > policy.maxRelativeDisagreement) return null;
const paceTeam = possM * (48 / Number(regMinutes)), paceOpponent = possO * (48 / Number(regMinutes));
const averagePossessions = (possM + possO) / 2;
const pace = averagePossessions * (48 / Number(regMinutes));
if (![ paceTeam, paceOpponent, pace ].every(Number.isFinite) || [ paceTeam, paceOpponent, pace ].some(v => v < policy.minimumPacePer48 || v > policy.maximumPacePer48)) return null;
const ortg = 100 * Number(ptsMine) / averagePossessions;
const drtg = 100 * Number(ptsOpp) / averagePossessions;
const ortgOwnPossessions = 100 * Number(ptsMine) / possM;
const drtgOpponentPossessions = 100 * Number(ptsOpp) / possO;
if (!(bbStrictFinite(pace) && pace > 0 && bbStrictFinite(ortg) && bbStrictFinite(drtg))) return null;
return {
pace: Number(pace.toFixed(2)),
ortg: Number(ortg.toFixed(2)),
drtg: Number(drtg.toFixed(2)),
ortgOwnPossessions: Number(ortgOwnPossessions.toFixed(2)),
drtgOpponentPossessions: Number(drtgOpponentPossessions.toFixed(2)),
ratingBasis: "two_team_average_possessions",
possessions: Number(averagePossessions.toFixed(2)),
possessionsTeam: Number(possM.toFixed(3)),
possessionsOpponent: Number(possO.toFixed(3)),
averagePossessions: Number(averagePossessions.toFixed(3)),
possessionConsistencyPolicy: policy,
possessionRelativeDifference: Number(relativeDisagreement.toFixed(6)),
possessionSource: "calculated_boxscore_estimate"
};
}
