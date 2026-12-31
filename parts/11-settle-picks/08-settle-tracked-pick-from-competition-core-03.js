/* PART of index.html. */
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
