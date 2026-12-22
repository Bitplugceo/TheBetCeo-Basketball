/* Design: The test bench for the team ratings. Every stored past game is predicted by the ratings (tools/ratings-core.mjs) and by the live formula from
   the same knowledge. What is chosen on the seasons before July 2025 is judged on the games since, and both stand beside the bookmaker's line on the
   app's own finished games. Reads the storage only and stores nothing.  CF_TOKEN=... CF_ACC=... node tools/ratings-lab.mjs */
import fs from "fs"; import { Worker, isMainThread, parentPort, workerData } from "worker_threads"; import { fileURLToPath } from "url"; import { createRequire } from "module"; const require = createRequire(import.meta.url), E = require("../shared/bb-evidence-engine.js"), JOB = require("./evidence-job.js");
import { openStore } from "./r2-store.mjs"; import { SS_PREFIX } from "./season-store.mjs"; import { appRules, replay, under, linkSaved, LIVE } from "./backtest-core.mjs"; import { RATING, TOTAL, MARGIN, prepare, track, trackAll, walk } from "./ratings-core.mjs";
const r3 = (x) => Math.round(x * 1000) / 1000, half = Object.assign({}, LIVE, { g: 0.5 }), H1 = (four) => (four ? [0, 1] : [0]);

/* small sums that can be added up over the threads */
const cell = (o, k) => o[k] || (o[k] = [0, 0, 0]), note = (o, k, v) => { if (!isFinite(v)) return; const c = cell(o, k); c[0]++; c[1] += v; c[2] += v * v; }, mean = (c) => c[1] / c[0], tell = (c) => (c ? r3(mean(c)) + " +-" + r3(Math.sqrt(Math.max(0, c[2] / c[0] - mean(c) ** 2) / c[0])) + " (" + c[0] + ")" : "-");
/* least squares over several columns: the sums, and the answer with its uncertainty */
const fit = (o, k, x, y) => { const n = x.length, s = o[k] || (o[k] = { n: 0, yy: 0, xy: Array(n).fill(0), xx: Array.from({ length: n }, () => Array(n).fill(0)) }); if (![...x, y].every(isFinite)) return; s.n++; s.yy += y * y; for (let i = 0; i < n; i++) { s.xy[i] += x[i] * y; for (let j = 0; j < n; j++) s.xx[i][j] += x[i] * x[j]; } };
const solve = (s) => { const n = s.xy.length, A = s.xx.map((r, i) => [...r, ...r.map((_, j) => (i === j ? 1 : 0))]); for (let i = 0; i < n; i++) { const p = A[i][i]; if (!(Math.abs(p) > 1e-9)) return null; for (let j = 0; j < 2 * n; j++) A[i][j] /= p; for (let r = 0; r < n; r++) if (r !== i) { const f = A[r][i]; for (let j = 0; j < 2 * n; j++) A[r][j] -= f * A[i][j]; } } const inv = A.map((r) => r.slice(n)), b = inv.map((r) => r.reduce((x, v, j) => x + v * s.xy[j], 0)), sse = s.yy - b.reduce((x, v, i) => x + v * s.xy[i], 0), v = sse / Math.max(1, s.n - n); return { b, se: inv.map((r, i) => Math.sqrt(Math.max(0, r[i] * v))), sd: Math.sqrt(v), sd0: Math.sqrt(s.yy / s.n), n: s.n }; };
const says = (s, names) => { const r = s && solve(s); return r ? names.map((x, i) => x + " " + r3(r.b[i]) + " +-" + r3(r.se[i])).join(", ") + " (" + r.n + " games, spread " + r3(r.sd0) + " -> " + r3(r.sd) + ")" : "-"; };

export function bench(file, rules) {
  const o = { m: {}, f: {} }, P = prepare(file), P1 = prepare(file, H1), game = new Map(), blk = ["before", "since"];
  replay(file, rules, (t) => { const h = under(t.game, half), n = Math.max(1, t.level.n); game.set(t.g[0], { b: blk[t.block], real: [t.real[0], t.real[3], t.real[4]], reg: t.g[4].reduce((x, y) => x + y, 0) + t.g[5].reduce((x, y) => x + y, 0), rest: t.rest, now: [t.live.A + t.live.B, t.live.A - t.live.B, t.live.a1 + t.live.b1], half: [h.A + h.B, h.A - h.B, h.a1 + h.b1], level: 2 * t.level.sum[0] / n }); }, [LIVE]);
  const full = new Map(); walk(P, (g, T, D, KT, KD) => { full.set(g.id, { T, D, seen: Math.min(KT.seen[g.a], KT.seen[g.b]), level: KT.base }); });
  const first = new Map(); { const K = track(P1, TOTAL), M = track(P1, MARGIN); let known = 0; for (const g of P1.rows) { while (known < P1.rows.length && P1.rows[known].t + P1.wait <= g.t) { K.learn(P1.rows[known]); M.learn(P1.rows[known++]); } if (K.games >= 10) first.set(g.id, { T: K.before(g).y, D: M.before(g).y, level: K.base }); } }
  const dense = new Map(); if (P.teams <= 60) { const K = trackAll(P, TOTAL), M = trackAll(P, MARGIN); let known = 0; for (const g of P.rows) { while (known < P.rows.length && P.rows[known].t + P.wait <= g.t) { K.learn(P.rows[known]); M.learn(P.rows[known++]); } if (K.games >= 10) dense.set(g.id, [K.before(g).y, M.before(g).y]); } }
  for (const g of file.games) {
    const x = game.get(g[0]), R = full.get(g[0]), F = first.get(g[0]), Z = dense.get(g[0]), miss = (k, v) => note(o.m, k, Math.abs(v)); if (!R) continue; const tot = g[6] + g[7], mar = g[6] - g[7], b = g[1] >= Date.UTC(2025, 6, 1) / 1000 ? "since" : "before";
    const s = R.seen, bin = s < 1 ? "0" : s < 3 ? "1-2" : s < 6 ? "3-5" : s < 10 ? "6-9" : s < 20 ? "10-19" : "20 or more"; miss("games behind both teams " + bin + "|total " + b, tot - R.T); miss("games behind both teams " + bin + "|margin " + b, mar - R.D);
    if (!x) continue;
    [["formula now", x.now], ["g 0.5", x.half], ["ratings", [R.T, R.D, F ? F.T : NaN]], ["halfway g 0.5 and ratings", [(x.half[0] + R.T) / 2, (x.half[1] + R.D) / 2, F ? (x.half[2] + F.T) / 2 : NaN]]].forEach(([k, v]) => { miss(k + "|total " + b, x.real[0] - v[0]); miss(k + "|margin " + b, x.real[1] - v[1]); if (F) miss(k + "|first half " + b, x.real[2] - v[2]); });
    if (Z) { miss("small leagues: simple|total " + b, x.real[0] - R.T); miss("small leagues: all together|total " + b, x.real[0] - Z[0]); miss("small leagues: simple|margin " + b, x.real[1] - R.D); miss("small leagues: all together|margin " + b, x.real[1] - Z[1]); }
    if (F) { const share = F.level / R.level * R.T; miss("first half as a share of the full game|first half " + b, x.real[2] - share); miss("first half, share and own rating halfway|first half " + b, x.real[2] - (share + F.T) / 2); }
    for (const c of [0, 0.5, 1, 1.5, 2]) miss("ratings + " + c + "|total " + b, x.real[0] - R.T - c);
    fit(o.f, "total|" + b, [1, x.half[0] - R.T], x.real[0] - R.T); fit(o.f, "margin|" + b, [1, x.half[1] - R.D], x.real[1] - R.D);
    note(o.m, "left over, regular time|" + b, x.reg - R.T); note(o.m, "left over, with overtime|" + b, x.real[0] - R.T);
    const gap = Math.abs(R.D); note(o.m, "total left over when the margin is " + (gap < 4 ? "0-4" : gap < 8 ? "4-8" : gap < 14 ? "8-14" : gap < 22 ? "14-22" : "22 or more") + "|" + b, x.reg - R.T); fit(o.f, "margin counted|" + b, [R.D], x.real[1]); fit(o.f, "total counted|" + b, [1, R.T - R.level], x.real[0] - R.level);
    const day = (r) => (r <= 0 ? "0" : r === 1 ? "1" : r === 2 ? "2" : r <= 5 ? "3-5" : "6 or more"); [0, 1].forEach((i) => { note(o.m, "rest " + day(x.rest[i]) + ": points better than the ratings|" + b, (i ? -1 : 1) * (x.real[1] - R.D)); note(o.m, "rest " + day(x.rest[i]) + ": total left over|" + b, x.reg - R.T); });
  }
  return { o, P, full, first };
}
/* the app's own finished games, beside the line */
function own(o, file, rules, recs, rowsOf, limit, B) {
  for (const [b, x] of linkSaved(file, rules, recs)) {
    if (x.n < 36) continue; const R = B.full.get(x.id), F = B.first.get(x.id); if (!R) continue; const D = x.flip ? -R.D : R.D, FD = F ? (x.flip ? -F.D : F.D) : NaN, num = { ft: R.T, team_a: (R.T + D) / 2, team_b: (R.T - D) / 2, h1: F ? F.T : NaN, h1_team_a: F ? (F.T + FD) / 2 : NaN, h1_team_b: F ? (F.T - FD) / 2 : NaN, h2: F ? R.T - F.T : NaN };
    for (const r of rowsOf.get(E.eventKeyOf(b)) || []) {
      const v = num[r.market], line = E.decisionView(r).line, need = limit[r.league + "|" + r.market]; if (!isFinite(v) || !(line > 0) || !r.game || r.quality === "QUARANTINED") continue; const f = E.marketNumber(under(r.game, LIVE), null, r.market), h = E.marketNumber(under(r.game, half), null, r.market); if (![f, h].every(isFinite)) continue;
      for (const m of [r.market, "all"]) { [["the line", line], ["formula now", f], ["g 0.5", h], ["ratings", v]].forEach(([k, n]) => { note(o.m, "own " + m + "|" + k, Math.abs(r.actual - n)); if (k !== "the line") { fit(o.f, "own " + m + "|" + k, [n - line], r.actual - line); const e = Math.abs(n - line); if (r.actual !== line) for (const [z, t] of [["at today's thresholds", need], ["from 2 points", 2], ["from 4 points", 4], ["from 6 points", 6]]) if (t > 0 && e >= t) note(o.m, "own won " + m + ", " + z + "|" + k, (n > line) === (r.actual > line) ? 1 : 0); } }); fit(o.f, "own both " + m, [f - line, v - line], r.actual - line); }
    }
  }
}
const join = (to, from) => { for (const k of Object.keys(from.m)) { const c = cell(to.m, k); from.m[k].forEach((v, i) => { c[i] += v; }); } for (const k of Object.keys(from.f)) { const a = from.f[k], s = to.f[k]; if (!s) { to.f[k] = a; continue; } s.n += a.n; s.yy += a.yy; a.xy.forEach((v, i) => { s.xy[i] += v; }); a.xx.forEach((r, i) => r.forEach((v, j) => { s.xx[i][j] += v; })); } return to; };
if (!isMainThread && workerData && workerData.bench) {
  const store = openStore(), rules = appRules(fs.readFileSync(new URL("../index.html", import.meta.url), "utf8")), base = await store.json("evidence/v1/" + JOB.engineUser() + "/base.json.gz"), saved = Object.values((base && base.batches) || {}).filter((b) => b && b.reconstructed !== true), rows = E.flatten(saved).filter((r) => r.observed && r.actual != null), rowsOf = new Map(), limit = JOB.thresholdMap(JOB.leagueThresholdTable(), rows);
  for (const r of rows) rowsOf.set(r.eventKey, (rowsOf.get(r.eventKey) || []).concat([r])); const use = saved.filter((b) => b.eventDateMs && b.omegaCtx && b.omegaCtx.series && b.omegaCtx.series.ft);
  for (const ut of workerData.bench) try { const file = await store.json(SS_PREFIX + "ut/" + ut + ".json.gz"), B = bench(file, rules), recs = use.filter((b) => (file.keys || []).includes(String(b.league).toLowerCase())); if (recs.length) own(B.o, file, rules, recs, rowsOf, limit, B); parentPort.postMessage({ ut, o: B.o }); } catch (e) { parentPort.postMessage({ ut, why: String(e && e.stack || e) }); }
}
if (isMainThread) {
  const at = Date.now(), store = openStore(), index = await store.json(SS_PREFIX + "index.json"), list = Object.entries(index.leagues).filter((x) => x[1].games >= 30).sort((x, y) => y[1].games - x[1].games).map((x) => x[0]), N = 4, all = { m: {}, f: {} };
  await Promise.all(Array.from({ length: N }, (_, i) => new Promise((done, stop) => { const w = new Worker(fileURLToPath(import.meta.url), { workerData: { bench: list.filter((_x, k) => k % N === i) } }); w.on("message", (m) => { if (m.why) console.log("::error::" + m.ut + ": " + m.why); else join(all, m.o); }); w.on("error", stop); w.on("exit", (c) => (c ? stop(new Error("a thread stopped")) : done())); })));
  console.log("Bench done in " + Math.round((Date.now() - at) / 1000) + " s");
  const group = (from) => { const g = {}; for (const k of Object.keys(from)) { const [a, b] = k.split("|"); (g[a] || (g[a] = {}))[b] = from[k]; } return g; }, G = group(all.m);
  for (const k of Object.keys(G).sort()) if (!/^own/.test(k)) console.log(k + ": " + Object.keys(G[k]).map((x) => x + " " + tell(G[k][x])).join(" | "));
  console.log("What the last ten games still add to the ratings (share of the difference):"); for (const k of ["total|before", "total|since", "margin|before", "margin|since"]) console.log("  " + k + ": " + says(all.f[k], ["constant", "share"]));
  for (const k of ["margin counted|before", "margin counted|since"]) console.log("  " + k + ": " + says(all.f[k], ["share"])); for (const k of ["total counted|before", "total counted|since"]) console.log("  " + k + ": " + says(all.f[k], ["constant", "share"]));
  console.log("The app's own finished games with a line: average miss, share of the difference to the line that was real, and picks won:");
  for (const k of Object.keys(G).filter((x) => /^own (?!won)/.test(x)).sort()) { const m = k.slice(4), n = ["the line", "formula now", "g 0.5", "ratings"]; console.log("  " + m + ": " + n.map((x) => x + " " + tell(G[k][x])).join(" | ")); console.log("    real share: " + n.slice(1).map((x) => x + " " + says(all.f["own " + m + "|" + x], [""])).join(" | ")); console.log("    both at once: " + says(all.f["own both " + m], ["formula now", "ratings"])); for (const z of ["at today's thresholds", "from 2 points", "from 4 points", "from 6 points"]) { const w = G["own won " + m + ", " + z]; if (w) console.log("    won " + z + ": " + n.slice(1).map((x) => x + " " + (w[x] ? w[x][1] + " of " + w[x][0] + " (" + r3(100 * mean(w[x])) + "%)" : "-")).join(" | ")); } }
}
