/* PART of index.html. Inside installBBOmega, piece 6 of 19. */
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
