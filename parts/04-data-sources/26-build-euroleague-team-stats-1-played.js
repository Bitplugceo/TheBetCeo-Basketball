/* PART of index.html. Inside buildEuroleagueTeamStats, piece 1 of 2. */
function buildEuroleagueTeamStats(teamCode, allGames, asOfOverride, excludeGameId, integrityCompetitionId, leagueKey) {
if (window.__bbTypedHistoryGen != null && window.__bbTypedHistoryGen === window.__espnCoreFetchGen) return null;
const tCode = String(teamCode || "").toUpperCase();
if (!tCode) return null;
let _regUnverifiedCount = 0;
const _qn = g => [ g.home || g.local, g.away || g.road ].reduce((n, s) => { const q = s && (s.quarters || s.partials) || {}; return n + Object.values(q).filter(v => v != null && v !== "" && Number.isFinite(Number(v))).length; }, 0), _byId = new Map;
(allGames || []).filter(g => g && (g.id || g.identifier)).forEach(g => { const k = String(g.id || g.identifier), was = _byId.get(k); if (!was || _qn(g) >= _qn(was)) _byId.set(k, g); });
const _allUnique = Array.from(_byId.values());
const played = _allUnique.filter(g => euroleagueGameIsPlayed(g)).filter(g => {
const hc = bbEuroGameSideCode(g?.home || g?.local);
const ac = bbEuroGameSideCode(g?.away || g?.road);
return hc === tCode || ac === tCode;
}).filter(g => typeof isGameOnOrAfter2022 === "function" ? isGameOnOrAfter2022(g?.date) : true).map(g => {
const homeSide = g?.home || g?.local, awaySide = g?.away || g?.road;
const hc = bbEuroGameSideCode(homeSide);
const isHome = hc === tCode;
const me = isHome ? homeSide : awaySide;
const opp = isHome ? awaySide : homeSide;
const finalMs = Number(me?.score), finalOs = Number(opp?.score);
const _eventOT = g.overtime === true || g.__bbPaceAuditByClub && g.__bbPaceAuditByClub[tCode] && g.__bbPaceAuditByClub[tCode].overtimeVerified === true && g.__bbPaceAuditByClub[tCode].overtime === true;
const _msC = bbRegCore(me, me?.score, _eventOT), _osC = bbRegCore(opp, opp?.score, _eventOT);
const regulationVerified = _msC.ok === true && _osC.ok === true && Number.isInteger(_msC.v) && Number.isInteger(_osC.v) && finalMs !== finalOs;
const ms = regulationVerified ? _msC.v : NaN, os = regulationVerified ? _osC.v : NaN;
const regulationMs = regulationVerified ? _msC.v : null;
const regulationOs = regulationVerified ? _osC.v : null;
const h1m = bbQuarterH1(me), h1o = bbQuarterH1(opp);
const h2m = regulationVerified && Number.isInteger(h1m) && h1m > 0 && h1m <= regulationMs ? regulationMs - h1m : null;
const h2o = regulationVerified && Number.isInteger(h1o) && h1o > 0 && h1o <= regulationOs ? regulationOs - h1o : null;
const _feedScope = bbH2HVerifyIncrowdEuroFeedScope(g, leagueKey || (typeof document !== "undefined" ? document.getElementById("leagueSelect")?.value : ""));
return {
id: String(g.id || g.identifier || ""),
date: g.date || "",
teamId: tCode,
opponentId: bbEuroGameSideCode(opp),
completed: true,
provider: "euroleague",
competitionId: String(bbH2HEventCompetitionId(g) || ""),
competitionName: String(g.competitionName || (String(g.__bbFeedCompetitionCode || "").toUpperCase() === "U" || String(leagueKey || "").toLowerCase() === "eurocup" ? "EuroCup" : "EuroLeague") + " competition (event identity unverified)"),
seasonId: g.__bbSeasonCode || null,
feedScopeProvider: String(g.__bbSourceProvider || ""),
feedCompetitionCode: String(g.__bbFeedCompetitionCode || "").toUpperCase(),
feedSeasonCode: String(g.__bbSeasonCode || "").toUpperCase(),
feedScopeKey: String(_feedScope.key || ""),
feedScopeVerified: _feedScope.verified === true,
isHome: bbNeutralGame(g) ? null : isHome,
ms: ms,
os: os,
regulationMs: regulationMs,
regulationOs: regulationOs,
regulationVerified: regulationVerified,
overtime: regulationVerified ? finalMs > regulationMs || finalOs > regulationOs : null,
regUnverified: !regulationVerified,
paceAudit: g.__bbPaceAuditByClub && g.__bbPaceAuditByClub[tCode] ? g.__bbPaceAuditByClub[tCode] : null,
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
if (g.regUnverified) _regUnverifiedCount++;
return true;
}).sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));
let unique = [];
const _cutKnown = typeof bbResolvePredictionCutoffMs === "function" ? bbResolvePredictionCutoffMs(asOfOverride, typeof AppState !== "undefined" ? AppState.context?.data : null) : NaN;
const cutoffMs = Number.isFinite(_cutKnown) || asOfOverride ? _cutKnown : Date.now();
if (!Number.isFinite(cutoffMs)) return null;
{
unique = played.filter(g => {
if (excludeGameId && String(g.id) === String(excludeGameId)) return false;
const t = typeof bbParseEventTimeMs === "function" ? bbParseEventTimeMs(g.date) : NaN;
return Number.isFinite(t) && t > 0 && t < cutoffMs;
});
}
const _h1Ok = g => Number.isInteger(g.h1m) && Number.isInteger(g.h1o) && g.h1m > 0 && g.h1o > 0 && g.h1m <= (g.regulationVerified ? g.regulationMs : g.ms) && g.h1o <= (g.regulationVerified ? g.regulationOs : g.os);
const _qOk = g => g.regulationVerified === true && Number.isInteger(g.regulationMs) && Number.isInteger(g.regulationOs) && Array.isArray(g.qm) && g.qm.length === 4 && Array.isArray(g.qo) && g.qo.length === 4 && g.qm.every(v => Number.isInteger(v) && v >= 0) && g.qo.every(v => Number.isInteger(v) && v >= 0) && g.qm.reduce((a, v) => a + v, 0) === g.regulationMs && g.qo.reduce((a, v) => a + v, 0) === g.regulationOs;
const eligiblePool = unique;
const _sameEventComplete = g => _h1Ok(g) && Number.isInteger(g.h2m) && Number.isInteger(g.h2o) && g.h2m >= 0 && g.h2o >= 0 && g.h1m + g.h2m === g.regulationMs && g.h1o + g.h2o === g.regulationOs && _qOk(g) && g.h1m === g.qm[0] + g.qm[1] && g.h1o === g.qo[0] + g.qo[1] && g.h2m === g.qm[2] + g.qm[3] && g.h2o === g.qo[2] + g.qo[3];
const chosen5 = eligiblePool.filter(_sameEventComplete).slice(0, 20);
const h1Chosen5 = chosen5;
const chosen = chosen5.slice(0, 20);
const h1Chosen = chosen5.slice(0, 20);
const qChosen = chosen5;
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
const h1GameRows = h1Chosen.length > 0 ? h1Chosen.map(g => ({
eventId: String(g.id || ""),
date: g.date || null,
competitionId: g.competitionId || null,
competitionName: g.competitionName || "",
seasonId: g.seasonId || null,
teamId: g.teamId || "",
opponentId: g.opponentId || "",
completed: g.completed === true,
provider: g.provider || "",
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
h1: Math.round(g.h1m),
oh1: Math.round(g.h1o),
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
})) : [];
