/* PART of index.html. */
/* LOCKED INPUT bbEuroApplyHistoryBoxscore: owner order, do not change. */
function bbEuroApplyHistoryBoxscore(game, box, league) {
if (!game || !box || box.ok !== true) return false;
const overtime = typeof box.overtimeValue === "boolean" ? box.overtimeValue : null;
const homeCode = bbEuroGameSideCode(game.home || game.local), awayCode = bbEuroGameSideCode(game.away || game.road);
if (!homeCode || !awayCode || homeCode === awayCode || !bbEuroBoxscoreIsGame(box, game)) return false;
const hInputs = bbPaceAuditReadInputs(box.home), aInputs = bbPaceAuditReadInputs(box.away);
const hm = Number(game.home?.score ?? game.local?.score), am = Number(game.away?.score ?? game.road?.score), regMinutes = getLeagueRegulationMinutes(league);
const euroCompetitionId = bbH2HEventCompetitionId(game) || null;
const euroFeedScope = bbH2HVerifyIncrowdEuroFeedScope(game, league);
const euroPaceCompetitionId = euroCompetitionId || (euroFeedScope.verified ? "feed:" + euroFeedScope.key : "");
const euroSeasonId = String(game.seasonId || game.__bbSeasonCode || game.seasonCode || "");
let advancedHome = null, advancedAway = null;
if (hInputs.complete && aInputs.complete && overtime === false) {
try {
advancedHome = calculateAdvancedMetrics(box.home, box.away, hm, am, regMinutes, league, euroPaceCompetitionId, euroSeasonId);
advancedAway = calculateAdvancedMetrics(box.away, box.home, am, hm, regMinutes, league, euroPaceCompetitionId, euroSeasonId);
} catch (_calcEuro) {}
}
game.__bbPaceAuditByClub = game.__bbPaceAuditByClub || {};
const euroScopeArgs = euroFeedScope.verified ? {
paceCompetitionId: euroPaceCompetitionId,
feedScopeVerified: true,
feedScopeProvider: "incrowd-euro:" + euroFeedScope.competitionCode,
feedScopeKey: euroFeedScope.key,
feedCompetitionCode: euroFeedScope.competitionCode,
feedSeasonCode: euroFeedScope.seasonCode
} : {};
game.__bbPaceAuditByClub[homeCode] = bbBuildPaceAuditObservation(Object.assign({
eventId: String(game.id || game.identifier || ""),
date: game.date,
competitionId: euroCompetitionId,
competitionName: game.competitionName || "EuroLeague / EuroCup",
league: league,
teamId: homeCode,
opponentId: awayCode,
provider: box.provider,
completed: true,
overtime: overtime === true,
overtimeVerified: typeof overtime === "boolean",
regulationMinutes: regMinutes,
pointsFor: hm,
pointsAgainst: am,
sMapMine: box.home,
sMapOpp: box.away,
boxscorePresent: true,
teamRowsPresent: true,
advanced: !!advancedHome,
seasonId: euroSeasonId
}, euroScopeArgs));
game.__bbPaceAuditByClub[awayCode] = bbBuildPaceAuditObservation(Object.assign({
eventId: String(game.id || game.identifier || ""),
date: game.date,
competitionId: euroCompetitionId,
competitionName: game.competitionName || "EuroLeague / EuroCup",
league: league,
teamId: awayCode,
opponentId: homeCode,
provider: box.provider,
completed: true,
overtime: overtime === true,
overtimeVerified: typeof overtime === "boolean",
regulationMinutes: regMinutes,
pointsFor: am,
pointsAgainst: hm,
sMapMine: box.away,
sMapOpp: box.home,
boxscorePresent: true,
teamRowsPresent: true,
advanced: !!advancedAway,
seasonId: euroSeasonId
}, euroScopeArgs));
bbEuroRefreshCurrentAdvancedRows(game, league);
return true;
}
/* END LOCKED INPUT */
