/* PART of index.html. Inside buildEuroleagueTeamStats, piece 2 of 2. */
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
const homeGameRows5 = _homeVenue.slice(0, 5);
const awayGameRows5 = _awayVenue.slice(0, 5);
const homeH1GameRows5 = _homeVenue.filter(r => Number.isInteger(r.h1) && Number.isInteger(r.oh1)).slice(0, 5);
const awayH1GameRows5 = _awayVenue.filter(r => Number.isInteger(r.h1) && Number.isInteger(r.oh1)).slice(0, 5);
const homeH2GameRows5 = _homeVenue.filter(r => Number.isInteger(r.h2) && Number.isInteger(r.oh2)).slice(0, 5);
const awayH2GameRows5 = _awayVenue.filter(r => Number.isInteger(r.h2) && Number.isInteger(r.oh2)).slice(0, 5);
const homeQGameRows5 = _homeVenue.filter(r => [ r.q1, r.q2, r.q3, r.q4, r.oppQ1, r.oppQ2, r.oppQ3, r.oppQ4 ].every(Number.isInteger)).slice(0, 5);
