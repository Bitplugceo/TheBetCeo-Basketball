/* PART of index.html. Inside installBBOmega, piece 7 of 19. */
const c = ctxs[i];
if (c.idA && c.idB && c.ut) {
const m = memPredict(c, cfgs[ci][0], cfgs[ci][1]);
if (m) {
mem[ci].mean[i] = m.mean;
mem[ci].sd[i] = m.sd;
mem[ci].ev[i] = m.ev;
}
}
if ((i & 63) === 0) {
await budgetYield(st);
S.job.phase = "memory";
S.job.i = ci * N + i;
S.job.total = cfgs.length * N;
if (report) report();
if (nowMs() - lastCk > 6e4) {
lastCk = nowMs();
if (!await kvSet("memtab", {
sig: sig,
ci: ci,
i: i + 1,
mem: mem
})) {
S.memtabSaveFails = (S.memtabSaveFails || 0) + 1;
log("memtab checkpoint save failed (" + S.memtabSaveFails + ").");
}
}
if (window.__bbOmegaTestStop && ci * N + i >= window.__bbOmegaTestStop) {
if (!await kvSet("memtab", {
sig: sig,
ci: ci,
i: i + 1,
mem: mem
})) {
S.memtabSaveFails = (S.memtabSaveFails || 0) + 1;
log("memtab checkpoint save failed (" + S.memtabSaveFails + ").");
}
const e = new Error("test-stop");
e.testStop = true;
throw e;
}
}
}
i0 = 0;
if (!await kvSet("memtab", {
sig: sig,
ci: ci + 1,
i: 0,
mem: mem
})) {
S.memtabSaveFails = (S.memtabSaveFails || 0) + 1;
log("memtab checkpoint save failed (" + S.memtabSaveFails + ").");
}
}
const covered = (() => {
let c = 0;
for (let i = 0; i < N; i++) if (Number.isFinite(mem[4].ev[i])) c++;
return c;
})();
S.job.phase = "lab";
const grid = thetaGrid(), cut = Math.floor(N * .6);
const base = {
ci: 4,
wm: 0,
evK: 4,
trapP: 0
};
const trainBase = evalTheta(rows, info, mem, base, 0, cut), holdBase = evalTheta(rows, info, mem, base, cut, N);
let best = null;
if (N >= 60) {
for (let g = 0; g < grid.length; g++) {
await breath();
const th = grid[g];
if (th.wm === 0 && th.trapP === 0) continue;
const e = evalTheta(rows, info, mem, th, 0, cut);
if (e.plays >= 12 && e.diffN >= 6 && (!best || e.diff > best.e.diff + 1e-9 || Math.abs(e.diff - best.e.diff) < 1e-9 && (th.wm > 0) + (th.trapP > 0) < (best.th.wm > 0) + (best.th.trapP > 0))) best = {
th: th,
e: e
};
if ((g & 31) === 0) await budgetYield(st);
}
}
