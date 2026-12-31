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
