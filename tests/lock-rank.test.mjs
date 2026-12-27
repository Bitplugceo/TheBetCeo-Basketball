/* LOCKED NOTE #1160 (LOCKED #1160): issue 792, LOCKED NOTE #1161 (LOCKED #1161): issue 793, LOCKED NOTE #1162 (LOCKED #1162): issue 918, LOCKED NOTE #1163 (LOCKED #1163): issue 1154, LOCKED NOTE #1164 (LOCKED #1164): issue 1155, LOCKED NOTE #1165 (LOCKED #1165): issue 1156, LOCKED NOTE #1166 (LOCKED #1166): issue 1292, LOCKED NOTE #1167 (LOCKED #1167): issue 1356, LOCKED NOTE #1168 (LOCKED #1168): issue 1430, LOCKED NOTE #1169 (LOCKED #1169): issue 1431, LOCKED NOTE #1170 (LOCKED #1170): issue 1432, LOCKED NOTE #1171 (LOCKED #1171): issue 1731, LOCKED NOTE #1172 (LOCKED #1172): issue 1854, LOCKED NOTE #1173 (LOCKED #1173): issue 2043, LOCKED NOTE #1174 (LOCKED #1174): issue 2044, LOCKED NOTE #1175 (LOCKED #1175): issue 2045, LOCKED NOTE #1176 (LOCKED #1176): issue 2470, LOCKED NOTE #1177 (LOCKED #1177): issue 2471, LOCKED NOTE #1178 (LOCKED #1178): issue 2472, LOCKED NOTE #1179 (LOCKED #1179): issue 2473. Fixed for good, see LOCKED-NOTES.md. */
/* LOCKED NOTE #1340 (LOCKED #1340): issue 234, LOCKED NOTE #1341 (LOCKED #1341): issue 235. Fixed for good, see LOCKED-NOTES.md. */
// LOCK-RANK-V1: the shared lock module, read from this engine's index.html (<script id="lock-rank-v1">).
import fs from "node:fs";
import vm from "node:vm";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const html = fs.readFileSync(path.join(here, "..", "index.html"), "utf8");
const m = html.match(/<script id="lock-rank-v1">([\s\S]*?)<\/script>/);
if (!m) { console.error("lock-rank-v1 script not found"); process.exit(1); }
const ctx = { window: {}, console };
vm.createContext(ctx);
vm.runInContext(m[1], ctx);
const L = ctx.window.LockRankV1;

let pass = 0, fail = 0;
const ok = (c, msg) => { if (c) pass++; else { fail++; console.error("FAIL:", msg); } };

// a seeded random generator, so the simulated seasons are the same on every run
function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

// 1. no history: the evidence score is the model's own chance and the current rule keeps the lock
{
  L.resetCache();
  const cands = [{ p: 0.55, market: "ft", league: "x", grade: "C" }, { p: 0.57, market: "p1", league: "x", grade: "C" }];
  const r = L.choose(cands, 0, [], { sig: "a" });
  ok(r.idx === 0 && r.rule === "current", "no history keeps the current rule's lock");
  ok(r.newIdx === 1, "with no record the evidence rule takes the higher model chance");
  ok(Math.abs(L.score(cands[1], L.buildStats([])).pAdj - 0.57) < 1e-12, "no record: no shift");
}
// 2. a market that keeps losing against the model is marked down; a winning market is marked up
{
  const rows = [];
  for (let i = 0; i < 400; i++) rows.push({ match: "m" + i, at: i, league: "x", market: "ft", p: 0.6, result: i % 4 === 0 ? "win" : "loss" });
  for (let i = 0; i < 400; i++) rows.push({ match: "n" + i, at: i, league: "x", market: "p1", p: 0.55, result: i % 3 === 0 ? "loss" : "win" });
  const st = L.buildStats(rows);
  const sf = L.score({ p: 0.6, market: "ft", league: "x" }, st), sp = L.score({ p: 0.55, market: "p1", league: "x" }, st);
  ok(sf.shift < -0.15 + 1e-9 || sf.shift < -0.1, "losing market shifted down (" + sf.shift.toFixed(3) + ")");
  ok(sp.shift > 0.05, "winning market shifted up (" + sp.shift.toFixed(3) + ")");
  ok(sf.shift >= -0.15 && sp.shift <= 0.15, "shift stays within 15 points");
  ok(L.chooseNew([{ p: 0.6, market: "ft", league: "x" }, { p: 0.55, market: "p1", league: "x" }], st) === 1, "the evidence rule prefers the market that really wins");
}
// 3. a handful of results barely moves the model
{
  const rows = [0, 1, 2].map((i) => ({ match: "s" + i, at: i, league: "x", market: "ft", p: 0.6, result: "loss" }));
  const s = L.score({ p: 0.6, market: "ft", league: "x" }, L.buildStats(rows));
  ok(s.shift > -0.01, "three losses move the market by less than 1 point (" + s.shift.toFixed(4) + ")");
}
// 4. grade first where the engine ranks by grade
{
  const rows = [];
  for (let i = 0; i < 800; i++) rows.push({ match: "g" + i, at: i, league: "x", market: "ft", p: 0.6, result: "loss" });
  const st = L.buildStats(rows), cands = [{ p: 0.64, grade: "B", market: "ft", league: "x" }, { p: 0.55, grade: "C", market: "p1", league: "x" }];
  ok(L.chooseNew(cands, st, { gradeFirst: true }) === 0, "grade B beats grade C when grades come first");
  ok(L.chooseNew(cands, st, {}) === 1, "without grade-first, the record can move the lock to the C pick");
}
// 5. a price is ignored even when an old row still has one; ineligible picks are never chosen
{
  const st = L.buildStats([]);
  ok(L.chooseNew([{ p: 0.595, price: 1.95, market: "a" }, { p: 0.59, price: 1.55, market: "b" }], st) === 0, "a price never decides the lock");
  ok(L.chooseNew([{ p: 0.70, price: 1.95, market: "a" }, { p: 0.56, price: 1.75, market: "b" }], st) === 0, "the higher model chance wins");
  ok(L.chooseNew([{ p: 0.7, market: "a", eligible: false }, { p: 0.55, market: "b" }], st) === 1, "an ineligible pick is never the lock");
  ok(L.chooseNew([{ p: NaN, market: "a" }], st) === -1, "no usable chance: no evidence lock");
  L.resetCache();
  ok(L.choose([{ p: 0.6, market: "a" }], -1, [], { sig: "z" }).idx === -1, "no lock from the engine: no lock");
}
// 6. closing line: a market whose picks beat the close gets a small step up
{
  const rows = [];
  for (let i = 0; i < 60; i++) rows.push({ match: "c" + i, at: i, league: "x", market: "ft", p: 0.55, result: i % 2 ? "win" : "loss", clv: i % 5 === 0 ? -0.5 : 0.5 });
  const s = L.score({ p: 0.55, market: "ft", league: "x" }, L.buildStats(rows));
  ok(s.clv > 0.01 && s.clv <= 0.04, "beat-the-close market gets a bounded step (" + s.clv.toFixed(3) + ")");
}
// 7. no look-ahead: a match is judged only on results before it
{
  const rows = [
    { match: "early", at: 1, league: "x", market: "ft", p: 0.6, result: "loss", oldLock: true },
    { match: "early", at: 1, league: "x", market: "p1", p: 0.58, result: "win", oldLock: false },
  ];
  for (let i = 0; i < 100; i++) rows.push({ match: "late" + i, at: 10 + i, league: "x", market: "ft", p: 0.6, result: "loss" });
  const bt = L.backtest(rows, {});
  ok(bt.disagreements === 0, "the first match had no earlier results, so both rules chose the same pick");
}
// 8. the switch needs MIN_DISAGREE disagreements and a clear lead
{
  ok(L.decide({ disagreements: 11, newWins: 11, oldWins: 0 }).rule === "current", "11 disagreements are not enough");
  ok(L.decide({ disagreements: 16, newWins: 10, oldWins: 6 }).rule === "evidence", "a clear lead switches (10-6 of 16)");
  ok(L.decide({ disagreements: 100, newWins: 52, oldWins: 48 }).rule === "current", "a lead inside the noise does not switch (52-48 of 100)");
  ok(L.decide({ disagreements: 40, newWins: 20, oldWins: 20 }).rule === "current", "a tie keeps the current rule");
}
// 9. simulated season: the model overrates one market; the evidence rule finds it and takes over the lock
function season(seed, biasFt) {
  const R = rng(seed), rows = [];
  for (let g = 0; g < 1500; g++) {
    const lg = "lg" + (g % 3);
    const picks = ["ft", "p1", "team_a", "team_b"].map((mk) => {
      const p = 0.53 + R() * 0.12;                 // the model's chance: grade C/B range
      const truth = mk === "ft" ? p - biasFt : p;  // the real chance
      return { match: "g" + g, at: g, league: lg, market: mk, p, grade: p >= 0.62 ? "A" : p >= 0.57 ? "B" : "C", result: R() < truth ? "win" : "loss" };
    });
    let oi = 0; picks.forEach((x, i) => { if (x.p > picks[oi].p) oi = i; });
    picks.forEach((x, i) => { x.oldLock = i === oi; });
    rows.push(...picks);
  }
  return rows;
}
{
  const rate = (x) => x.w / (x.w + x.l);
  const bt = L.backtest(season(7, 0.12), {});
  ok(rate(bt.shown) > rate(bt.current) + 0.005, "overrated market: the locks the page shows win more (" + (rate(bt.shown) * 100).toFixed(1) + "% vs " + (rate(bt.current) * 100).toFixed(1) + "%)");
  ok(L.decide(bt).rule === "evidence", "overrated market: the evidence rule takes over (" + bt.newWins + "-" + bt.oldWins + " in " + bt.disagreements + ")");
  let worst = 0;
  for (let seed = 21; seed <= 30; seed++) { const b = L.backtest(season(seed, 0), {}); worst = Math.min(worst, rate(b.shown) - rate(b.current)); }
  ok(worst > -0.015, "accurate model: the shown locks never lose more than 1.5 points to the current rule over 10 seasons (worst " + (worst * 100).toFixed(2) + ")");
}
// 10. describe gives one plain line
{
  L.resetCache();
  const r = L.choose([{ p: 0.6, market: "ft", league: "x" }], 0, [], { sig: "d" });
  ok(/Chosen by the current rule/.test(L.describe(r)), "describe names the rule");
}
/* weak tests of the list, part 1 */
{ const near = (a, b) => Math.abs(a - b) < 1e-6, E = L.buildStats([]), rows = (n, o) => Array.from({ length: n }, (_, i) => Object.assign({ match: (o.league || "x") + i, at: i, league: "x", market: "ft", p: 0.5, result: "loss" }, o)), str = JSON.stringify;
  ok((html.match(/<script id="lock-rank-v1">/g) || []).length === 1, "#2470 the lock rule stands once in the page");
  ok(near(L.score({ p: 0.6, market: "ft", league: "x" }, L.buildStats(rows(3, { p: 0.6 }))).shift, -1.8 / 403), "#792 three losses move the market down by 0.45 points");
  const st = L.buildStats(rows(100, {}).concat(rows(50, { league: "y", result: "win" }))), sh = (lg) => L.score({ p: 0.5, market: "ft", league: lg }, st), S = ["x", "y", "z"].map(sh);
  ok(near(S[0].shift, -0.05555556) && near(S[1].shift, -0.03333333) && near(S[2].shift, -25 / 550), "#918 #1356 each league has its own record (" + S.map((s) => s.shift.toFixed(4)) + ")"); ok(str(S.map((s) => [s.leagueResults, s.marketResults])) === "[[100,150],[50,150],[0,150]]", "#2473 the results of the league and of the market are counted apart");
  ok([L.config.PRIOR, L.config.MAX_SHIFT, L.config.MIN_DISAGREE, L.config.MARGIN_Z, L.config.WINDOW].join() === "400,0.15,12,0.5,400" && near(L.score({ p: 0.9, market: "ft", league: "x" }, L.buildStats(rows(9000, { p: 0.9 }))).shift, -0.15) && near(L.score({ p: 0.3, market: "ft", league: "x" }, L.buildStats(rows(9000, { p: 0.3, result: "win" }))).shift, 0.15), "#2044 the numbers of the rule, and never more than 15 points");
  const D = (d, a, b) => L.decide({ disagreements: d, newWins: a, oldWins: b }); ok(D(12, 12, 0).rule === "evidence" && D(11, 11, 0).rule === "current", "#235 #1154 twelve disagreements are enough"); ok(D(16, 6, 10).rule === "current" && D(100, 30, 60).rule === "current", "#1854 a lead of the current rule never switches"); ok(str([D(16, 9, 7).rule, D(16, 8, 7).rule, D(100, 40, 35).rule, D(100, 40, 36).rule]) === '["evidence","current","evidence","current"]', "#2044 the lead that is just enough");
  ok(D(1, 1, 0).why === "the rules disagreed on 1 settled match (12 needed): evidence rule won 1, current rule won 0" && D(16, 10, 6).why === "on the last 16 matches where they disagreed, the evidence rule won 10 and the current rule won 6" && D(100, 52, 48).why === "on the last 100 matches where they disagreed, the evidence rule won 52 and the current rule won 48 (it needs a lead of 5)" && L.decide(null).why === "the two rules have not disagreed on a settled match yet", "#2045 the reason of the rule has its numbers");
  const none = rows(400, { p: 0.6, result: "push" }).concat(rows(400, { p: 0.6, result: "pending", league: "y" }), rows(9, { result: "void" })), sn = L.buildStats(none); ok(sn.rows === 0 && L.score({ p: 0.6, market: "ft", league: "x" }, sn).shift === 0 && L.backtest(none.map((r) => Object.assign({ oldLock: true }, r)), {}).matches === 0, "#1292 a push, a void and an open pick are no loss");
  ok(L.chooseNew([{ p: 1.5, market: "a" }], E) === -1 && L.chooseNew([{ p: 1.5, market: "a" }, { p: 0.55, market: "b" }], E) === 1, "#2472 a chance above 100% is no chance");
  ok([["B", 0.64], ["C", 0.64]].every(([g, p]) => L.chooseNew([{ p: 0.55, grade: "A", market: "a" }, { p, grade: g, market: "b" }], E, { gradeFirst: true }) === 0 && L.chooseNew([{ p, grade: g, market: "b" }, { p: 0.55, grade: "A", market: "a" }], E, { gradeFirst: true }) === 1), "#1431 grade A stands before B and C"); ok(L.chooseNew([{ p: 0.6, market: "a" }, { p: 0.6, market: "b" }], E) === 0 && L.chooseNew([{ p: 0.6, grade: "B", market: "b" }, { p: 0.6, grade: "B", market: "a" }], E, { gradeFirst: true }) === 0, "#1432 of two equal picks the first stands");
  const two = (id, at, ft, p1, o) => [Object.assign({ match: id, at, league: "x", market: "ft", p: 0.6, result: ft, oldLock: true }, o), Object.assign({ match: id, at, league: "x", market: "p1", p: 0.58, result: p1, oldLock: false }, o)], many = (n, f) => Array.from({ length: n }, (_, i) => f(i)).flat();
  const one = L.backtest(two("early", 1, "loss", "win"), {}); ok(str([one.matches, one.current, one.evidence, one.shown, L.backtest([], {}).matches]) === '[1,{"w":0,"l":1},{"w":0,"l":1},{"w":0,"l":1},0]', "#793 the first match is really compared"); ok(L.backtest(many(200, (i) => two("s" + i, 5, "loss", "win")), {}).disagreements === 0 && L.backtest(many(200, (i) => two("s" + i, 5 + i, "loss", "win")), {}).disagreements > 0, "#2471 matches of the same start do not teach each other");
  const warm = many(900, (i) => two("w" + i, i, "loss", "win", { oldLock: undefined })), big = L.backtest(warm.concat(many(100, (i) => two("o" + i, 2000 + i, "win", "loss")), many(400, (i) => two("n" + i, 3000 + i, "loss", "win"))), {}); ok(str([big.matches, big.disagreements, big.newWins, big.oldWins]) === "[500,400,400,0]", "#1156 only the last 400 disagreements count (" + [big.matches, big.disagreements, big.newWins, big.oldWins] + ")");
  const nul = two("q", 1, "loss", "win", { oldLock: null }); ok(L.backtest(nul, {}).matches === 0 && str(L.backtest(nul, { oldChoose: () => 1 }).current) === '{"w":1,"l":0}', "#2043 a match without a noted lock asks the old rule");
  const b7 = L.backtest(season(7, 0.12), {}); ok(b7.matches === 1500 && [b7.current, b7.evidence, b7.shown].every((r) => r.w + r.l === 1500), "#1731 all 1,500 matches are counted, also the lost ones");
  L.resetCache(); const c2 = [{ p: 0.6, market: "ft", league: "x" }, { p: 0.58, market: "p1", league: "x" }], h2 = warm.concat(many(40, (i) => two("n" + i, 3000 + i, "loss", "win"))), r1 = L.choose(c2, 0, [], { sig: "a" }), r2 = L.choose(c2, 0, h2, { sig: "b" }); ok(r1.rule === "current" && r2.rule === "evidence" && r2.idx === 1, "#234 #1155 new results are counted at once (" + r2.rule + ")");
  ok(L.describe(r2) === "🔒 Chosen by the evidence rule: on the last 40 matches where they disagreed, the evidence rule won 40 and the current rule won 0. Model 58.0%, record +15.0 pts (940 league / 940 market results)." && L.describe(r1) === "🔒 Chosen by the current rule (both rules chose this pick): the two rules have not disagreed on a settled match yet. Model 60.0%." && L.describe({ idx: -1 }) === "", "#1430 the line names the rule, the chance and the record (" + L.describe(r2) + ")"); L.resetCache(); }
console.log("lock-rank tests: " + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
