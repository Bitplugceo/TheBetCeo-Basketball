/* PART of index.html. */
const pairs = function(aKey, bKey, bKeyOpp) {
const A = [], B = [];
picked.forEach(function(g) {
const _xr = mine(g, aKey, bKey), _yr = mine(g, bKey, aKey);
if (bbStrictFinite(_xr) && bbStrictFinite(_yr) && Number(_xr) >= 0 && Number(_yr) >= 0) {
A.push(Number(_xr));
B.push(Number(_yr));
}
});
return {
A: A,
B: B
};
};
const ft = {
A: [],
B: []
};
picked.forEach(function(g) {
ft.A.push(isTeamA(g.teamAId) ? g.scoreA : g.scoreB);
ft.B.push(isTeamA(g.teamAId) ? g.scoreB : g.scoreA);
});
setBox("aFTH2H", ft.A);
setBox("bFTH2H", ft.B);
const tag = document.getElementById("h2hAutoTag");
if (tag) tag.style.display = "inline";
const h1 = pairs("h1A", "h1B");
let h1Note;
if (h1.A.length >= 2 && h1.B.length >= 2) {
setBox("a1HH2H", h1.A);
setBox("b1HH2H", h1.B);
h1Note = "";
} else {
h1Note = "1H H2H " + h1.A.length + "/" + picked.length + " left out ❌";
}
const h2 = {
A: [],
B: []
};
let h2Note = "";
picked.forEach(function(g) {
const aq = isTeamA(g.teamAId) ? g.qA : g.qB, bq = isTeamA(g.teamAId) ? g.qB : g.qA;
let x = NaN, y = NaN;
const real = v => bbStrictFinite(v) ? Number(v) : NaN;
if (Array.isArray(aq) && Array.isArray(bq) && aq.length === 4 && bq.length === 4) {
x = real(aq[2]) + real(aq[3]);
y = real(bq[2]) + real(bq[3]);
} else {
x = real(mine(g, "h2A", "h2B"));
y = real(mine(g, "h2B", "h2A"));
}
if (Number.isFinite(x) && Number.isFinite(y) && x >= 0 && y >= 0) {
h2.A.push(x);
h2.B.push(y);
}
});
if (h2.A.length >= 2 && h2.B.length >= 2) {
setBox("a2HH2H", h2.A);
setBox("b2HH2H", h2.B);
} else h2Note = "2H H2H " + h2.A.length + "/" + picked.length + " left out ❌";
try {
window.__bbAutoH2H1H = {
A: h1.A.slice(),
B: h1.B.slice(),
n: h1.A.length,
of: picked.length
};
} catch (_eW) {}
const qn = bbLast5FillQuarterBoxes(picked.map(function(g) {
const A = isTeamA(g.teamAId);
return {
aQ: A ? g.qA : g.qB,
bQ: A ? g.qB : g.qA
};
}));
let _twoHalfLg = false;
try {
_twoHalfLg = getLeagueRegulationPeriods(String((document.getElementById("leagueSelect") || {}).value || "")) === 2;
} catch (_tl) {}
const qNote = qn >= 2 || _twoHalfLg ? "" : "Quarter H2H " + qn + "/" + picked.length + " ❌";
try {
const _pool = d && Array.isArray(d.sameCompetitionGames) && d.sameCompetitionGames.length ? d.sameCompetitionGames : picked;
window.__h2hGateRows = bbLast5GateRowsFromGames(_pool, isTeamA, d);
} catch (_eG) {
window.__h2hGateRows = [];
}
return {
ok: true,
stale: false,
picked: picked,
sameGames: d && Array.isArray(d.sameCompetitionGames) ? d.sameCompetitionGames.slice(0, 20) : picked.slice(),
message: bbJoinH2HNotes(message, [ h1Note, h2Note, qNote ]),
h1: h1,
h2: h2
};
}
function takeSelectedH2H(games, league) {
return selectAutoH2HWindow(games, league, typeof AppState !== "undefined" ? AppState.context?.data : null).games;
}
