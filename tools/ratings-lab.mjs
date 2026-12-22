/* Design: The test bench for the team ratings. Every stored past game is predicted by the ratings (tools/ratings-core.mjs) and by the live formula from
   the same knowledge, for many ways of keeping the ratings at once. The way that is best on the seasons before July 2025 is judged on the games since.
   Reads the storage only and stores nothing.  CF_TOKEN=... CF_ACC=... node tools/ratings-lab.mjs */
import fs from "fs"; import { Worker, isMainThread, parentPort, workerData } from "worker_threads"; import { fileURLToPath } from "url";
import { openStore } from "./r2-store.mjs"; import { SS_PREFIX } from "./season-store.mjs"; import { appRules, replay, under, LIVE, LATER_FROM } from "./backtest-core.mjs"; import { RATING, TOTAL, MARGIN, prepare, track, walk } from "./ratings-core.mjs";
const r3 = (x) => Math.round(x * 1000) / 1000, half = Object.assign({}, LIVE, { g: 0.5 }), six = Object.assign({}, LIVE, { g: 0.6 });
const grid = (stat) => { const out = [RATING[stat]]; for (const fade of [100, 200, 400, 800, 1600]) for (const keep of [0.4, 0.55, 0.7, 0.85, 1]) for (const level of stat ? [0, 1e-6, 1e-5] : [0, 1e-5, 1e-4]) for (const levelNew of stat ? [0, 0.002] : [0.005, 0.03]) out.push({ spread: RATING[stat].spread, fade, keep, level, levelNew }); return out; };
const GRID = [grid(TOTAL), grid(MARGIN)], KINDS = ["league average", "formula now", "g 0.6", "g 0.5", "ratings"];

/* one competition: sums of the misses. block 0: before July 2025, 1: since */
export function bench(file, rules) {
  const P = prepare(file), game = new Map(), out = { n: [0, 0], kinds: [0, 1].map(() => [TOTAL, MARGIN].map(() => new Float64Array(KINDS.length))), grid: GRID.map((g) => [new Float64Array(g.length), new Float64Array(g.length)]), diff: [[0, 0], [0, 0]] };
  replay(file, rules, (t) => { const s = under(t.game, six), h = under(t.game, half); game.set(t.g[0], { block: t.block, real: [t.real[0], t.real[3]], f: [[2 * t.level.sum[0] / Math.max(1, t.level.n), 0], ...[t.live, s, h].map((o) => [o.A + o.B, o.A - o.B])] }); }, [LIVE]);
  walk(P, (g, T, D) => { const x = game.get(g.id); if (!x) return; out.n[x.block]++; const f = [...x.f, [T, D]]; for (const s of [TOTAL, MARGIN]) f.forEach((v, k) => { out.kinds[x.block][s][k] += Math.abs(x.real[s] - v[s]); }); const d = Math.abs(x.real[0] - T) - Math.abs(x.real[0] - x.f[1][0]); out.diff[x.block][0] += d; out.diff[x.block][1] += d * d; });
  for (const s of [TOTAL, MARGIN]) GRID[s].forEach((cfg, c) => { const K = track(P, s, cfg); let known = 0; for (const g of P.rows) { while (known < P.rows.length && P.rows[known].t + P.wait <= g.t) K.learn(P.rows[known++]); const x = game.get(g.id); if (x && K.games >= 10) out.grid[s][x.block][c] += Math.abs(x.real[s] - K.before(g).y); } });
  return out;
}
if (!isMainThread && workerData && workerData.bench) {
  const store = openStore(), rules = appRules(fs.readFileSync(new URL("../index.html", import.meta.url), "utf8"));
  for (const ut of workerData.bench) try { parentPort.postMessage({ ut, r: bench(await store.json(SS_PREFIX + "ut/" + ut + ".json.gz"), rules) }); } catch (e) { parentPort.postMessage({ ut, why: String(e && e.stack || e) }); }
}
if (isMainThread) {
  const at = Date.now(), store = openStore(), index = await store.json(SS_PREFIX + "index.json"), list = Object.entries(index.leagues).filter((x) => x[1].games >= 30).sort((x, y) => y[1].games - x[1].games).map((x) => x[0]), N = 4, by = {};
  await Promise.all(Array.from({ length: N }, (_, i) => new Promise((done, stop) => { const w = new Worker(fileURLToPath(import.meta.url), { workerData: { bench: list.filter((_x, k) => k % N === i) } }); w.on("message", (m) => { if (m.why) console.log("::error::" + m.ut + ": " + m.why); else by[m.ut] = m.r; }); w.on("error", stop); w.on("exit", (c) => (c ? stop(new Error("a thread stopped")) : done())); })));
  const L = Object.values(by), sum = (f) => L.reduce((a, r) => a + f(r), 0), n = [0, 1].map((b) => sum((r) => r.n[b])), names = ["full game", "margin"];
  console.log("Games judged: " + n[0] + " before July 2025, " + n[1] + " since; " + Math.round((Date.now() - at) / 1000) + " s");
  for (const s of [TOTAL, MARGIN]) {
    console.log(names[s] + ", average miss before | since: " + KINDS.map((k, i) => k + " " + [0, 1].map((b) => r3(sum((r) => r.kinds[b][s][i]) / n[b])).join(" | ")).join("; "));
    const score = GRID[s].map((cfg, c) => ({ cfg, a: sum((r) => r.grid[s][0][c]) / n[0], b: sum((r) => r.grid[s][1][c]) / n[1] })), order = score.slice().sort((x, y) => x.a - y.a);
    console.log("  best ways to keep the ratings on the seasons before July 2025, and since:"); for (const x of order.slice(0, 8)) console.log("    " + JSON.stringify(x.cfg) + ": " + r3(x.a) + " | " + r3(x.b)); console.log("    worst: " + JSON.stringify(order[order.length - 1].cfg) + ": " + r3(order[order.length - 1].a) + " | " + r3(order[order.length - 1].b));
    for (const k of ["fade", "keep", "level", "levelNew"]) console.log("    " + k + ": " + [...new Set(GRID[s].map((c) => c[k]))].sort((x, y) => x - y).map((v) => v + " " + r3(Math.min(...score.filter((x) => x.cfg[k] === v).map((x) => x.a)))).join(", ") + " (best before July 2025)");
  }
  console.log("ratings beside the live formula, full game: " + [0, 1].map((b) => { const m = sum((r) => r.diff[b][0]) / n[b]; return r3(m) + " +-" + r3(Math.sqrt((sum((r) => r.diff[b][1]) / n[b] - m * m) / n[b])); }).join(" before, ") + " since");
  console.log("By competition, games since July 2025, full game (formula now, g 0.5, ratings) and margin (formula now, ratings):");
  for (const [ut, r] of Object.entries(by).sort((x, y) => y[1].n[1] - x[1].n[1]).slice(0, 40)) if (r.n[1]) console.log("  " + index.leagues[ut].country + ", " + index.leagues[ut].name + ": " + r.n[1] + " games | " + [1, 3, 4].map((k) => r3(r.kinds[1][0][k] / r.n[1])).join(", ") + " | " + [1, 4].map((k) => r3(r.kinds[1][1][k] / r.n[1])).join(", "));
}
