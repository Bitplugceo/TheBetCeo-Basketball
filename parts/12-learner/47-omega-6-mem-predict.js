/* PART of index.html. Inside installBBOmega, piece 6 of 19. */
const upper = (arr, v) => {
let lo = 0, hi = arr.length;
while (lo < hi) {
const mid = lo + hi >> 1;
if (arr[mid] < v) lo = mid + 1; else hi = mid;
}
return lo;
};
function leagueBase(ut, cn, tMs, competitionId) {
const F = loadFacts();
if (!competitionId) return null;
let n = 0, sum = 0, sumSq = 0, homeDiff = 0, homeN = 0;
for (const g of F.games) {
if (g.ut !== ut || String(g.competitionId || "") !== String(competitionId) || !(g.t < tMs)) continue;
const c = g.c && g.c[cn];
if (!c) continue;
const total = Number(c[0]) + Number(c[1]);
if (!Number.isFinite(total)) continue;
n++;
sum += total;
sumSq += total * total;
if (g.homeKnown !== false) {
homeDiff += Number(c[0]) - Number(c[1]);
homeN++;
}
}
if (n < 25) return null;
const mTot = sum / n, varTot = Math.max(1, sumSq / n - mTot * mTot);
return {
n: n,
mu: sum / (2 * n),
muTot: mTot,
sdTot: Math.sqrt(varTot),
ha: homeN ? homeDiff / (2 * homeN) : 0
};
}
const MCOMP = {
ft: "ft",
h1: "h1",
h2: "h2",
q1: "q1",
q2: "q2",
q3: "q3",
q4: "q4",
team_a: "ft",
team_b: "ft",
h1_team_a: "h1",
h1_team_b: "h1",
q1_team_a: "q1",
q1_team_b: "q1",
winner: "ft",
handicap: "ft"
};
function fixtureUt(idA, idB, asOf, competitionId) {
if (!competitionId) return null;
const F = loadFacts(), counts = new Map;
[ idA, idB ].forEach(id => {
const indexes = F.byTeam.get(id) || [], ts = F.teamTs.get(id) || [];
for (let j = upper(ts, asOf + 1) - 1, c = 0; j >= 0 && c < 30; j--) {
const g = F.games[indexes[j]];
if (String(g.competitionId || "") !== String(competitionId)) continue;
c++;
counts.set(g.ut, (counts.get(g.ut) || 0) + 1);
}
});
let ut = null, best = 0;
counts.forEach((n, k) => {
if (n > best) {
best = n;
ut = k;
}
});
return ut;
}
