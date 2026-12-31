/* PART of index.html. */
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
