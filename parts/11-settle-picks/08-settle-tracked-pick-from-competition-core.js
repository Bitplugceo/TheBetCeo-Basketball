/* PART of index.html. */
function _settleTrackedPickFromCompetitionCore(pick, competition, allowPartialSettlement = false) {
if (!pick || !competition) return "pending";
if (bbEspnNotPlayed(competition?.status)) return "pending";
const completed = bbIsCompetitionFinalStatus(competition);
const state = String(competition?.status?.type?.state || "");
const status = String(competition?.status?.type?.name || "");
const competitors = Array.isArray(competition.competitors) ? competition.competitors : [];
const [ home, away ] = bbTwoSides(competitors);
if (!home || !away) return "pending";
if (allowPartialSettlement && !completed) {
if ([ "h2", "handicap", "w_ou" ].includes(String(pick.marketKey || "").toLowerCase()) || MoreMarkets.has(pick.marketKey)) return "pending";
const _curPeriod = Number(competition?.status?.period || 0);
const _liveMeta = typeof isEspnCompetitionLive === "function" ? isEspnCompetitionLive(competition && competition.status) : {
half: String(status).toUpperCase().includes("HALFTIME")
};
const _feedRegP = getLeagueRegulationPeriods(pick.league);
if (!isPickPeriodComplete(pick.marketKey, _curPeriod, !!_liveMeta.half, false, _feedRegP, competition?.status?.displayClock, [ status, competition?.status?.type?.description, competition?.status?.type?.shortDetail ].filter(Boolean).join(" "))) return "pending";
} else if (!allowPartialSettlement) {
if (!completed && state !== "post" && status !== "STATUS_FINAL") return "pending";
}
const getVal = v => bbWholeScore(v);
const sHome = getVal(home.score);
const sAway = getVal(away.score);
if (completed && (!Number.isFinite(sHome) || !Number.isFinite(sAway))) return "pending";
let lsHome = home.linescores || [];
let lsAway = away.linescores || [];
let h1Home = NaN, h1Away = NaN;
if (lsHome.length === lsAway.length && lsHome.length >= 1) {
const _regP = getLeagueRegulationPeriods(pick.league);
if (_regP === 2) {
h1Home = getVal(lsHome[0]);
h1Away = getVal(lsAway[0]);
} else if (_regP === 4 && (lsHome.length >= 4 || allowPartialSettlement && lsHome.length >= 2)) {
const _q1Home = getVal(lsHome[0]), _q2Home = getVal(lsHome[1]);
const _q1Away = getVal(lsAway[0]), _q2Away = getVal(lsAway[1]);
if ([ _q1Home, _q2Home, _q1Away, _q2Away ].every(Number.isFinite)) {
h1Home = _q1Home + _q2Home;
h1Away = _q1Away + _q2Away;
}
} else if (_regP === 4 && allowPartialSettlement && Number(competition?.status?.period || 0) === 2 && lsHome.length === 1) {
if (Number.isFinite(sHome) && Number.isFinite(sAway)) {
h1Home = sHome;
h1Away = sAway;
}
} else if (_regP !== 2 && _regP !== 4 && lsHome.length >= 2) {
h1Home = NaN;
h1Away = NaN;
}
if (!Number.isFinite(h1Home) || !Number.isFinite(h1Away)) {
h1Home = NaN;
h1Away = NaN;
}
}
const market = String(pick.marketKey || "").trim().toLowerCase();
const marketLine = bbStrictFinite(pick.line) ? Number(pick.line) : NaN;
if (isNaN(marketLine) && market !== "winner" && !MoreMarkets.has(market)) return "pending";
let actual = 0;
let _teamASide = "";
const _teamAId = String(pick.homeId || pick.teamAId || "");
const _feedHomeId = String(home && home.id != null ? home.id : "");
const _feedAwayId = String(away && away.id != null ? away.id : "");
if (_teamAId && _feedHomeId && _teamAId === _feedHomeId) _teamASide = "home"; else if (_teamAId && _feedAwayId && _teamAId === _feedAwayId) _teamASide = "away"; else if (typeof bbScNameMatch === "function") {
const _aNames = [ pick.homeTeam, pick.teamAName, pick.teamA ].filter(Boolean);
const _bNames = [ pick.awayTeam, pick.teamBName, pick.teamB ].filter(Boolean);
const _match = (names, comp) => names.some(name => bbScNameMatch(name, comp));
const _aHome = _match(_aNames, home), _aAway = _match(_aNames, away);
const _bHome = _match(_bNames, home), _bAway = _match(_bNames, away);
if (_aHome !== _aAway && _bHome !== _bAway) {
if (_aHome && _bAway) _teamASide = "home"; else if (_aAway && _bHome) _teamASide = "away";
} else if (_aHome !== _aAway && !_bHome && !_bAway) {
_teamASide = _aHome ? "home" : "away";
} else if (!_aHome && !_aAway && _bHome !== _bAway) {
_teamASide = _bHome ? "away" : "home";
}
}
const isTeamAHome = _teamASide === "home";
const bbTeamAIsAway = _teamASide === "away";
try {
if (completed && Number.isFinite(sHome) && Number.isFinite(sAway)) {
if (isTeamAHome || bbTeamAIsAway) {
const _f = v => Number.isFinite(v) ? v : null;
pick.gameScore = isTeamAHome ? {
a: sHome,
b: sAway,
h1a: _f(h1Home),
h1b: _f(h1Away)
} : {
a: sAway,
b: sHome,
h1a: _f(h1Away),
h1b: _f(h1Home)
};
}
}
} catch (_gs) {}
if (MoreMarkets.has(market)) {
/* the whole game in one piece: shared/more-markets.js says whether the pick came */
if (!completed) return "pending";
if (MoreMarkets.def(market).kind !== "ou" && !_teamASide) { bbReportSideUnresolved(pick, market); return "pending"; }
