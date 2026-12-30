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
const _more = bbMoreGameOf(lsHome.map(getVal), lsAway.map(getVal), sHome, sAway, bbTeamAIsAway, getLeagueRegulationPeriods(pick.league), pick.eventId), _got = MoreMarkets.result(market, String(pick.originalPredictionText || pick.pick || ""), _more), _num = MoreMarkets.value(market, _more);
if (_got === undefined) return "pending";
bbClearSideUnresolved(pick);
pick.actualScore = bbMoreScoreText(market, _more, _num);
return pick.engineResultStatus = _got === null ? "push" : _got ? "win" : "loss";
} else if (market === "ft") {
actual = sHome + sAway;
} else if (market === "winner") {
if (sHome === sAway) {
pick.actualScore = "Tie";
pick.engineResultStatus = "push";
return "push";
}
const actualWinnerSide = sHome > sAway ? "home" : "away";
const predTxt = String(pick.predictionText || "").trim();
const pickedHomeAtCreation = predTxt && pick.homeTeam && predTxt === String(pick.homeTeam).trim();
const pickedAwayAtCreation = predTxt && pick.awayTeam && predTxt === String(pick.awayTeam).trim();
const predictedTeamId = pickedHomeAtCreation ? pick.homeId : pickedAwayAtCreation ? pick.awayId : null;
let predictedWinnerSide;
if (predictedTeamId && String(predictedTeamId) === String(home.id)) predictedWinnerSide = "home"; else if (predictedTeamId && String(predictedTeamId) === String(away.id)) predictedWinnerSide = "away"; else {
const predUp = predTxt.toUpperCase();
const homeNameUp = String(home.team?.displayName || pick.homeTeam || "").trim().toUpperCase();
const awayNameUp = String(away.team?.displayName || pick.awayTeam || "").trim().toUpperCase();
if (predUp && homeNameUp && predUp === homeNameUp) predictedWinnerSide = "home"; else if (predUp && awayNameUp && predUp === awayNameUp) predictedWinnerSide = "away"; else if (String(pick.side || "").toLowerCase() === "away" && _teamASide) predictedWinnerSide = bbTeamAIsAway ? "home" : "away"; else if (String(pick.side || "").toLowerCase() === "home" && _teamASide) predictedWinnerSide = bbTeamAIsAway ? "away" : "home"; else {
markSettlementSideUnresolved(pick, market, "WINNER_IDENTITY", {
home: String(home && home.team && home.team.displayName || ""),
away: String(away && away.team && away.team.displayName || "")
});
pick.actualScore = actualWinnerSide === "home" ? "Home" : "Away";
pick.engineResultStatus = "pending";
return "pending";
}
}
const isWin = actualWinnerSide === predictedWinnerSide;
bbClearSideUnresolved(pick);
pick.actualScore = actualWinnerSide === "home" ? "Home" : "Away";
pick.engineResultStatus = isWin ? "win" : "loss";
return isWin ? "win" : "loss";
} else if (market === "h1") {
if (!Number.isFinite(h1Home) || !Number.isFinite(h1Away)) return "pending";
actual = h1Home + h1Away;
} else if (market === "h2") {
if (!completed) return "pending";
const _h2Periods = getLeagueRegulationPeriods(pick.league);
let h2Home = NaN, h2Away = NaN;
if (lsHome.length === lsAway.length && _h2Periods === 4 && lsHome.length >= 4) {
const q3Home = getVal(lsHome[2]), q4Home = getVal(lsHome[3]);
const q3Away = getVal(lsAway[2]), q4Away = getVal(lsAway[3]);
if ([ q3Home, q4Home, q3Away, q4Away ].every(Number.isFinite)) {
h2Home = q3Home + q4Home;
h2Away = q3Away + q4Away;
}
} else if (lsHome.length === lsAway.length && _h2Periods === 2 && lsHome.length >= 2) {
h2Home = getVal(lsHome[1]);
h2Away = getVal(lsAway[1]);
}
if (!Number.isFinite(h2Home) || !Number.isFinite(h2Away) || h2Home < 0 || h2Away < 0) return "pending";
actual = h2Home + h2Away;
} else if (market === "handicap") {
if (!_teamASide) {
bbReportSideUnresolved(pick, market);
return "pending";
}
if (!completed || !Number.isFinite(sHome) || !Number.isFinite(sAway) || !Number.isFinite(marketLine)) return "pending";
const teamAMargin = isTeamAHome ? sHome - sAway : sAway - sHome;
const coverMargin = teamAMargin + marketLine;
const _hcRaw = String(pick.originalPredictionText || "").toUpperCase().trim();
const pred = String(pick.predictionText || pick.pick || "").toUpperCase().trim();
const _isA = t => /^(TEAM\s*A|HOME)\b/.test(t), _isB = t => /^(TEAM\s*B|AWAY)\b/.test(t);
let choseTeamA = _isA(_hcRaw) || !_isB(_hcRaw) && _isA(pred);
let choseTeamB = _isB(_hcRaw) || !_isA(_hcRaw) && _isB(pred);
if (!choseTeamA && !choseTeamB && typeof bbScNameMatch === "function") {
const _nm = String(pick.predictionText || pick.pick || "").replace(/\s*[+\-\u2212]\s*\d+(?:\.\d+)?\s*$/, "").trim();
if (_nm) {
const _mh = bbScNameMatch(_nm, home), _ma = bbScNameMatch(_nm, away);
if (_mh !== _ma) {
const _feedSide = _mh ? "home" : "away";
choseTeamA = _feedSide === _teamASide;
choseTeamB = !choseTeamA;
}
}
}
if (!choseTeamA && !choseTeamB) {
const _sd = String(pick.side || "").toLowerCase();
if (_sd === "home") choseTeamA = true; else if (_sd === "away") choseTeamB = true;
}
if (choseTeamA === choseTeamB) {
markSettlementSideUnresolved(pick, market, "HANDICAP_SIDE", {
home: String(home && home.team && home.team.displayName || ""),
away: String(away && away.team && away.team.displayName || "")
});
return "pending";
}
if (Math.abs(coverMargin) < 1e-9) {
bbClearSideUnresolved(pick);
pick.actualScore = "Push (" + sHome + "-" + sAway + ")";
pick.engineResultStatus = "push";
return "push";
}
const teamACovers = coverMargin > 0;
const isWin = teamACovers === choseTeamA;
bbClearSideUnresolved(pick);
pick.actualScore = (teamACovers ? "Team A covers" : "Team B covers") + " (" + sHome + "-" + sAway + "; Team A margin " + teamAMargin + ", line " + marketLine + ")";
pick.engineResultStatus = isWin ? "win" : "loss";
return isWin ? "win" : "loss";
} else if (market === "team_a") {
if (!_teamASide) {
bbReportSideUnresolved(pick, market);
return "pending";
}
actual = isTeamAHome ? sHome : sAway;
if (!Number.isFinite(actual)) return "pending";
} else if (market === "team_b") {
if (!_teamASide) {
bbReportSideUnresolved(pick, market);
return "pending";
}
actual = isTeamAHome ? sAway : sHome;
if (!Number.isFinite(actual)) return "pending";
} else if (market === "h1_team_a") {
if (!_teamASide) {
bbReportSideUnresolved(pick, market);
return "pending";
}
if (!Number.isFinite(h1Home) || !Number.isFinite(h1Away)) return "pending";
actual = isTeamAHome ? h1Home : h1Away;
} else if (market === "h1_team_b") {
if (!_teamASide) {
bbReportSideUnresolved(pick, market);
return "pending";
}
if (!Number.isFinite(h1Home) || !Number.isFinite(h1Away)) return "pending";
actual = isTeamAHome ? h1Away : h1Home;
} else if (market === "q1_team_a" || market === "q1_team_b") {
if (!_teamASide) {
bbReportSideUnresolved(pick, market);
return "pending";
}
if (getLeagueRegulationPeriods(pick.league) !== 4 || !Array.isArray(lsHome) || !Array.isArray(lsAway) || lsHome.length < 1 || lsAway.length < 1) return "pending";
const _q1Home = getVal(lsHome[0]), _q1Away = getVal(lsAway[0]);
if (![ _q1Home, _q1Away ].every(Number.isFinite) || _q1Home < 0 || _q1Away < 0) return "pending";
if (market === "q1_team_a") actual = isTeamAHome ? _q1Home : _q1Away; else actual = isTeamAHome ? _q1Away : _q1Home;
} else if (market === "hq" || market === "lq" || /^q[1-4]$/.test(market)) {
if (allowPartialSettlement && !completed && /^q[1-3]$/.test(market)) {
const _qi = Number(market.charAt(1)) - 1, _qh = getVal(lsHome[_qi]), _qa = getVal(lsAway[_qi]);
if (!Number.isFinite(_qh) || !Number.isFinite(_qa) || _qh < 0 || _qa < 0 || _qh + _qa <= 0) return "pending";
actual = _qh + _qa;
} else {
const _qt = bbQxQuartersFromLinescores(lsHome, lsAway, getVal);
if (!_qt) return "pending";
actual = /^q[1-4]$/.test(market) ? _qt[Number(market.charAt(1)) - 1] : market === "hq" ? Math.max.apply(null, _qt) : Math.min.apply(null, _qt);
}
} else if (market === "w_ou") {
if (!_teamASide) {
bbReportSideUnresolved(pick, market);
return "pending";
}
if (!completed || !Number.isFinite(sHome) || !Number.isFinite(sAway) || !Number.isFinite(marketLine) || sHome === sAway) return "pending";
const _wt = String(pick.originalPredictionText || pick.predictionText || pick.pick || "").toUpperCase().trim();
const _wIsA = t => /^(TEAM\s*A|HOME)\b/.test(t), _wIsB = t => /^(TEAM\s*B|AWAY)\b/.test(t);
let _wA = _wIsA(_wt), _wB = _wIsB(_wt);
if (!_wA && !_wB && typeof bbScNameMatch === "function") {
const _nm = String(pick.predictionText || pick.pick || "").split("&")[0].trim();
if (_nm) {
const _mh = bbScNameMatch(_nm, home), _ma = bbScNameMatch(_nm, away);
if (_mh !== _ma) {
_wA = (_mh ? "home" : "away") === _teamASide;
_wB = !_wA;
}
}
}
if (!_wA && !_wB) {
const _sd = String(pick.side || "").toLowerCase();
if (_sd === "home") _wA = true; else if (_sd === "away") _wB = true;
}
const _wOver = /\bOVER\b/.test(_wt), _wUnder = /\bUNDER\b/.test(_wt);
if (_wA === _wB) {
markSettlementSideUnresolved(pick, market, "WOU_WINNER_SIDE", {
home: String(home && home.team && home.team.displayName || ""),
away: String(away && away.team && away.team.displayName || "")
});
return "pending";
}
if (_wOver === _wUnder) {
markSettlementSideUnresolved(pick, market, "WOU_DIRECTION", {
home: String(home && home.team && home.team.displayName || ""),
away: String(away && away.team && away.team.displayName || "")
});
return "pending";
}
const _wTotal = sHome + sAway;
const _wTeamAMargin = isTeamAHome ? sHome - sAway : sAway - sHome;
const _wWinnerWin = _wTeamAMargin !== 0 && _wTeamAMargin > 0 === _wA;
const _wWentOver = _wTotal > marketLine;
if (Math.abs(_wTotal - marketLine) < 1e-9) {
if (_wWinnerWin) {
bbClearSideUnresolved(pick);
pick.actualScore = "Push (" + sHome + "-" + sAway + ")";
pick.engineResultStatus = "push";
return "push";
}
bbClearSideUnresolved(pick);
pick.actualScore = sHome + "-" + sAway + " (total " + _wTotal + ", line " + marketLine + ", winner leg lost on total push)";
pick.engineResultStatus = "loss";
return "loss";
}
const _wWin = _wWinnerWin && _wWentOver === _wOver;
bbClearSideUnresolved(pick);
pick.actualScore = sHome + "-" + sAway + " (total " + _wTotal + ", line " + marketLine + ")";
pick.engineResultStatus = _wWin ? "win" : "loss";
return _wWin ? "win" : "loss";
} else {
return "pending";
}
pick.actualScore = actual;
bbClearSideUnresolved(pick);
if (String(pick.side).toLowerCase() === "no_play") {
pick.engineResultStatus = "no_play_settled";
return "no_play_settled";
}
let pickSide = String(pick.side != null ? pick.side : "").toLowerCase();
if (pickSide.indexOf("over") < 0 && pickSide.indexOf("under") < 0) {
const fromText = typeof getPickSideFromText === "function" ? getPickSideFromText(pick.predictionText || pick.pick || "") : "";
if (fromText) pickSide = String(fromText).toLowerCase();
}
if (!Number.isFinite(actual) || !Number.isFinite(marketLine)) {
pick.engineResultStatus = "pending";
return "pending";
}
const said = /^(?:lean\s+)?(over|under)(?:\s*[+-]?\d+(?:\.\d+)?)?$/.exec(pickSide.trim());
const isOver = !!said && said[1] === "over";
const isUnder = !!said && said[1] === "under";
if (!isOver && !isUnder) {
pick.engineResultStatus = "invalid_side";
return "invalid_side";
}
let engineGrade = "push";
if (actual > marketLine) engineGrade = isOver ? "win" : "loss"; else if (actual < marketLine) engineGrade = isUnder ? "win" : "loss";
pick.engineResultStatus = engineGrade;
return engineGrade;
}
