/* PART of index.html. Inside buildEuroleagueTeamStats, piece 1 of 2. */
const h1AllowedDates = [];
const eventIds = [];
const overallGameRows = [];
const paceAuditRows = [];
const _feedCompetitionCode = String(allGames && allGames.__bbFeedCompetitionCode || (typeof getIncrowdEuroCompetition === "function" ? getIncrowdEuroCompetition(leagueKey || (typeof document !== "undefined" ? document.getElementById("leagueSelect")?.value : "euroleague")).competition : "E") || "E").toUpperCase();
const _feedScopeKey = "incrowd-euro:" + _feedCompetitionCode;
const _paceProvider = "incrowd-euro:" + _feedCompetitionCode;
const qSc = [ [], [], [], [] ], qAl = [ [], [], [], [] ];
let qGames = 0;
chosen.forEach(g => {
scored.push(Math.round(g.ms));
allowed.push(Math.round(g.os));
scoredDates.push(g.date || null);
allowedDates.push(g.date || null);
eventIds.push(g.id || null);
const _row = {
eventId: String(g.id || ""),
date: g.date || null,
competitionId: g.competitionId || null,
competitionName: g.competitionName || "",
seasonId: g.seasonId || null,
teamId: g.teamId || "",
opponentId: g.opponentId || "",
completed: g.completed === true,
provider: g.provider || "euroleague",
isHome: g.isHome === true ? true : g.isHome === false ? false : null,
feedScopeProvider: g.feedScopeProvider || "",
feedCompetitionCode: g.feedCompetitionCode || "",
feedSeasonCode: g.feedSeasonCode || "",
feedScopeKey: g.feedScopeKey || "",
feedScopeVerified: g.feedScopeVerified === true,
paceAudit: g.paceAudit || null,
myFT: Math.round(g.ms),
oppFT: Math.round(g.os),
regulationScore: g.regulationVerified ? Math.round(g.regulationMs) : null,
opponentRegulationScore: g.regulationVerified ? Math.round(g.regulationOs) : null,
regulationScoreVerified: g.regulationVerified === true,
overtime: typeof g.overtime === "boolean" ? g.overtime : null,
h1: Number.isInteger(g.h1m) && Number.isInteger(g.h1o) && g.h1m > 0 && g.h1o > 0 ? g.h1m : null,
oh1: Number.isInteger(g.h1m) && Number.isInteger(g.h1o) && g.h1m > 0 && g.h1o > 0 ? g.h1o : null,
h2: Number.isInteger(g.h2m) ? g.h2m : null,
oh2: Number.isInteger(g.h2o) ? g.h2o : null,
q1: Array.isArray(g.qm) && g.qm.length === 4 ? g.qm[0] : null,
q2: Array.isArray(g.qm) && g.qm.length === 4 ? g.qm[1] : null,
q3: Array.isArray(g.qm) && g.qm.length === 4 ? g.qm[2] : null,
q4: Array.isArray(g.qm) && g.qm.length === 4 ? g.qm[3] : null,
oppQ1: Array.isArray(g.qo) && g.qo.length === 4 ? g.qo[0] : null,
oppQ2: Array.isArray(g.qo) && g.qo.length === 4 ? g.qo[1] : null,
oppQ3: Array.isArray(g.qo) && g.qo.length === 4 ? g.qo[2] : null,
oppQ4: Array.isArray(g.qo) && g.qo.length === 4 ? g.qo[3] : null
};
overallGameRows.push(_row);
paceAuditRows.push(_row.paceAudit || {
eventId: _row.eventId,
date: _row.date,
competitionId: _row.competitionId,
competitionName: _row.competitionName || "EuroLeague / EuroCup competition feed",
league: String(leagueKey || (typeof document !== "undefined" ? document.getElementById("leagueSelect")?.value || "euroleague" : "euroleague")),
teamId: _row.teamId,
opponentId: _row.opponentId,
provider: _paceProvider,
completed: true,
overtime: null,
regulationMinutes: 40,
feedScopeKey: _feedScopeKey,
feedCompetitionCode: _feedCompetitionCode,
feedScopeProvider: _paceProvider,
feedSeasonCode: String(g.seasonId || ""),
feedScopeVerified: g.feedScopeVerified === true,
q1: _row.q1,
q2: _row.q2,
q3: _row.q3,
q4: _row.q4,
oppQ1: _row.oppQ1,
oppQ2: _row.oppQ2,
oppQ3: _row.oppQ3,
oppQ4: _row.oppQ4,
team: {
fga: null,
fta: null,
oreb: null,
tov: null
},
opponent: {
fga: null,
fta: null,
oreb: null,
tov: null
},
missingComponents: [ "team.fga", "team.fta", "team.oreb", "team.tov", "opponent.fga", "opponent.fta", "opponent.oreb", "opponent.tov" ],
existingCalculatorAccepted: false,
status: "provider_boxscore_components_unavailable",
reason: String(g.__bbPaceAuditUnavailable || "No verified per-game boxscore totals were available for this historical event."),
metrics: null
});
});
