/* PART of index.html. Inside buildEuroleagueTeamStats, piece 2 of 2. */
h1GameRows.forEach(g => {
h1Scored.push(g.h1);
h1Allowed.push(g.oh1);
h1ScoredDates.push(g.date || null);
h1AllowedDates.push(g.date || null);
});
const scored5 = chosen5.map(g => Math.round(g.ms));
const allowed5 = chosen5.map(g => Math.round(g.os));
const scoredDates5 = chosen5.map(g => g.date || null);
const allowedDates5 = chosen5.map(g => g.date || null);
const eventIds5 = chosen5.map(g => g.id || null);
const overallGameRows5 = chosen5.map(g => ({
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
q1: Array.isArray(g.qm) && g.qm.length === 4 && g.regulationVerified ? g.qm[0] : null,
q2: Array.isArray(g.qm) && g.qm.length === 4 && g.regulationVerified ? g.qm[1] : null,
q3: Array.isArray(g.qm) && g.qm.length === 4 && g.regulationVerified ? g.qm[2] : null,
q4: Array.isArray(g.qm) && g.qm.length === 4 && g.regulationVerified ? g.qm[3] : null,
oppQ1: Array.isArray(g.qo) && g.qo.length === 4 && g.regulationVerified ? g.qo[0] : null,
oppQ2: Array.isArray(g.qo) && g.qo.length === 4 && g.regulationVerified ? g.qo[1] : null,
oppQ3: Array.isArray(g.qo) && g.qo.length === 4 && g.regulationVerified ? g.qo[2] : null,
oppQ4: Array.isArray(g.qo) && g.qo.length === 4 && g.regulationVerified ? g.qo[3] : null
}));
const h1Scored5 = h1Chosen5.map(g => Math.round(g.h1m));
const h1Allowed5 = h1Chosen5.map(g => Math.round(g.h1o));
const h1ScoredDates5 = h1Chosen5.map(g => g.date || null);
const h1AllowedDates5 = h1Chosen5.map(g => g.date || null);
const h1GameRows5 = h1Chosen5.map(g => ({
eventId: String(g.id || ""),
date: g.date || null,
competitionId: g.competitionId || null,
competitionName: g.competitionName || "",
seasonId: g.seasonId || null,
teamId: g.teamId || "",
opponentId: g.opponentId || "",
completed: g.completed === true,
provider: g.provider || "euroleague",
feedScopeProvider: g.feedScopeProvider || "",
feedCompetitionCode: g.feedCompetitionCode || "",
feedSeasonCode: g.feedSeasonCode || "",
feedScopeKey: g.feedScopeKey || "",
feedScopeVerified: g.feedScopeVerified === true,
isHome: g.isHome === true ? true : g.isHome === false ? false : null,
myFT: Math.round(g.ms),
oppFT: Math.round(g.os),
regulationScore: g.regulationVerified ? Math.round(g.regulationMs) : null,
opponentRegulationScore: g.regulationVerified ? Math.round(g.regulationOs) : null,
regulationScoreVerified: g.regulationVerified === true,
overtime: typeof g.overtime === "boolean" ? g.overtime : null,
h1: Math.round(g.h1m),
oh1: Math.round(g.h1o),
h2: Number.isInteger(g.h2m) ? g.h2m : null,
oh2: Number.isInteger(g.h2o) ? g.h2o : null
}));
const qGameRows5 = qChosen.map(g => ({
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
myFT: Math.round(g.ms),
oppFT: Math.round(g.os),
regulationScore: g.regulationVerified ? Math.round(g.regulationMs) : null,
opponentRegulationScore: g.regulationVerified ? Math.round(g.regulationOs) : null,
regulationScoreVerified: g.regulationVerified === true,
overtime: typeof g.overtime === "boolean" ? g.overtime : null,
h1: Math.round(g.h1m),
oh1: Math.round(g.h1o),
h2: Number.isInteger(g.h2m) ? g.h2m : null,
oh2: Number.isInteger(g.h2o) ? g.h2o : null,
q1: Math.round(g.qm[0]),
q2: Math.round(g.qm[1]),
q3: Math.round(g.qm[2]),
q4: Math.round(g.qm[3]),
oppQ1: Math.round(g.qo[0]),
oppQ2: Math.round(g.qo[1]),
oppQ3: Math.round(g.qo[2]),
oppQ4: Math.round(g.qo[3])
}));
qChosen.forEach(g => {
for (let _qi = 0; _qi < 4; _qi++) {
qSc[_qi].push(Math.round(g.qm[_qi]));
qAl[_qi].push(Math.round(g.qo[_qi]));
}
qGames++;
});
const _mapEuroVenueRow = g => ({
eventId: String(g.id || ""),
date: g.date || null,
competitionId: g.competitionId || null,
competitionName: g.competitionName || "",
seasonId: g.seasonId || null,
teamId: g.teamId || tCode,
opponentId: g.opponentId || "",
completed: g.completed === true,
provider: g.provider || "euroleague",
isHome: g.isHome === true ? true : g.isHome === false ? false : null,
feedScopeProvider: g.feedScopeProvider || "",
feedCompetitionCode: g.feedCompetitionCode || "",
feedSeasonCode: g.feedSeasonCode || "",
feedScopeKey: g.feedScopeKey || "",
feedScopeVerified: g.feedScopeVerified === true,
myFT: Math.round(g.ms),
oppFT: Math.round(g.os),
regulationScore: g.regulationVerified ? Math.round(g.regulationMs) : null,
opponentRegulationScore: g.regulationVerified ? Math.round(g.regulationOs) : null,
regulationScoreVerified: g.regulationVerified === true,
overtime: typeof g.overtime === "boolean" ? g.overtime : null,
h1: Number.isInteger(g.h1m) ? g.h1m : null,
oh1: Number.isInteger(g.h1o) ? g.h1o : null,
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
});
const _homeVenue = eligiblePool.filter(g => g.regulationVerified === true && Number(g.ms) > 0 && Number(g.os) > 0 && g.isHome === true).map(_mapEuroVenueRow);
const _awayVenue = eligiblePool.filter(g => g.regulationVerified === true && Number(g.ms) > 0 && Number(g.os) > 0 && g.isHome === false).map(_mapEuroVenueRow);
const homeGameRows5 = _homeVenue.slice(0, 10);
const awayGameRows5 = _awayVenue.slice(0, 10);
const homeH1GameRows5 = _homeVenue.filter(r => Number.isInteger(r.h1) && Number.isInteger(r.oh1)).slice(0, 10);
const awayH1GameRows5 = _awayVenue.filter(r => Number.isInteger(r.h1) && Number.isInteger(r.oh1)).slice(0, 10);
const homeH2GameRows5 = _homeVenue.filter(r => Number.isInteger(r.h2) && Number.isInteger(r.oh2)).slice(0, 10);
const awayH2GameRows5 = _awayVenue.filter(r => Number.isInteger(r.h2) && Number.isInteger(r.oh2)).slice(0, 10);
const homeQGameRows5 = _homeVenue.filter(r => [ r.q1, r.q2, r.q3, r.q4, r.oppQ1, r.oppQ2, r.oppQ3, r.oppQ4 ].every(Number.isInteger)).slice(0, 10);
const awayQGameRows5 = _awayVenue.filter(r => [ r.q1, r.q2, r.q3, r.q4, r.oppQ1, r.oppQ2, r.oppQ3, r.oppQ4 ].every(Number.isInteger)).slice(0, 10);
return {
scored: scored.slice(0, 20),
allowed: allowed.slice(0, 20),
scored5: scored5,
allowed5: allowed5,
scoredDates5: scoredDates5,
allowedDates5: allowedDates5,
ftScoredDates5: scoredDates5,
ftAllowedDates5: allowedDates5,
eventIds5: eventIds5,
overallGameRows5: overallGameRows5,
h1Scored5: h1Scored5,
h1Allowed5: h1Allowed5,
h1ScoredDates5: h1ScoredDates5,
h1AllowedDates5: h1AllowedDates5,
h1GameRows5: h1GameRows5,
homeGameRows: homeGameRows5,
homeGameRows5: homeGameRows5,
awayGameRows: awayGameRows5,
awayGameRows5: awayGameRows5,
homeH1GameRows5: homeH1GameRows5,
awayH1GameRows5: awayH1GameRows5,
homeH2GameRows5: homeH2GameRows5,
awayH2GameRows5: awayH2GameRows5,
homeQ1GameRows5: homeQGameRows5,
homeQ2GameRows5: homeQGameRows5,
homeQ3GameRows5: homeQGameRows5,
homeQ4GameRows5: homeQGameRows5,
awayQ1GameRows5: awayQGameRows5,
awayQ2GameRows5: awayQGameRows5,
awayQ3GameRows5: awayQGameRows5,
awayQ4GameRows5: awayQGameRows5,
/* Design: Half and quarter rows share one set of games: only games with every period known. */
h2GameRows5: h1GameRows5,
q1GameRows5: qGameRows5,
q2GameRows5: qGameRows5,
q3GameRows5: qGameRows5,
q4GameRows5: qGameRows5,
h1Scored: h1Scored.slice(0, 20),
h1Allowed: h1Allowed.slice(0, 20),
h1GameRows: h1GameRows,
h1GamesFound: h1Chosen.length,
eventIds: eventIds.slice(0, 20),
overallGameRows: overallGameRows,
strictPool: eligiblePool,
paceAuditRows: paceAuditRows,
source: _paceProvider,
feedScopeKey: _feedScopeKey,
inputIntegrity: {
ok: overallGameRows.length === scored.length && scored.length === allowed.length && overallGameRows.length >= 5,
overallAligned: overallGameRows.length === scored.length && scored.length === allowed.length,
completeOverall: overallGameRows.length,
overallGameRows: overallGameRows,
h1Aligned: h1Scored.length === h1Allowed.length && (h1Scored.length === 0 || h1Scored.length === h1GameRows.length),
h1GameRows: h1GameRows,
h1GameRows5: h1GameRows5,
completeH1: h1Chosen.length,
completeQuarterGames: qGames
},
scoredDates: scoredDates.slice(0, 20),
ftScoredDates: scoredDates.slice(0, 20),
allowedDates: allowedDates.slice(0, 20),
ftAllowedDates: allowedDates.slice(0, 20),
h1ScoredDates: h1ScoredDates.slice(0, 20),
h1AllowedDates: h1AllowedDates.slice(0, 20),
qScored: qSc.map(a => a.slice(0, 20)),
qAllowed: qAl.map(a => a.slice(0, 20)),
qGames: qGames,
ftGames: scored.length,
regUnverified: _regUnverifiedCount,
ortg5: [],
drtg5: [],
pace5: [],
ortg5_h1: [],
drtg5_h1: [],
pace5_h1: [],
lastGameDate: unique[0]?.date || null,
sos: null
};
}
