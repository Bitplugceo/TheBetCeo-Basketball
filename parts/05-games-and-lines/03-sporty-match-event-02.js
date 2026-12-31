/* PART of index.html. */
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
