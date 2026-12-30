/* PART of index.html. */
function buildKblTeamStats(teamCode, allGames) {
const tCode = String(teamCode || "");
if (!tCode) return null;
let _regUnverifiedCount = 0;
const _allUnique = Array.from(new Map((allGames || []).filter(g => g && (g.id || g.gmkey)).map(g => [ String(g.id || g.gmkey), g ])).values());
const played = _allUnique.filter(g => !(Date.parse(g.date || "") > Date.now())).filter(g => !bbH2HHasInvalidSettlementStatus(g) && (kblGameIsPlayed(g) || String(g?.status || "").toLowerCase() === "result")).filter(g => {
const hc = String(g?.home?.code || "");
const ac = String(g?.away?.code || "");
return hc === tCode || ac === tCode;
}).filter(g => typeof isGameOnOrAfter2022 === "function" ? isGameOnOrAfter2022(g?.date || g?.gameDate) : true).map(g => {
const hc = String(g?.home?.code || "");
const isHome = hc === tCode;
const me = isHome ? g.home : g.away;
const opp = isHome ? g.away : g.home;
const finalMs = Number(me?.score), finalOs = Number(opp?.score);
const _eventOT = g.overtime === true || g.__bbPaceAuditByClub && g.__bbPaceAuditByClub[tCode] && g.__bbPaceAuditByClub[tCode].overtimeVerified === true && g.__bbPaceAuditByClub[tCode].overtime === true;
const _msC = bbRegCore(me, me?.score, _eventOT), _osC = bbRegCore(opp, opp?.score, _eventOT);
const regulationVerified = _msC.ok === true && _osC.ok === true && Number.isInteger(_msC.v) && Number.isInteger(_osC.v) && finalMs !== finalOs;
const ms = regulationVerified ? _msC.v : NaN, os = regulationVerified ? _osC.v : NaN;
const regulationMs = regulationVerified ? _msC.v : null;
const regulationOs = regulationVerified ? _osC.v : null;
const h1m = regulationVerified ? bbQuarterH1(me) : null;
const h1o = regulationVerified ? bbQuarterH1(opp) : null;
const h2m = regulationVerified && Number.isInteger(h1m) && h1m > 0 && h1m <= regulationMs ? regulationMs - h1m : null;
const h2o = regulationVerified && Number.isInteger(h1o) && h1o > 0 && h1o <= regulationOs ? regulationOs - h1o : null;
const provider = g.utid != null || g.srMatchId ? "sportradar" : "kbl";
const isKblScope = provider === "kbl" && (g.feedScopeVerified === true || typeof kblIsDomesticRegular === "function" && kblIsDomesticRegular(g));
return {
id: String(g.id || g.gmkey || ""),
date: g.date || g.gameDate || "",
teamId: tCode,
opponentId: String(opp?.code || ""),
completed: true,
provider: provider,
competitionId: String(bbH2HEventCompetitionId(g) || (g.feedScopeVerified === true ? String(g.feedScopeKey || "kbl:domestic-regular") : "")),
competitionName: bbH2HEventCompetitionId(g) ? "Sportradar competition " + String(g.utid || "") : "KBL domestic regular season (verified feed scope)",
seasonId: g.seasonId != null && String(g.seasonId) !== "" ? String(g.seasonId) : (provider === "kbl" ? (String(bbKblSeasonFromDate(g.date || g.gameDate) || "") !== "" ? String(bbKblSeasonFromDate(g.date || g.gameDate)) : (g.seasonCategory != null && String(g.seasonCategory) !== "" ? String(g.seasonCategory) : null)) : (g.seasonCategory != null && String(g.seasonCategory) !== "" ? String(g.seasonCategory) : null)),
seasonCategory: String(g.seasonCategory || "").toUpperCase(),
feedScopeVerified: isKblScope,
feedScopeProvider: isKblScope ? "kbl-official-domestic-regular" : "",
feedScopeKey: isKblScope ? "kbl:domestic-regular" : "",
isHome: bbNeutralGame(g) ? null : isHome,
ms: ms,
os: os,
regulationMs: regulationMs,
regulationOs: regulationOs,
regulationVerified: regulationVerified,
overtime: regulationVerified ? finalMs > regulationMs || finalOs > regulationOs : null,
regUnverified: !regulationVerified,
detailAsked: g.detailAsked === true || g.detailFailed === true,
h1m: h1m,
h1o: h1o,
h2m: h2m,
h2o: h2o,
qm: bbQxQ4(me),
qo: bbQxQ4(opp)
};
}).map(g => {
if (g.regulationVerified === true && !(Number.isInteger(g.ms) && Number.isInteger(g.os) && g.ms > 0 && g.os > 0 && g.ms <= 250 && g.os <= 250)) {
g.regulationVerified = false;
g.regUnverified = true;
g.ms = NaN;
g.os = NaN;
}
return g;
}).filter(g => {
if (g.regUnverified && g.detailAsked) _regUnverifiedCount++;
return true;
}).sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));
let unique = played;
try {
let _asOf = typeof resolvePredictionAsOf === "function" && resolvePredictionAsOf(null, null) || "";
if (!_asOf && typeof getCurrentFixtureMeta === "function") {
const _fm = getCurrentFixtureMeta();
_asOf = _fm && (_fm.eventDate || _fm.predictionDate || _fm.asOf || _fm.date) || "";
}
if (_asOf && typeof filterEventsAsOf === "function") {
unique = filterEventsAsOf(unique, _asOf);
}
} catch (_eAsOf) {
unique = [];
}
const _h1Ok = g => g.regulationVerified === true && Number.isInteger(g.h1m) && Number.isInteger(g.h1o) && g.h1m > 0 && g.h1o > 0 && g.h1m <= g.regulationMs && g.h1o <= g.regulationOs;
const _activeLeagueKey = String(document.getElementById("leagueSelect")?.value || "");
const _regulationPeriods = typeof getLeagueRegulationPeriods === "function" ? getLeagueRegulationPeriods(_activeLeagueKey) : null;
const _needsFourQuarters = _regulationPeriods === 4;
const _qOk = g => !!g && g.regulationVerified === true && Number.isInteger(g.regulationMs) && Number.isInteger(g.regulationOs) && Array.isArray(g.qm) && g.qm.length === 4 && Array.isArray(g.qo) && g.qo.length === 4 && g.qm.every(v => Number.isInteger(v) && v >= 0) && g.qo.every(v => Number.isInteger(v) && v >= 0) && g.qm.reduce((a, v) => a + v, 0) === g.regulationMs && g.qo.reduce((a, v) => a + v, 0) === g.regulationOs;
const eligiblePool = unique;
const _sameEventComplete = g => _h1Ok(g) && Number.isInteger(g.h2m) && Number.isInteger(g.h2o) && g.h2m >= 0 && g.h2o >= 0 && g.h1m + g.h2m === g.regulationMs && g.h1o + g.h2o === g.regulationOs && (!_needsFourQuarters || _qOk(g) && g.h1m === g.qm[0] + g.qm[1] && g.h1o === g.qo[0] + g.qo[1] && g.h2m === g.qm[2] + g.qm[3] && g.h2o === g.qo[2] + g.qo[3]);
const chosen5 = eligiblePool.filter(_sameEventComplete).slice(0, 20);
const h1Chosen5 = chosen5;
const chosen = chosen5.slice(0, 20);
const h1Chosen = chosen5.slice(0, 20);
const qChosen = _needsFourQuarters ? chosen5 : [];
if (chosen.length < 1) return null;
const scored = [];
const allowed = [];
const scoredDates = [];
const allowedDates = [];
const h1Scored = [];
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
const overallGameRows5 = chosen5.map(g => ({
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
}));
const h1Scored5 = h1Chosen5.map(g => Math.round(g.h1m));
const h1Allowed5 = h1Chosen5.map(g => Math.round(g.h1o));
const h1ScoredDates5 = h1Chosen5.map(g => g.date || null);
const h1AllowedDates5 = h1Chosen5.map(g => g.date || null);
const h1GameRows5 = h1Chosen5.map(g => ({
eventId: String(g.id || ""),
date: g.date || null,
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
competitionId: g.competitionId || null,
seasonCategory: g.seasonCategory || "",
feedScopeProvider: g.feedScopeProvider || "",
feedScopeKey: g.feedScopeKey || "",
feedScopeVerified: g.feedScopeVerified === true,
teamId: g.teamId || tCode,
opponentId: g.opponentId || "",
completed: g.completed === true,
provider: g.provider || "kbl",
isHome: g.isHome === true ? true : g.isHome === false ? false : null
}));
const qGameRows5 = qChosen.map(g => ({
eventId: String(g.id || ""),
date: g.date || null,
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
q1: Math.round(g.qm[0]),
q2: Math.round(g.qm[1]),
q3: Math.round(g.qm[2]),
q4: Math.round(g.qm[3]),
oppQ1: Math.round(g.qo[0]),
oppQ2: Math.round(g.qo[1]),
oppQ3: Math.round(g.qo[2]),
oppQ4: Math.round(g.qo[3]),
competitionId: g.competitionId || null,
seasonCategory: g.seasonCategory || "",
feedScopeProvider: g.feedScopeProvider || "",
feedScopeKey: g.feedScopeKey || "",
feedScopeVerified: g.feedScopeVerified === true,
teamId: g.teamId || tCode,
opponentId: g.opponentId || "",
completed: g.completed === true,
provider: g.provider || "kbl",
isHome: g.isHome === true ? true : g.isHome === false ? false : null
}));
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
pace5: []
};
}
