/* PART of index.html. */
const _mapKblVenueRow = g => ({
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
const _homeVenue = eligiblePool.filter(g => g.regulationVerified === true && Number(g.ms) > 0 && Number(g.os) > 0 && g.isHome === true).map(_mapKblVenueRow);
const _awayVenue = eligiblePool.filter(g => g.regulationVerified === true && Number(g.ms) > 0 && Number(g.os) > 0 && g.isHome === false).map(_mapKblVenueRow);
const homeGameRows5 = _homeVenue.slice(0, 5);
const awayGameRows5 = _awayVenue.slice(0, 5);
const homeH1GameRows5 = _homeVenue.filter(r => Number.isInteger(r.h1) && Number.isInteger(r.oh1)).slice(0, 5);
const awayH1GameRows5 = _awayVenue.filter(r => Number.isInteger(r.h1) && Number.isInteger(r.oh1)).slice(0, 5);
const homeH2GameRows5 = _homeVenue.filter(r => Number.isInteger(r.h2) && Number.isInteger(r.oh2)).slice(0, 5);
const awayH2GameRows5 = _awayVenue.filter(r => Number.isInteger(r.h2) && Number.isInteger(r.oh2)).slice(0, 5);
const homeQGameRows5 = _homeVenue.filter(r => [ r.q1, r.q2, r.q3, r.q4, r.oppQ1, r.oppQ2, r.oppQ3, r.oppQ4 ].every(Number.isInteger)).slice(0, 5);
const awayQGameRows5 = _awayVenue.filter(r => [ r.q1, r.q2, r.q3, r.q4, r.oppQ1, r.oppQ2, r.oppQ3, r.oppQ4 ].every(Number.isInteger)).slice(0, 5);
return {
scored: scored.slice(0, 20),
allowed: allowed.slice(0, 20),
scored5: scored5,
allowed5: allowed5,
scoredDates5: scoredDates5,
allowedDates5: allowedDates5,
ftScoredDates5: scoredDates5,
ftAllowedDates5: allowedDates5,
overallGameRows5: overallGameRows5,
eventIds5: eventIds5,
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
