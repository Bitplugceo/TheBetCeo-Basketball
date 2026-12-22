/* Design: A bench for the team ratings. It follows the margin of all stored games with several settings at the same time and prints
   how far each was from the results and how much was left over for the home side. It only reads. CF_TOKEN=... CF_ACC=... node tools/ratings-bench.mjs */
import fs from "fs"; import { Worker, isMainThread, parentPort, workerData } from "worker_threads"; import { fileURLToPath } from "url";
import { openStore } from "./r2-store.mjs"; import { SS_PREFIX } from "./season-store.mjs"; import { LATER_FROM } from "./backtest-core.mjs"; import { prepare, track, RATING, MARGIN } from "./ratings-core.mjs";
const now = RATING[MARGIN], w = (x) => Object.assign({}, now, x);
/* name, settings, worth of a point of difference between the teams */
export const WAYS = [["now", now, 1], ["known 0", w({ known: 0 }), 1], ["known 20", w({ known: 20 }), 1], ["spread 0.25", w({ spread: 0.25 }), 1], ["spread 0.5", w({ spread: 0.5 }), 1], ["fade 800", w({ fade: 800 }), 1], ["fade 1200", w({ fade: 1200 }), 1], ["fade 2400", w({ fade: 2400 }), 1], ["fade 4000", w({ fade: 4000 }), 1], ["keep 0.75", w({ keep: 0.75 }), 1], ["keep 0.8", w({ keep: 0.8 }), 1], ["keep 0.9", w({ keep: 0.9 }), 1], ["keep 0.95", w({ keep: 0.95 }), 1],
  ["keep 0.8, fade 2400", w({ keep: 0.8, fade: 2400 }), 1], ["keep 0.9, fade 1200", w({ keep: 0.9, fade: 1200 }), 1], ["keep 0.9, fade 800", w({ keep: 0.9, fade: 800 }), 1], ["level 1e-6", w({ level: 1e-6 }), 1], ["level 5e-6", w({ level: 5e-6 }), 1], ["new season 0.001", w({ levelNew: 0.001 }), 1], ["worth 1.02", now, 1.02], ["worth 1.04", now, 1.04], ["worth 1.06", now, 1.06]];
export function bench(file) {
  const P = prepare(file), n = P.team.size, count = new Int32Array(n), W = WAYS.map(([, cfg, worth]) => ({ S: track(n, MARGIN, cfg), worth })), out = {}, wait = [];
  let known = 0;
  for (const g of P.rows) {
    for (; known < P.rows.length && P.rows[known].t + P.wait <= g.t; known++) {
      const x = P.rows[known]; for (const q of W) if (q.worth === 1) q.S.learn(x);
      count[x.a]++; count[x.b]++;
    }
    const seen = Math.min(count[g.a], count[g.b]); if (seen < 10) continue;
    const key = (g.t >= LATER_FROM ? "since" : "before") + (g.neutral ? " neutral" : ""), c = out[key] || (out[key] = { n: 0, w: W.map(() => [0, 0, 0]), d: [0, 0, 0, 0] }); c.n++;
    const own = W[0].S.before(g); W.forEach((q, i) => { const d = q.worth === 1 ? q.S.before(g).y : own.base + q.worth * (own.y - own.base), e = g.y[MARGIN] - d; c.w[i][0] += Math.abs(e); c.w[i][1] += e; c.w[i][2] += e * e; if (!i) { const z = d - own.base; c.d[0] += z; c.d[1] += z * z; c.d[2] += z * e; c.d[3] += e; } });
  }
  return { ut: file.ut, out, base: [W[0].S.base] };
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
