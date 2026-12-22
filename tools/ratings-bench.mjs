/* Design: A bench for the team ratings. It follows the total and the margin of all stored games with several settings at the same time, alone and
   together (weighed by how near each was in this competition so far, as the ratings do it), and prints how far each was from the results. It only reads. CF_TOKEN=... CF_ACC=... node tools/ratings-bench.mjs */
import { createRequire } from "module"; const require = createRequire(import.meta.url), E = require("../shared/bb-evidence-engine.js"); import fs from "fs"; import { Worker, isMainThread, parentPort, workerData } from "worker_threads"; import { fileURLToPath } from "url";
import { openStore } from "./r2-store.mjs"; import { SS_PREFIX } from "./season-store.mjs"; import { LATER_FROM } from "./backtest-core.mjs"; import { prepare, track, RATING, MARGIN, TOTAL } from "./ratings-core.mjs";
const text = (c) => c.spread + "/" + c.fade + "/" + c.keep + " " + c.level + "/" + c.levelNew, more = (stat, list) => list.map(([spread, fade, keep, level, levelNew]) => Object.assign({}, RATING[stat][0], { spread, fade, keep, level, levelNew }));
/* the ways in use come first, then the ones to try, then groups of them working together */
export const ALONE = [[...RATING[TOTAL], ...more(TOTAL, [[0.2, 600, 0.9, 2e-4, 0.02], [0.2, 600, 0.9, 5e-4, 0.02], [0.2, 600, 0.9, 1e-3, 0.02], [0.2, 600, 0.9, 5e-5, 0.1], [0.2, 600, 0.9, 2e-4, 0.1], [0.2, 300, 0.95, 5e-4, 0.02], [0.2, 1200, 0.8, 5e-4, 0.02]])],
  [...RATING[MARGIN], ...more(MARGIN, [[0.35, 1600, 0.85, 1e-5, 0], [0.5, 800, 0.8, 1e-5, 0], [0.35, 1600, 0.85, 3e-5, 0], [0.5, 800, 0.8, 3e-5, 0], [0.7, 2400, 0.95, 1e-5, 0]])]];
const used = [RATING[TOTAL].map((_, i) => i), RATING[MARGIN].map((_, i) => i)];
export const GROUPS = [[["in use", used[0]], ["in use + 6", [...used[0], 6]], ["in use + 6 10 11", [...used[0], 6, 10, 11]], ["in use + 9", [...used[0], 9]], ["6 10 11", [6, 10, 11]], ["7", [7]]], [["in use", used[1]], ["in use + 5", [...used[1], 5]], ["in use + 5 6", [...used[1], 5, 6]], ["in use + 7 8", [...used[1], 7, 8]], ["in use + 5 6 9", [...used[1], 5, 6, 9]]]];
export const WAYS = [TOTAL, MARGIN].map((s) => [...ALONE[s].map((c, i) => i + ": " + text(c)), ...GROUPS[s].map((g) => g[0])]);
export function bench(file) {
  const P = prepare(file), n = P.team.size, count = new Int32Array(n), T = ALONE.map((l, s) => l.map((c) => track(n, s, c))), miss = ALONE.map((l) => l.map(() => 0)), out = [{}, {}]; let known = 0;
  const together = (s, y) => [...y, ...GROUPS[s].map(([, G]) => { const low = Math.min(...G.map((i) => miss[s][i])), luck = T[s][0].luck || 1; let a = 0, b = 0; for (const i of G) { const w = Math.exp((low - miss[s][i]) / 2 / luck); a += w * y[i]; b += w; } return a / b; })];
  for (const g of P.rows) {
    for (; known < P.rows.length && P.rows[known].t + P.wait <= g.t; known++) { const x = P.rows[known], use = Math.min(count[x.a], count[x.b]) >= 5; for (const s of [TOTAL, MARGIN]) { if (use) T[s].forEach((S, i) => { const sd = 3 * Math.sqrt(S.luck), e = Math.max(-sd, Math.min(sd, x.y[s] - S.before(x).y)); miss[s][i] += e * e; }); T[s].forEach((S) => S.learn(x)); } count[x.a]++; count[x.b]++; }
    if (Math.min(count[g.a], count[g.b]) < 10) continue; const key = g.t >= LATER_FROM ? "since" : "before";
    for (const s of [TOTAL, MARGIN]) { const c = out[s][key] || (out[s][key] = { n: 0, w: WAYS[s].map(() => [0, 0, 0]) }); c.n++; together(s, T[s].map((S) => S.before(g).y)).forEach((y, i) => { const e = g.y[s] - y; c.w[i][0] += Math.abs(e); c.w[i][1] += e * e; c.w[i][2] += e; }); }
  }
  return { ut: file.ut, out };
}
if (!isMainThread && workerData && workerData.bench) { const store = openStore(); for (const ut of workerData.bench) parentPort.postMessage(bench(await store.json(SS_PREFIX + "ut/" + ut + ".json.gz"))); }
/* the ratings and the live formula on the app's own finished lines, in the groups of markets that have most in common; totals only, no game and no team */
async function judge(store) {
  const base = await store.json("evidence/v1/" + require("./evidence-job.js").engineUser() + "/base.json.gz"), rated = await store.json(SS_PREFIX + "rated.json.gz"), rows = E.flatten(Object.values((base && base.batches) || {})), now = Date.now(), rep = E.ratedReport(rows, rated, null, now); if (!rep) return;
  const R = E.honestWalk(rows.map(E.ratedRow).filter(Boolean), { nowMs: now, policy: { trustStart: E.RATED_POLICY.trustStart } }).judged, same = new Set(R.map((i) => i.row.key)), A = E.honestWalk(E.honestRows(rows), { nowMs: now }).judged.filter((i) => same.has(i.row.key) && i.row.wonMain !== null).map((i) => ({ p: i.main, row: { game: i.row.game, market: i.row.market, from: i.row.from, won: i.row.wonMain } }));
  const group = { "full game": /^ft$/, "teams": /^team_/, "halves": /^h[12]$/, "teams, first half": /^h1_team/, "quarters": /^q/, "handicap": /^handicap$/, "all but quarters and handicap": /^(ft|team_|h1|h2)/, "everything": /./ }, pc = (x) => (100 * x).toFixed(1) + "%", mean = (l) => E.honestMean(l, (i) => i.row.won);
  const say = (l) => { const a = mean(l); return a.n + " lines won " + pc(a.mean) + " +-" + pc(a.se) + E.RATED_POLICY.bars.filter((b) => b > 0.5).map((b) => { const m = mean(l.filter((i) => i.p >= b)); return m.n ? "; " + b + ": " + m.n + " " + pc(m.mean) : ""; }).join(""); };
  console.log("\nThe app's own finished lines, ratings " + rep.v + " | live formula, both by an honest chance learnt from earlier games only:"); for (const [k, x] of Object.entries(group)) { console.log("  " + k + ": ratings " + say(R.filter((i) => x.test(i.row.market)))); console.log("      formula " + say(A.filter((i) => x.test(i.row.market)))); }
  const month = (i) => new Date(i.row.from).toISOString().slice(0, 7); for (const m of [...new Set(R.map(month))].sort()) console.log("  " + m + ": ratings " + say(R.filter((i) => month(i) === m)));
}
async function run() {
  const store = openStore(); await judge(store); if (process.argv.includes("--own")) return; const index = await store.json(SS_PREFIX + "index.json"), list = Object.entries(index.leagues).filter((x) => x[1].games >= 30).sort((x, y) => y[1].games - x[1].games).map((x) => x[0]), N = 4, group = { 648: "NCAA men", 21384: "NCAA women", 132: "NBA" }, sum = [{}, {}];
  await Promise.all(Array.from({ length: N }, (_, i) => new Promise((done, stop) => { const t = new Worker(fileURLToPath(import.meta.url), { workerData: { bench: list.filter((_x, k) => k % N === i) } }); t.on("error", stop); t.on("exit", (c) => (c ? stop(new Error("a thread stopped")) : done()));
    t.on("message", (m) => { for (const s of [TOTAL, MARGIN]) for (const g of ["all", group[m.ut] || "others"]) for (const k of Object.keys(m.out[s])) { const o = m.out[s][k], c = (sum[s][g] = sum[s][g] || {})[k] || (sum[s][g][k] = { n: 0, w: WAYS[s].map(() => [0, 0, 0]) }); c.n += o.n; o.w.forEach((v, j) => v.forEach((x, y) => { c.w[j][y] += x; })); } }); })));
  for (const s of [TOTAL, MARGIN]) {
    const col = ["all", ...Object.values(group), "others"].filter((g) => sum[s][g]).flatMap((g) => ["before", "since"].filter((k) => sum[s][g][k]).map((k) => [g + " " + k, sum[s][g][k]])); console.log("\n" + (s === TOTAL ? "TOTAL" : "MARGIN") + ": average miss, squared miss, left over (result less rating), " + col.map((c) => c[0] + " (" + c[1].n + ")").join(", "));
    WAYS[s].map((w, i) => [w, i]).sort((x, y) => (x[1] >= ALONE[s].length) - (y[1] >= ALONE[s].length) || col[0][1].w[x[1]][0] - col[0][1].w[y[1]][0]).forEach(([w, i]) => console.log("  " + w.padEnd(31) + col.map((c) => (c[1].w[i][0] / c[1].n).toFixed(3) + " " + (c[1].w[i][1] / c[1].n).toFixed(1) + " " + (c[1].w[i][2] / c[1].n).toFixed(2)).join(" | ")));
  }
}
if (isMainThread && process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) run().catch((e) => { console.log("::error::Bench: " + (e && e.stack || e)); process.exit(1); });
