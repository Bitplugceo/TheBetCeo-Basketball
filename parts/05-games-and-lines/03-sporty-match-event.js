/* PART of index.html. */
var BB_SPORTY_SPONSOR = {
jungkwanjang: 0,
kgc: 1,
sono: 1,
skygunners: 0,
hyundai: 0,
mobis: 0,
playtika: 1,
mozzart: 1,
aktor: 1,
fuzul: 1,
bet: 1,
meridianbet: 1,
soccerbet: 1,
efes: 0,
anadolu: 1,
unicaja: 0,
ratiopharm: 1,
telekom: 1,
mhp: 1,
emporio: 1,
armani: 1,
ea7: 1,
olimpia: 0,
virtus: 0,
segafredo: 1,
umana: 1,
reyer: 0,
openjobmetis: 1,
bertram: 1,
derthona: 0,
germani: 1,
unahotels: 1,
dolomiti: 1,
energia: 1,
nutribullet: 1,
banco: 1,
sardegna: 1,
givova: 1,
estra: 1,
vanoli: 1,
baxi: 1,
surne: 1,
morabanc: 1,
coviran: 1,
hiopos: 1,
dreamland: 1,
gran: 0,
canaria: 0,
bilbao: 0,
joventut: 0,
zunder: 1,
recoletas: 1,
leyma: 1,
monbus: 1,
rio: 1,
breogan: 0
};
/* LOCKED INPUT bbSportyDice: owner order, do not change. */
function bbSportyDice(a, b) {
if (!a || !b) return 0;
if (a === b) return 1;
if (a.length < 2 || b.length < 2) return 0;
var m = {}, i, n = 0;
for (i = 0; i < a.length - 1; i++) {
var g = a.substr(i, 2);
m[g] = (m[g] || 0) + 1;
}
for (i = 0; i < b.length - 1; i++) {
var h = b.substr(i, 2);
if (m[h] > 0) {
m[h]--;
n++;
}
}
return 2 * n / (a.length + b.length - 2);
}
/* END LOCKED INPUT */
/* LOCKED INPUT bbSportyCover: owner order, do not change. */
function bbSportyCover(A, compactB, Btoks) {
var tot = 0, hit = 0, ok = {}, p = 0;
(Btoks || []).forEach(function(w) {
ok[p] = 1;
p += w.length;
});
A.forEach(function(w) {
if (w.length < 3 || BB_SPORTY_SPONSOR[w] === 1) return;
tot += w.length;
var i = compactB.indexOf(w);
while (i >= 0 && !ok[i]) i = compactB.indexOf(w, i + 1);
if (i >= 0) {
hit += w.length;
ok[i + w.length] = 1;
}
});
return tot ? hit / tot : 0;
}
/* END LOCKED INPUT */
/* LOCKED INPUT bbSportyNameScore2: owner order, do not change. */
function bbSportyNameScore2(a, b) {
var A = bbNormTeam(a), B = bbNormTeam(b);
if (!A.length || !B.length) return 0;
var cA = A.join(""), cB = B.join("");
var tok = bbNameScore(a, b);
var cov = Math.max(bbSportyCover(A, cB, B), bbSportyCover(B, cA, A));
var dice = bbSportyDice(cA, cB);
var city = A[0] && B[0] && A[0].length >= 4 && (A[0] === B[0] || cB.indexOf(A[0]) === 0 || cA.indexOf(B[0]) === 0) ? .15 : 0;
return Math.min(1, Math.max(tok, cov * .95, dice) + (Math.max(tok, cov, dice) < 1 ? city : 0));
}
/* END LOCKED INPUT */
function bbStrictTeamNameMatch(a, b) {
var A = bbNormTeam(a), B = bbNormTeam(b);
if (!A.length || !B.length) return false;
var women = function(w, i, all) { return /^(women|womens|woman|fem|femenino|feminin|feminine|ladies)$/.test(w) || w === "w" && i > 0 && i === all.length - 1 ? "women" : w; };
A = A.map(women);
B = B.map(women);
var qual = /^(women|womens|woman|w|fem|femenino|feminin|feminine|ladies|u[1-3][0-9]|ii|iii|b|castilla|filial|reserve|reserves|youth|junior|juniors|academy)$/;
var qA = A.filter(function(w) {
return qual.test(w);
}).sort().join(","), qB = B.filter(function(w) {
return qual.test(w);
}).sort().join(",");
if (qA !== qB) return false;
if (A.join("") === B.join("")) return true;
/* Design: "BKN Nets" is "Brooklyn Nets": the engine's one name rule (shared/bb-teams.js) decides first. */
if (window.BBTeams && window.BBTeams.sure(a, b)) return true;
/* Design: words like State, Tech, North or Middle make another club: both names must hold the same ones, and the rest of the names must fit too. "N Iowa" is "Northern Iowa". */
var part = function(w) {
return /^(state|tech|middle|central)$/.test(w) ? w : /^(n|s|e|w|north|northern|south|southern|east|eastern|west|western)$/.test(w) ? w.charAt(0) : "";
};
if (A.map(part).filter(Boolean).sort().join() !== B.map(part).filter(Boolean).sort().join()) return false;
var coreOf = function(names) {
return names.filter(function(w) {
return !part(w);
}).join(" ");
}, coreA = coreOf(A), coreB = coreOf(B);
if (coreA && coreB && bbSportyNameScore2(coreA, coreB) < .85) return false;
if (bbSportyNameScore2(a, b) < .85 && bbSportyNameScore2(A.join(" "), B.join(" ")) < .85) return false;
var keep = function(w) {
return BB_SPORTY_SPONSOR[w] !== 1;
};
var restA = A.slice(1).filter(keep), restB = B.slice(1).filter(keep);
/* Design: "Michigan" and "Michigan State" are different clubs: a name with extra words never matches. */
if (A[0] === B[0] && restA.length === 0 !== (restB.length === 0)) return false;
if (A[0] === B[0] && restA.length && restB.length) {
var sub = function(x, y) {
return x.every(function(w) {
return y.indexOf(w) >= 0;
});
};
if (!sub(restA, restB) && !sub(restB, restA)) return false;
}
return true;
}
/* Design: one answer for the whole app: are these two entries of one league the same game, and are home and away the same way round? "direct", "reverse" or "". */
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
event: e,
score: sc,
swapped: swapped,
kickoffDeltaMs: Number.isFinite(dt) ? dt : null
});
});
return out.sort(function(x, y) {
return y.score - x.score;
});
}
var need = startMs ? .5 : .55;
var scored = scoreAll(), ok = scored.filter(function(x) {
return x.score >= need;
}), how = startMs ? "±2h + competition" : "today/tomorrow";
if (!ok.length) return null;
var r = {
event: ok[0].event,
score: ok[0].score,
memKey: memKey,
top: ok.slice(0, 3).map(function(x) {
return {
event: x.event,
score: x.score
};
}),
how: how,
swapped: ok[0].swapped
};
if (ok.length > 1 && ok[0].score < 1.5 && ok[0].score - ok[1].score < .1) r.ambiguous = true;
return r;
}
/* END LOCKED INPUT */
