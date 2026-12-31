/* PART of index.html. */
const h1Allowed = [];
const h1ScoredDates = [];
const h1AllowedDates = [];
const eventIds = [];
const overallGameRows = [];
const qSc = [ [], [], [], [] ], qAl = [ [], [], [], [] ];
let qGames = 0;
chosen.forEach(g => {
scored.push(Math.round(g.ms));
allowed.push(Math.round(g.os));
scoredDates.push(g.date || null);
allowedDates.push(g.date || null);
eventIds.push(g.id || null);
overallGameRows.push({
eventId: String(g.id || ""),
date: g.date || null,
competitionId: g.competitionId || null,
competitionName: g.competitionName || "",
seasonId: g.seasonId || null,
seasonCategory: g.seasonCategory || "",
feedScopeProvider: g.feedScopeProvider || "",
feedScopeKey: g.feedScopeKey || "",
feedScopeVerified: g.feedScopeVerified === true,
teamId: g.teamId || tCode,
opponentId: g.opponentId || "",
completed: g.completed === true,
provider: g.provider || "kbl",
isHome: g.isHome === true ? true : g.isHome === false ? false : null,
myFT: Math.round(g.ms),
oppFT: Math.round(g.os),
regulationScore: g.regulationVerified ? Math.round(g.regulationMs) : null,
opponentRegulationScore: g.regulationVerified ? Math.round(g.regulationOs) : null,
regulationScoreVerified: g.regulationVerified === true,
overtime: typeof g.overtime === "boolean" ? g.overtime : null,
h1: _h1Ok(g) ? g.h1m : null,
oh1: _h1Ok(g) ? g.h1o : null,
h2: Number.isInteger(g.h2m) ? g.h2m : null,
oh2: Number.isInteger(g.h2o) ? g.h2o : null,
q1: _qOk(g) ? g.qm[0] : null,
q2: _qOk(g) ? g.qm[1] : null,
q3: _qOk(g) ? g.qm[2] : null,
q4: _qOk(g) ? g.qm[3] : null,
oppQ1: _qOk(g) ? g.qo[0] : null,
oppQ2: _qOk(g) ? g.qo[1] : null,
oppQ3: _qOk(g) ? g.qo[2] : null,
oppQ4: _qOk(g) ? g.qo[3] : null
});
});
const h1GameRows = h1Chosen.map(g => ({
eventId: String(g.id || ""),
date: g.date || null,
competitionId: g.competitionId || null,
competitionName: g.competitionName || "",
seasonId: g.seasonId || null,
seasonCategory: g.seasonCategory || "",
feedScopeProvider: g.feedScopeProvider || "",
feedScopeKey: g.feedScopeKey || "",
feedScopeVerified: g.feedScopeVerified === true,
teamId: g.teamId || tCode,
opponentId: g.opponentId || "",
completed: g.completed === true,
provider: g.provider || "kbl",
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
if (h1Chosen.length > 0) h1Chosen.forEach(g => {
h1Scored.push(Math.round(g.h1m));
h1Allowed.push(Math.round(g.h1o));
h1ScoredDates.push(g.date || null);
h1AllowedDates.push(g.date || null);
});
qChosen.forEach(g => {
for (let _qi = 0; _qi < 4; _qi++) {
qSc[_qi].push(Math.round(g.qm[_qi]));
qAl[_qi].push(Math.round(g.qo[_qi]));
}
qGames++;
});
const scored5 = chosen5.map(g => Math.round(g.ms));
const allowed5 = chosen5.map(g => Math.round(g.os));
const scoredDates5 = chosen5.map(g => g.date || null);
const allowedDates5 = chosen5.map(g => g.date || null);
const eventIds5 = chosen5.map(g => g.id || null);
