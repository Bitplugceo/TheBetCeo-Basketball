/* PART of index.html. Inside installBBOmega, piece 7 of 19. */
function evalTheta(rows, info, mem, th, from, to, collect) {
let plays = 0, wins = 0, losses = 0, units = 0, baseUnits = 0, basePlays = 0, baseWins = 0, baseLosses = 0, diffN = 0;
const diffs = collect ? [] : null;
const M = th.wm > 0 ? mem[th.ci] : null;
for (let i = from; i < to; i++) {
const r = rows[i];
const bu = r.played ? scoreFor(r.baseRes) : 0;
if (r.played) {
basePlays++;
if (r.baseRes === "WIN") baseWins++; else if (r.baseRes === "LOSS") baseLosses++;
}
let proj = r.p0;
if (M && M.ev[i] === M.ev[i]) {
const w = th.wm * M.ev[i] / (M.ev[i] + th.evK);
let d = w * (M.mean[i] - r.p0);
if (Number.isFinite(M.sd[i])) d = Math.max(-1.2 * M.sd[i], Math.min(1.2 * M.sd[i], d));
proj = r.p0 + d;
}
const edge = proj - r.line, side = edge >= 0 ? "OVER" : "UNDER";
let play = Math.abs(edge) >= r.thr;
const inf = info[i];
if (play && th.trapP > 0) {
const tp = side === "OVER" ? inf.tpO : inf.tpU;
if (tp && tp.n >= 4 && tp.post >= th.trapP) play = false;
}
let u = 0;
if (play) {
const res = gradeSide(side, r.line, r.actual);
u = scoreFor(res);
plays++;
if (res === "WIN") wins++; else if (res === "LOSS") losses++;
}
units += u;
baseUnits += bu;
if (Math.abs(u - bu) > 1e-9) diffN++;
if (collect) diffs.push(u - bu);
}
return {
plays: plays,
wins: wins,
losses: losses,
units: units,
baseUnits: baseUnits,
basePlays: basePlays,
baseWins: baseWins,
baseLosses: baseLosses,
diff: units - baseUnits,
diffN: diffN,
diffs: diffs
};
}
/* a short pause between two pieces of work */
async function breath() {
if (window.bbBreath && window.bbBreath.due()) await window.bbBreath(true);
}
async function budgetYield(state) {
await breath();
if (performance.now() - state.t0 > 16) {
await sleep0();
state.t0 = performance.now();
}
}
