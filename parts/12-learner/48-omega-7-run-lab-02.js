/* PART of index.html. Inside installBBOmega, piece 7 of 19. */
async function runLab(rows, report) {
const N = rows.length, PR = playRows();
const info = new Array(N);
const W = new Walk;
let j = 0;
for (let i = 0; i < N; i++) {
if ((i & 127) === 127) await sleep0();
await breath();
while (j < PR.length && PR[j].settledAt < rows[i].cap) {
W.add(PR[j]);
j++;
}
const r = rows[i], pr = {
teamA: r.teamA,
teamB: r.teamB,
league: r.league,
competitionId: r.competitionId,
mk: r.mk
};
info[i] = {
tpO: W.best(pr, "OVER"),
tpU: W.best(pr, "UNDER"),

};
}
const cfgs = [];
KS.forEach(k => HALVES.forEach(h => cfgs.push([ k, h ])));
const F = loadFacts();
const sig = cyrb53(JSON.stringify(rows.map(r => [ r.t, r.cap, r.teamA, r.teamB, r.league, r.competitionId, r.mk, r.line, r.p0, r.thr, r.actual, r.played, r.baseRes ])) + "|" + F.key + "|" + (S.eras && S.eras.length ? S.eras[S.eras.length - 1].sig : "") + "|v2");
let mem = null, ci0 = 0, i0 = 0;
const ck = await kvGet("memtab");
if (ck && ck.sig === sig && Array.isArray(ck.mem) && ck.mem.length === cfgs.length && ck.mem.every(m => m && [ m.mean, m.sd, m.ev ].every(a => a instanceof Float64Array && a.length === N)) && [ [ ck.ci, cfgs.length ], [ ck.i, N ] ].every(([ v, top ]) => Number.isInteger(v) && v >= 0 && v <= top)) {
mem = ck.mem;
ci0 = ck.ci;
i0 = ck.i;
log("Resuming backtest from checkpoint (config " + (ci0 + 1) + "/" + cfgs.length + ", row " + i0 + ").");
}
if (!mem) mem = cfgs.map(() => ({
mean: new Float64Array(N).fill(NaN),
sd: new Float64Array(N).fill(NaN),
ev: new Float64Array(N).fill(NaN)
}));
const ctxs = [];
for (const r of rows) {
await breath();
const idA = r.competitionId ? resolveTeam(r.teamA, r.competitionId) : null, idB = r.competitionId ? resolveTeam(r.teamB, r.competitionId) : null;
ctxs.push({
mk: r.mk,
teamA: r.teamA,
teamB: r.teamB,
roleA: r.roleA,
t: Math.min(r.t, r.cap - 3.5 * MS_H),
competitionId: r.competitionId,
idA: idA,
idB: idB,
ut: idA && idB ? fixtureUt(idA, idB, Math.min(r.t, r.cap - 3.5 * MS_H) - 1, r.competitionId) : null
});
}
const st = {
t0: performance.now()
};
let lastCk = nowMs();
for (let ci = ci0; ci < cfgs.length; ci++) {
for (let i = ci === ci0 ? i0 : 0; i < N; i++) {
await breath();
