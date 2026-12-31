/* PART of index.html. */
function bbGameSides(h1, a1, t1, h2, a2, t2) {
if (!h1 || !a1 || !h2 || !a2) return "";
var d = bbStrictTeamNameMatch(h1, h2) && bbStrictTeamNameMatch(a1, a2), r = bbStrictTeamNameMatch(h1, a2) && bbStrictTeamNameMatch(a1, h2);
if (d !== r) return d ? "direct" : "reverse";
return window.BBTeams ? window.BBTeams.sides(h1, a1, Number(t1) || 0, h2, a2, Number(t2) || 0) : "";
}
/* LOCKED INPUT bbSportyLeagueBoost: owner order, do not change. */
function bbSportyLeagueBoost(e, league) {
try {
var tn = String(e.__tn || "").toLowerCase();
if (!tn || !league) return 0;
var lab = "";
var o = document.querySelector('#leagueSelect option[value="' + String(league).replace(/"/g, "") + '"]');
if (o) lab = String(o.textContent || "").toLowerCase();
var lb = (lab.split(" - ").slice(1).join(" - ") || lab).replace(/[^a-z0-9 ]+/g, " ").trim();
if (!lb) return 0;
var lbc = lb.replace(/\s+/g, ""), tnc = tn.replace(/[^a-z0-9]+/g, "");
if (lbc && tnc && (lbc === tnc || lbc.indexOf(tnc) >= 0 || tnc.indexOf(lbc) >= 0)) return .08;
return 0;
} catch (_e) {
return 0;
}
}
/* END LOCKED INPUT */
/* LOCKED INPUT bbSportyMatchEvent: owner order, do not change. */
function bbSportyMatchEvent(events, home, away, startMs, opts) {
opts = opts || {};
var mem = {};
try {
mem = JSON.parse(localStorage.getItem("BB_SPORTY_MATCHES") || "{}");
} catch (_e) {}
if (!mem || typeof mem !== "object" || Array.isArray(mem)) mem = {};
var memKey = bbNormTeam(home).join(" ") + "|" + bbNormTeam(away).join(" ");
var league = String(opts.league || (typeof bbCurLeague === "function" ? bbCurLeague() : document.getElementById("leagueSelect")?.value) || "").toLowerCase().trim();
var leagueSelect = document.getElementById("leagueSelect");
var leagueOption = leagueSelect ? opts.league ? Array.prototype.find.call(leagueSelect.options, function(o) { return String(o.value).toLowerCase() === league; }) : leagueSelect.options[leagueSelect.selectedIndex] : null;
var leagueLabel = leagueOption ? String(leagueOption.textContent || "") : "";
var selectedCompetitionText = (league + " " + leagueLabel).toLowerCase();
var isNCAACompetition = /\bncaa\b|usa_ncaa|college_basketball/.test(selectedCompetitionText);
var selectedWomensNCAA = /\b(women|women's|womens|ladies|female|girls|ncaaw|wbb)\b/.test(selectedCompetitionText);
var _selAllowsWomen = typeof bbWomensLeagueAllowed === "function" ? bbWomensLeagueAllowed(league) : /(^|[^a-z])(wnba|wnba_pre|ncaaw)([^a-z]|$)/.test(league);
function wrongLeagueGender(e) {
var competitionText = [ e && e.__tn, e && e.__tcat, e && e.tournamentName, e && e.competitionName, e && e.leagueName, e && e.categoryName, e && e.sportName ].filter(Boolean).join(" ").toLowerCase();
var womenLabelled = /\b(women|women's|womens|ladies|female|girls|ncaaw|wbb)\b/.test(competitionText) || typeof bbIsWomensCompetitionLabel === "function" && bbIsWomensCompetitionLabel(competitionText);
var menLabelled = /\b(men|men's|mens|male|ncaam|mbb)\b/.test(competitionText);
if (!_selAllowsWomen && womenLabelled) return true;
var _wn = function(n) {
return bbNormTeam(n).some(function(w) {
return /^(w|women|womens|ladies|fem|femenino|feminin|feminine)$/.test(w);
});
};
if (isNCAACompetition && !selectedWomensNCAA && (_wn(e && e.homeTeamName) || _wn(e && e.awayTeamName)) && !(_wn(home) || _wn(away))) return true;
if (isNCAACompetition && selectedWomensNCAA && menLabelled && !womenLabelled) return true;
return false;
}
if (opts.srMatchId) {
var want = String(opts.srMatchId).replace(/^sr:match:/, "");
var byId = (events || []).filter(function(e) {
return String(e.eventId || "").replace(/^sr:match:/, "") === want;
})[0];
var idTs = Number(byId && byId.estimateStartTime) || 0;
var _idStrictOk = !!byId && (bbStrictTeamNameMatch(home, byId.homeTeamName) && bbStrictTeamNameMatch(away, byId.awayTeamName) || bbStrictTeamNameMatch(home, byId.awayTeamName) && bbStrictTeamNameMatch(away, byId.homeTeamName));
if (byId && _idStrictOk && !wrongLeagueGender(byId) && (!startMs || idTs > 0 && Math.abs(idTs - startMs) <= 2 * 36e5)) return {
event: byId,
score: 2,
memKey: memKey,
top: [ {
event: byId,
score: 2
} ],
how: "id",
exactFixtureId: true
};
}
function scoreAll() {
var out = [];
(events || []).forEach(function(e) {
var t = Number(e && e.estimateStartTime) || 0;
if (wrongLeagueGender(e)) return;
var dt = NaN;
if (startMs) {
if (!(t > 0) || !Number.isFinite(t)) return;
dt = Math.abs(t - startMs);
if (dt > 2 * 36e5) return;
}
var _strictDirect = bbStrictTeamNameMatch(home, e.homeTeamName) && bbStrictTeamNameMatch(away, e.awayTeamName);
var _strictReverse = bbStrictTeamNameMatch(home, e.awayTeamName) && bbStrictTeamNameMatch(away, e.homeTeamName);
if (!_strictDirect && !_strictReverse) return;
if (!_strictDirect && !(startMs && t)) return;
var sh = bbSportyNameScore2(home, e.homeTeamName), sa = bbSportyNameScore2(away, e.awayTeamName);
var xh = bbSportyNameScore2(home, e.awayTeamName), xa = bbSportyNameScore2(away, e.homeTeamName);
var sc = Math.min(sh, sa) * .8 + (sh + sa) / 2 * .2;
var sx = (Math.min(xh, xa) * .8 + (xh + xa) / 2 * .2) * .95;
var swapped = !_strictDirect && _strictReverse;
if (swapped) sc = sx;
if (Math.min(swapped ? xh : sh, swapped ? xa : sa) < .3) sc = Math.min(sc, .3);
sc += bbSportyLeagueBoost(e, league);
if (startMs && Number.isFinite(dt)) sc += Math.max(0, .2 - dt / (2 * 36e5) * .2);
if (mem[memKey] && mem[memKey].home === e.homeTeamId && mem[memKey].away === e.awayTeamId) sc += startMs ? .02 : .08;
if (sc > 0) out.push({
