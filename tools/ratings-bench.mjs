/* Design: A bench for the team ratings. It follows the margin of all stored games with several ways to learn the home court, at the same time, and prints
   how far each was from the results and how much was left over for the home side. It only reads. CF_TOKEN=... CF_ACC=... node tools/ratings-bench.mjs */
import fs from "fs"; import { Worker, isMainThread, parentPort, workerData } from "worker_threads"; import { fileURLToPath } from "url";
import { openStore } from "./r2-store.mjs"; import { SS_PREFIX } from "./season-store.mjs"; import { LATER_FROM } from "./backtest-core.mjs"; import { prepare, track, RATING, MARGIN } from "./ratings-core.mjs";
const now = RATING[MARGIN], w = (x) => Object.assign({}, now, x);
/* name, settings, games both teams need before the home court learns from them, games over which the home side's leftover is averaged (0: not at all) */
export const WAYS = [["now", now, 0, 0], ["level 1e-5", w({ level: 1e-5 }), 0, 0], ["level 3e-5", w({ level: 3e-5 }), 0, 0], ["level 1e-4", w({ level: 1e-4 }), 0, 0], ["new season 0.003", w({ levelNew: 0.003 }), 0, 0], ["new season 0.01", w({ levelNew: 0.01 }), 0, 0], ["known 5", now, 5, 0], ["known 10", now, 10, 0], ["known 20", now, 20, 0],
  ["leftover 300", now, 0, 300], ["leftover 1000", now, 0, 1000], ["leftover 3000", now, 0, 3000], ["known 10 + leftover 1000", now, 10, 1000], ["known 10, level 1e-5", w({ level: 1e-5 }), 10, 0]];
export function bench(file) {
  const P = prepare(file), n = P.team.size, count = new Int32Array(n), W = WAYS.map(([, cfg, need, over]) => ({ S: track(n, MARGIN, cfg), need, over, left: 0, k: 0 })), out = {}, wait = [];
  let known = 0;
  for (const g of P.rows) {
    for (; known < P.rows.length && P.rows[known].t + P.wait <= g.t; known++) {
      const x = P.rows[known], seen = Math.min(count[x.a], count[x.b]);
      for (const q of W) { const e = x.y[MARGIN] - q.S.before(x).y, base = q.S.base, v = q.S.baseV; q.S.learn(x); if (seen < q.need && q.S.games > 1) { q.S.base = base; q.S.baseV = v; } if (q.over && !x.neutral && seen >= 10) { q.k++; q.left += (Math.max(-40, Math.min(40, e)) - q.left) / Math.min(q.k + 100, q.over); } }
      count[x.a]++; count[x.b]++;
    }
    const seen = Math.min(count[g.a], count[g.b]); if (seen < 10) continue;
    const key = (g.t >= LATER_FROM ? "since" : "before") + (g.neutral ? " neutral" : ""), c = out[key] || (out[key] = { n: 0, w: W.map(() => [0, 0, 0]), d: [0, 0, 0, 0] }); c.n++;
    W.forEach((q, i) => { const d = q.S.before(g).y + (q.over && !g.neutral ? q.left : 0), e = g.y[MARGIN] - d; c.w[i][0] += Math.abs(e); c.w[i][1] += e; c.w[i][2] += e * e; if (!i) { const z = d - q.S.base; c.d[0] += z; c.d[1] += z * z; c.d[2] += z * e; c.d[3] += e; } });
  }
  return { ut: file.ut, out, base: W.map((q) => q.S.base) };
}
if (!isMainThread && workerData && workerData.bench) { const store = openStore(); for (const ut of workerData.bench) parentPort.postMessage(bench(await store.json(SS_PREFIX + "ut/" + ut + ".json.gz"))); }
async function run() {
  const store = openStore(), index = await store.json(SS_PREFIX + "index.json"), list = Object.entries(index.leagues).filter((x) => x[1].games >= 30).sort((x, y) => y[1].games - x[1].games).map((x) => x[0]), N = 4, group = { 648: "NCAA men", 21384: "NCAA women", 132: "NBA" }, sum = {}, bases = {};
  await Promise.all(Array.from({ length: N }, (_, i) => new Promise((done, stop) => { const t = new Worker(fileURLToPath(import.meta.url), { workerData: { bench: list.filter((_x, k) => k % N === i) } }); t.on("error", stop); t.on("exit", (c) => (c ? stop(new Error("a thread stopped")) : done()));
    t.on("message", (m) => { if (group[m.ut]) bases[group[m.ut]] = m.base; for (const g of ["all", group[m.ut] || "others"]) for (const k of Object.keys(m.out)) { const o = m.out[k], c = (sum[g] = sum[g] || {})[k] || (sum[g][k] = { n: 0, w: WAYS.map(() => [0, 0, 0]), d: [0, 0, 0, 0] }); c.n += o.n; o.w.forEach((v, j) => v.forEach((x, y) => { c.w[j][y] += x; })); o.d.forEach((x, y) => { c.d[y] += x; }); } }); })));
  for (const g of ["all", ...Object.values(group), "others"]) for (const k of Object.keys(sum[g] || {}).sort()) {
    const c = sum[g][k], [z, zz, ze, e] = c.d, slope = (ze - z * e / c.n) / (zz - z * z / c.n);
    console.log("\n" + g + ", " + k + ": " + c.n + " games; a point of difference between the teams was worth " + (1 + slope).toFixed(3) + " points"); console.log("  way: average miss, left over for the home side, squared miss"); WAYS.forEach((x, i) => console.log("  " + x[0].padEnd(26) + (c.w[i][0] / c.n).toFixed(3) + "  " + (c.w[i][1] / c.n).toFixed(3) + "  " + (c.w[i][2] / c.n).toFixed(2)));
  }
  console.log("\nhome court today: " + JSON.stringify(Object.fromEntries(Object.entries(bases).map(([k, v]) => [k, v.map((x) => Math.round(x * 100) / 100)]))));
}
if (isMainThread && process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) run().catch((e) => { console.log("::error::Bench: " + (e && e.stack || e)); process.exit(1); });
