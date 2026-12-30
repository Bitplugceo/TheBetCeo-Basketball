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
function memPredict(ctx, k, half) {
const F = loadFacts();
const mk = String(ctx.mk || "").toLowerCase(), cn = MCOMP[mk];
if (!cn || !F.games.length) return null;
const competitionId = ctx.competitionId == null ? "" : String(ctx.competitionId);
if (!competitionId) return null;
const idA = ctx.idA != null ? ctx.idA : resolveTeam(ctx.teamA, competitionId), idB = ctx.idB != null ? ctx.idB : resolveTeam(ctx.teamB, competitionId);
if (!idA || !idB || idA === idB) return null;
const asOf = ctx.t - 1;
const ut = ctx.ut != null ? ctx.ut : fixtureUt(idA, idB, asOf, competitionId);
if (!ut) return null;
const lb0 = leagueBase(ut, cn, asOf, competitionId);
if (!lb0) return null;
const A = teamSide(idA, ut, cn, asOf, lb0.mu, k, half, competitionId), B = teamSide(idB, ut, cn, asOf, lb0.mu, k, half, competitionId);
if (A.n < 3 || B.n < 3) return null;
const role = ctx.roleA === "home" ? 1 : ctx.roleA === "away" ? -1 : 0, ha = lb0.ha * .8;
const expA = lb0.mu + A.off + B.def + role * ha, expB = lb0.mu + B.off + A.def - role * ha;
let pairShift = 0, nPair = 0;
{
const l = F.byTeam.get(idA) || [], ts = F.teamTs.get(idA) || [], meet = [];
for (let i = upper(ts, asOf + 1) - 1; i >= 0 && meet.length < 6; i--) {
const g = F.games[l[i]];
if (g.ut !== ut || String(g.competitionId || "") !== String(competitionId)) continue;
if (g.h === idA && g.a === idB || g.h === idB && g.a === idA) {
const c = g.c[cn];
if (c) meet.push(c[0] + c[1]);
}
}
nPair = meet.length;
if (nPair >= 2) {
const expTot = 2 * lb0.mu + A.off + B.def + B.off + A.def;
let ws = 0, rs = 0;
meet.forEach((v, i) => {
const w = Math.pow(.5, i / 3);
ws += w;
rs += w * (v - expTot);
});
pairShift = rs / ws * (ws / (ws + (ctx.kPair || 6)));
}
}
const isTeam = /team_/.test(mk);
let m, sd;
if (mk === "winner" || mk === "handicap") {
m = expA - expB;
sd = Math.max(4, lb0.sdTot * .8);
} else if (isTeam) {
const a = /team_a$/.test(mk);
m = (a ? expA : expB) + pairShift / 2;
sd = Math.max(2, lb0.sdTot * .72);
} else {
m = expA + expB + pairShift;
sd = Math.max(3, lb0.sdTot * .93);
}
return {
mean: m,
sd: sd,
nA: A.n,
nB: B.n,
nPair: nPair,
ev: Math.min(A.neff, B.neff),
ut: ut,
mu: lb0.mu,
idA: idA,
idB: idB
};
}
const pOverFrom = (mem, line) => 1 - normCdf((Number(line) - mem.mean) / mem.sd);
function playRows() {
const raw = allRowsRaw().filter(({b: b, m: m}) => String(m.decision || "PLAY").toUpperCase() !== "NO PLAY" && /^(WIN|LOSS)$/i.test(String(m.result || "")) && m.side && b.eventKey && b.eventId && fin(b.eventDateMs) && fin(b.capturedAtMs) && b.capturedAtMs < b.eventDateMs && b.eventDateVerified && b.eventIdVerified && b.eventIdentityVerified === true && !b.homeAwayReversedWarning && !!histCompetition(b).id && m.settledAt && Number.isFinite(Date.parse(m.settledAt)));
return latestPerEventMarket(raw).map(({b: b, m: m}) => ({
t: b.eventDateMs,
capturedAt: b.capturedAtMs,
settledAt: Date.parse(m.settledAt),
teamA: b.teamAName,
teamB: b.teamBName,
league: b.league,
competitionId: histCompetition(b).id ? String(histCompetition(b).id) : "",
mk: String(m.marketKey).toLowerCase(),
side: String(m.side).toUpperCase(),
win: /^WIN$/i.test(m.result) ? 1 : 0,
eventKey: b.eventKey
})).sort((x, y) => x.settledAt - y.settledAt);
}
function segKeys(r, side) {
const a = norm(r.teamA), c = norm(r.teamB), lg = norm(r.league), mk = r.mk, comp = String(r.competitionId || ""), k = [];
if (!comp) return k;
if (/team_a$/.test(mk)) k.push("T|" + a + "|" + comp + "|" + mk + "|" + side, "TS|" + a + "|" + comp + "|" + side); else if (/team_b$/.test(mk)) k.push("T|" + c + "|" + comp + "|" + mk + "|" + side, "TS|" + c + "|" + comp + "|" + side); else {
if (a) k.push("T|" + a + "|" + comp + "|" + mk + "|" + side, "TS|" + a + "|" + comp + "|" + side);
if (c) k.push("T|" + c + "|" + comp + "|" + mk + "|" + side, "TS|" + c + "|" + comp + "|" + side);
}
k.push("L|" + lg + "|" + comp + "|" + mk + "|" + side);
if (a && c) k.push("P|" + comp + "|" + [ a, c ].sort().join("::") + "|" + mk + "|" + side);
return k;
}
class Walk {
constructor() {
this.segs = new Map;
this.n = 0;
this.w = 0;
}
add(r) {
this.n++;
this.w += r.win;
segKeys(r, r.side).forEach(k => {
const s = this.segs.get(k) || [ 0, 0 ];
s[0]++;
s[1] += r.win;
this.segs.set(k, s);
});
}
p0() {
return this.n >= 20 ? clamp(this.w / this.n, .45, .6) : .5;
}
post(key) {
const s = this.segs.get(key);
if (!s) return null;
const p0 = this.p0(), s0 = 10, a = p0 * s0 + s[1], b = (1 - p0) * s0 + (s[0] - s[1]);
return {
n: s[0],
w: s[1],
post: betaCdf(MIN_WIN, a, b)
};
}
best(r, side) {
let best = null;
segKeys(r, side).forEach(k => {
const p = this.post(k);
if (p && p.n >= 4 && (!best || p.post > best.post)) best = Object.assign({
key: k
}, p);
});
return best;
}
}
const KS = [ 4, 8, 16 ], HALVES = [ 5, 10, 20 ], WMS = [ 0, .2, .35, .5 ], EVKS = [ 4, 10 ], TRAPS = [ 0, .88, .94, .98 ];
function thetaGrid() {
const out = [];
WMS.forEach(wm => {
const cis = wm === 0 ? [ 4 ] : KS.flatMap((_, ki) => HALVES.map((__, hi) => ki * 3 + hi));
const evks = wm === 0 ? [ EVKS[0] ] : EVKS;
cis.forEach(ci => evks.forEach(evK => TRAPS.forEach(trapP => out.push({
ci: ci,
wm: wm,
evK: evK,
trapP: trapP
}))));
});
return out;
}
