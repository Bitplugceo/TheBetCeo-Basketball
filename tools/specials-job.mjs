/* Design: The three stand-alone markets on the past seasons (tools/specials-core.mjs). First the look: how often each way of choosing wins on stored games.  CF_TOKEN=... node tools/specials-job.mjs --look */
import { Worker, isMainThread, parentPort, workerData } from "worker_threads"; import { fileURLToPath } from "url"; import { openStore } from "./r2-store.mjs"; import { SS_PREFIX } from "./season-store.mjs"; import { LATER_FROM } from "./backtest-core.mjs";
import { walk, GROUPS, groupChances, groupOf, sweep, sweepChance, wonQuarters, backed } from "./specials-core.mjs";
const add = (o, k, w, p) => { const x = o[k] || (o[k] = [0, 0, 0]); x[0]++; x[1] += w ? 1 : 0; x[2] += p; };
function look(file, o) {
  walk(file, (x) => {
    if (x.A.length < 10 || x.B.length < 10) return; const b = x.t >= LATER_FROM ? "new " : "old ", ch = groupChances(x.d, x.sd), best = ch.indexOf(Math.max(...ch)), real = groupOf(x.g[6] - x.g[7]), mg = (g) => Math.abs(g[6] - g[7]), bin = (p) => Math.min(9, Math.floor(p * 10)) * 10;
    const near = best < 2, F = backed(x.A.map((g) => groupOf(mg(g)) === best), x.B.map((g) => groupOf(mg(g)) === best), x.M.map((g) => groupOf(mg(g)) === best)).ok, S = backed(x.A.map((g) => mg(g) <= 10 === near), x.B.map((g) => mg(g) <= 10 === near), x.M.map((g) => mg(g) <= 10 === near)).ok;
    add(o, b + "margin " + bin(ch[best]) + "%", real === best, ch[best]); if (F) add(o, b + "margin exact rule " + bin(ch[best]) + "%", real === best, ch[best]); if (S) add(o, b + "margin close/clear rule " + bin(ch[best]) + "%", real === best, ch[best]); add(o, b + "margin group " + best, real === best, ch[best]);
    const [u, d] = sweepChance(x.d, x.sq), p = u + d, w = sweep(x.g[4], x.g[5]) !== 0, fav = u > d ? x.h : x.a, q4 = (g) => g[4].length === 4, sw = (g) => q4(g) && sweep(g[4], g[5]) !== 0, won = (g, t) => (g[2] === t ? wonQuarters(g[4], g[5]) : wonQuarters(g[5], g[4])), other = fav === x.h ? x.a : x.h, FA = fav === x.h ? x.A : x.B, FB = fav === x.h ? x.B : x.A, k = Math.min(9, Math.floor(p * 20)) * 5;
    add(o, b + "sweep " + k + "%", w, p); if (backed(FA.map(sw), FB.map(sw), x.M.map(sw)).ok) add(o, b + "sweep exact rule " + k + "%", w, p);
    if (backed(FA.map((g) => won(g, fav) >= 3), FB.map((g) => won(g, other) <= 1), x.M.map((g) => won(g, fav) >= 3)).ok) add(o, b + "sweep 3-of-4 rule " + k + "%", w, p);
  });
}
if (!isMainThread && workerData && workerData.look) { const store = openStore(), o = {}; for (const ut of workerData.look) { try { const f = await store.json(SS_PREFIX + "ut/" + ut + ".json.gz"); if (f && f.games.length >= 200) look(f, o); } catch (e) { parentPort.postMessage({ why: ut + ": " + String((e && e.stack) || e).slice(0, 300) }); } } parentPort.postMessage({ o }); }
if (isMainThread && process.argv.includes("--look")) {
  const store = openStore(), index = await store.json(SS_PREFIX + "index.json"), list = Object.entries(index.leagues).filter((x) => x[1].games >= 200).sort((x, y) => y[1].games - x[1].games).map((x) => x[0]), sum = {}, bad = [];
  await Promise.all([0, 1, 2, 3].map((i) => new Promise((done, stop) => { const w = new Worker(fileURLToPath(import.meta.url), { workerData: { look: list.filter((_x, k) => k % 4 === i) } }); w.on("message", (m) => { if (m.why) bad.push(m.why); else for (const [k, v] of Object.entries(m.o)) { const s = sum[k] || (sum[k] = [0, 0, 0]); v.forEach((y, j) => { s[j] += y; }); } }); w.on("error", stop); w.on("exit", (c) => (c ? stop(new Error("a thread stopped")) : done())); })));
  console.log(list.length + " competitions."); for (const k of Object.keys(sum).sort()) { const [n, w, p] = sum[k]; console.log(k + ": " + n + " games, said " + (100 * p / n).toFixed(1) + "%, came " + (100 * w / n).toFixed(1) + "%"); } bad.forEach((x) => console.log("::warning::" + x));
}
