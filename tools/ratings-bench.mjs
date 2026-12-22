/* Design: A bench for the team ratings. It follows the total and the margin of all stored games with several settings at the same time, alone and
   together (their average; the one that was nearest in this competition so far; all of them weighed by how near they were so far), and prints how far
   each was from the results. It only reads. CF_TOKEN=... CF_ACC=... node tools/ratings-bench.mjs */
import fs from "fs"; import { Worker, isMainThread, parentPort, workerData } from "worker_threads"; import { fileURLToPath } from "url";
import { openStore } from "./r2-store.mjs"; import { SS_PREFIX } from "./season-store.mjs"; import { LATER_FROM } from "./backtest-core.mjs"; import { prepare, track, RATING, MARGIN, TOTAL } from "./ratings-core.mjs";
const text = (c) => c.spread + "/" + c.fade + "/" + c.keep, try2 = (stat, list) => list.map(([spread, fade, keep]) => Object.assign({}, RATING[stat][0], { spread, fade, keep }));
/* the ways in use come first, then the ones to try */
export const ALONE = [[...RATING[TOTAL], ...try2(TOTAL, [[0.3, 600, 0.9], [0.12, 1200, 0.95]])], [...RATING[MARGIN], ...try2(MARGIN, [[1, 2400, 0.95], [0.7, 1600, 0.9]])]];
export const GROUPS = [RATING[TOTAL].map((_, i) => i), RATING[MARGIN].map((_, i) => i)];
export const WAYS = [TOTAL, MARGIN].map((s) => [...ALONE[s].map(text), "average", "nearest so far", "weighed", "weighed, forgets"]);
export function bench(file) {
  const P = prepare(file), n = P.team.size, count = new Int32Array(n), T = ALONE.map((l, s) => l.map((c) => track(n, s, c))), miss = GROUPS.map((l) => l.map(() => 0)), late = GROUPS.map((l) => l.map(() => 0)), out = [{}, {}]; let known = 0;
  const together = (s, y) => {
    const G = GROUPS[s], v = G.map((i) => y[i]), low = Math.min(...miss[s]), best = v[miss[s].indexOf(low)], luck = T[s][G[0]].luck || 1, mix = (m) => { const l = Math.min(...m), w = m.map((x) => Math.exp(-(x - l) / 2 / luck)); return w.reduce((a, x, i) => a + x * v[i], 0) / w.reduce((a, x) => a + x, 0); };
    return [...y, v.reduce((a, x) => a + x, 0) / v.length, best, mix(miss[s]), mix(late[s])];
  };
  for (const g of P.rows) {
    for (; known < P.rows.length && P.rows[known].t + P.wait <= g.t; known++) { const x = P.rows[known], use = Math.min(count[x.a], count[x.b]) >= 5; for (const s of [TOTAL, MARGIN]) { if (use) GROUPS[s].forEach((i, j) => { const S = T[s][i], sd = 3 * Math.sqrt(S.luck), e = Math.max(-sd, Math.min(sd, x.y[s] - S.before(x).y)); miss[s][j] += e * e; late[s][j] = late[s][j] * 0.998 + e * e; }); T[s].forEach((S) => S.learn(x)); } count[x.a]++; count[x.b]++; }
    if (Math.min(count[g.a], count[g.b]) < 10) continue; const key = g.t >= LATER_FROM ? "since" : "before";
    for (const s of [TOTAL, MARGIN]) { const c = out[s][key] || (out[s][key] = { n: 0, w: WAYS[s].map(() => [0, 0]), z: [0, 0, 0, 0] }); c.n++; together(s, T[s].map((S) => S.before(g).y)).forEach((y, i) => { const e = g.y[s] - y; c.w[i][0] += Math.abs(e); c.w[i][1] += e * e; if (WAYS[s][i] === "weighed") { const d = y - T[s][0].base; c.z[0] += d; c.z[1] += d * d; c.z[2] += d * e; c.z[3] += e; } }); }
  }
  return { ut: file.ut, out };
}
if (!isMainThread && workerData && workerData.bench) { const store = openStore(); for (const ut of workerData.bench) parentPort.postMessage(bench(await store.json(SS_PREFIX + "ut/" + ut + ".json.gz"))); }
async function run() {
  const store = openStore(), index = await store.json(SS_PREFIX + "index.json"), list = Object.entries(index.leagues).filter((x) => x[1].games >= 30).sort((x, y) => y[1].games - x[1].games).map((x) => x[0]), N = 4, group = { 648: "NCAA men", 21384: "NCAA women", 132: "NBA" }, sum = [{}, {}];
  await Promise.all(Array.from({ length: N }, (_, i) => new Promise((done, stop) => { const t = new Worker(fileURLToPath(import.meta.url), { workerData: { bench: list.filter((_x, k) => k % N === i) } }); t.on("error", stop); t.on("exit", (c) => (c ? stop(new Error("a thread stopped")) : done()));
    t.on("message", (m) => { for (const s of [TOTAL, MARGIN]) for (const g of ["all", group[m.ut] || "others"]) for (const k of Object.keys(m.out[s])) { const o = m.out[s][k], c = (sum[s][g] = sum[s][g] || {})[k] || (sum[s][g][k] = { n: 0, w: WAYS[s].map(() => [0, 0]), z: [0, 0, 0, 0] }); c.n += o.n; o.z.forEach((x, y) => { c.z[y] += x; }); o.w.forEach((v, j) => v.forEach((x, y) => { c.w[j][y] += x; })); } }); })));
  for (const s of [TOTAL, MARGIN]) {
    const col = ["all", ...Object.values(group), "others"].filter((g) => sum[s][g]).flatMap((g) => ["before", "since"].filter((k) => sum[s][g][k]).map((k) => [g + " " + k, sum[s][g][k]])); console.log("\n" + (s === TOTAL ? "TOTAL" : "MARGIN") + ": average miss and squared miss, " + col.map((c) => c[0] + " (" + c[1].n + ")").join(", "));
    console.log("  weighed: left over (result less rating) and what a point of difference was worth: " + col.map((c) => { const n = c[1].n, [d, dd, de, e] = c[1].z; return (e / n).toFixed(3) + " " + (1 + (de - d * e / n) / (dd - d * d / n)).toFixed(3); }).join(" | "));
    WAYS[s].map((w, i) => [w, i]).sort((x, y) => (x[1] >= ALONE[s].length) - (y[1] >= ALONE[s].length) || col[0][1].w[x[1]][0] - col[0][1].w[y[1]][0]).forEach(([w, i]) => console.log("  " + w.padEnd(18) + col.map((c) => (c[1].w[i][0] / c[1].n).toFixed(3) + " " + (c[1].w[i][1] / c[1].n).toFixed(2)).join(" | ")));
  }
}
if (isMainThread && process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) run().catch((e) => { console.log("::error::Bench: " + (e && e.stack || e)); process.exit(1); });
