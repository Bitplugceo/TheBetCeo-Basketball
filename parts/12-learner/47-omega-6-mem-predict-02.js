/* PART of index.html. Inside installBBOmega, piece 6 of 19. */
function teamSide(id, ut, cn, asOf, mu, k, half, competitionId) {
const F = loadFacts(), l = F.byTeam.get(id) || [], ts = F.teamTs.get(id) || [], arr = [];
if (!competitionId) return {
off: 0,
def: 0,
n: 0,
neff: 0
};
for (let j = upper(ts, asOf + 1) - 1; j >= 0 && arr.length < 30; j--) {
const g = F.games[l[j]];
if (g.ut !== ut || String(g.competitionId || "") !== String(competitionId)) continue;
const c = g.c[cn];
if (!c) continue;
const saved = g.teamScores && g.teamScores[id] && g.teamScores[id][cn];
if (Array.isArray(saved) && saved.length === 2 && saved.every(v => Number.isFinite(Number(v)))) {
arr.push({
sc: Number(saved[0]),
al: Number(saved[1])
});
continue;
}
if (g.homeKnown === false) continue;
const home = g.h === id;
arr.push({
sc: home ? c[0] : c[1],
al: home ? c[1] : c[0]
});
}
let ws = 0, w2 = 0, off = 0, def = 0;
arr.forEach((r, i) => {
const w = Math.pow(.5, i / half);
ws += w;
w2 += w * w;
off += w * (r.sc - mu);
def += w * (r.al - mu);
});
if (!ws) return {
off: 0,
def: 0,
n: 0,
neff: 0
};
const neff = ws * ws / w2, sh = neff / (neff + k);
return {
off: sh * off / ws,
def: sh * def / ws,
n: arr.length,
neff: neff
};
}
