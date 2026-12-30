/* PART of index.html. */
function bbStoreIndex() {
var s = bbStoreLoad(), quarantined = s.quarantinedGames || {};
var games = {};
Object.keys(s.games || {}).forEach(function(id) {
if (quarantined[id]) return;
var raw = s.games[id];
var reg = typeof bbQxRegOnlyRecord === "function" ? bbQxRegOnlyRecord(raw, raw && (raw.utn || raw.ut)) : null;
if (reg) games[id] = reg;
});
var idx = {
bySeason: {},
games: games,
teams: s.teams || {},
quarantinedGames: quarantined
};
Object.keys(idx.games).forEach(function(id) {
var r = idx.games[id];
if (!r || r.fr) return;
var k = bbSeasonKeyOf(r);
(idx.bySeason[k] = idx.bySeason[k] || []).push(r);
});
Object.keys(idx.bySeason).forEach(function(k) {
idx.bySeason[k].sort(function(a, b) {
return Number(b.t) - Number(a.t);
});
});
return idx;
}
var BB_TEAM_CONTEXT_CONFIG = {
oppAdj: {
factor: .7,
cap: 6,
minOppGames: 3,
minLeagueTeamGames: 20
}
};
var BB_SPORTY_ALIASES = {
se: "south east",
utd: "united",
st: "saint",
intl: "international",
munich: "munchen",
muenchen: "munchen",
cologne: "koln",
koeln: "koln",
belgrade: "beograd",
nuremberg: "nurnberg",
turin: "torino",
milan: "milano",
athens: "athina",
moscow: "moskva"
};
var BB_SPORTY_PHRASES = [ [ "niners chemnitz", "chemnitz" ], [ "bv chemnitz 99", "chemnitz" ], [ "chemnitz 99", "chemnitz" ], [ "south east melbourne phoenix", "semelbourne phoenix" ], [ "s e melbourne phoenix", "semelbourne phoenix" ], [ "melbourne phoenix", "semelbourne phoenix" ], [ "new zealand breakers", "nz breakers" ], [ "ratiopharm ulm", "ulm" ], [ "bahcesehir college istanbul", "bahcesehir koleji" ], [ "bahcesehir college", "bahcesehir koleji" ], [ "bahcesehir kolej", "bahcesehir koleji" ], [ "bahcesehir koleji istanbul", "bahcesehir koleji" ], [ "mhp riesen ludwigsburg", "ludwigsburg" ], [ "telekom baskets bonn", "bonn" ], [ "real madrid baloncesto", "real madrid" ], [ "olympiacos piraeus", "olympiacos" ], [ "olympiakos piraeus", "olympiacos" ], [ "panathinaikos athina", "panathinaikos" ], [ "panathinaikos bc", "panathinaikos" ], [ "crvena zvezda", "zvezda" ], [ "red star", "zvezda" ], [ "partizan mozzart bet", "partizan" ], [ "maccabi playtika tel aviv", "maccabi tel aviv" ], [ "michigan wolverines", "michigan" ], [ "kansas jayhawks", "kansas" ], [ "valencia basket", "valencia" ], [ "bayern munchen", "bayern" ],  [ "fenerbahce beko", "fenerbahce" ], [ "la lakers", "los angeles lakers" ] ];
function bbNormTeam(s) {
s = String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ß/g, "ss").replace(/[^a-z0-9 ]+/g, " ");
var stop = {
bc: 1,
fc: 1,
kk: 1,
bk: 1,
cb: 1,
sk: 1,
ac: 1,
bv: 1,
sc: 1,
sv: 1,
tsv: 1,
cd: 1,
bbc: 1,
pbc: 1,
ud: 1,
basket: 1,
baskets: 1,
basketball: 1,
club: 1,
the: 1,
de: 1,
team: 1
};
s = " " + s.split(/\s+/).filter(Boolean).map(function(w) {
return BB_SPORTY_ALIASES[w] || w;
}).join(" ") + " ";
BB_SPORTY_PHRASES.forEach(function(ph) {
s = s.split(" " + ph[0] + " ").join(" " + ph[1] + " ");
});
return s.split(" ").filter(function(w) {
return w && !stop[w];
});
}
function bbNameScore(a, b) {
var A = Array.from(new Set(bbNormTeam(a))), B = Array.from(new Set(bbNormTeam(b)));
if (!A.length || !B.length) return 0;
var hit = 0;
A.forEach(function(w) {
if (B.some(function(x) {
return x === w || w.length >= 4 && x.length >= 4 && (x.indexOf(w) === 0 || w.indexOf(x) === 0) || w.length >= 6 && x.length >= 6 && w.replace(/c/g, "k") === x.replace(/c/g, "k");
})) hit++;
});
return Math.min(1, hit >= 2 ? hit / Math.min(A.length, B.length) : hit / Math.max(A.length, B.length));
}
