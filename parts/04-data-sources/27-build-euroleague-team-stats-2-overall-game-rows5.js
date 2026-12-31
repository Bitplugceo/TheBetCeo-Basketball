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
