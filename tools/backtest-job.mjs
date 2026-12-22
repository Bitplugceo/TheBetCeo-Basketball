/* Design: Backtest on past seasons. --fill reads and stores the past seasons (tools/season-store.mjs), --replay plays every stored game again the way the
   app would have seen it that day (tools/backtest-core.mjs) and stores what every setting would have done. It asks the source and the storage directly,
   so it uses none of the Worker's daily requests.
   CF_TOKEN=... CF_ACC=... node tools/backtest-job.mjs --fill --replay [--write] [--max=<competitions>] */
import fs from "fs"; import { Worker, isMainThread, parentPort, workerData } from "worker_threads"; import { fileURLToPath } from "url"; import { createRequire } from "module"; const require = createRequire(import.meta.url);
import { openStore } from "./r2-store.mjs"; import { SS_PREFIX, SINCE, source, fill } from "./season-store.mjs"; import { bbsBlocked } from "../worker/bb-snapshot.js";
import { appRules, replay, under, readCells, newCells, addCells, MARKETS, SETTINGS, LIVE, LATER_FROM } from "./backtest-core.mjs";
const arg = (n, none) => { const a = process.argv.find((x) => x.startsWith("--" + n + "=")); return a ? a.slice(n.length + 3) : none; }, WRITE = process.argv.includes("--write");

/* the app's own league list: competition -> its league names and the seasons written there; the college leagues have another source in the app */
export function appLeagues(html) {
  const a = html.indexOf("const SR_LEAGUES = {"), b = html.indexOf("\n};", a), text = html.slice(a, b), out = new Map(), add = (ut, key, sids) => { const x = out.get(ut) || { keys: [], sids: [] }; x.keys.push(key); x.sids.push(...sids); out.set(ut, x); };
  for (const m of text.matchAll(/\n([a-z0-9_]+): \{\s*ut: \[([^\]]*)\],\s*sids: \[([^\]]*)\]/g)) for (const ut of m[2].split(",").map(Number).filter(Boolean)) add(ut, m[1], m[3].split(",").map(Number).filter(Boolean));
  if (out.size < 200) throw new Error("the app's league list was not found"); add(648, "ncaa", []); add(21384, "ncaaw", []); return out;
}
/* every competition played on one day, with its running season */
async function onDay(ask, day, into) {
  const d = await ask("sport_matches/2/" + day + "/1"); let n = 0;
  for (const c of (d && d.data && d.data.sport && d.data.sport.realcategories) || []) for (const t of c.tournaments || []) {
    if (bbsBlocked(c.name, t.name)) continue; const ut = Number(t._utid), m = (t.matches || [])[0], sid = t.seasonid != null ? t.seasonid : m && m._seasonid; if (!ut || !sid) continue; n++;
    const x = into.get(ut) || { keys: [], sids: [] }; x.country = x.country || String(c.name || ""); x.title = x.title || String(t.name || ""); if (!x.sids.includes(Number(sid))) x.sids.push(Number(sid)); into.set(ut, x);
  }
  return n;
}
async function runFill() {
  const now = Date.now(), store = openStore(), src = source(), index = (await store.json(SS_PREFIX + "index.json")) || { v: 1, at: 0, leagues: {} }, all = appLeagues(html());
  /* the day lists name the running season of every competition; the first time half a year is looked at, later only the days since the last run */
  const back = index.at ? Math.min(180, Math.ceil((now - index.at) / 864e5) + 1) : 180, days = []; for (let d = 1; d <= back; d += back > 14 ? (d % 7 < 3 ? 1 : 3) : 1) days.push(new Date(now - d * 864e5).toISOString().slice(0, 10));
  for (let i = 0; i < days.length; i += 3) await Promise.all(days.slice(i, i + 3).map((d) => onDay(src.ask, d, all)));
  console.log("Competitions: " + all.size + " (" + days.length + " day lists read); stored so far: " + Object.keys(index.leagues).length);
  const max = Number(arg("max", 0)) || 1e9, order = [...all].sort((x, y) => (index.leagues[x[0]] ? 1 : 0) - (index.leagues[y[0]] ? 1 : 0) || x[0] - y[0]).filter(([ut, x]) => { const n = index.leagues[ut]; return !n || !n.older || x.sids.some((s) => !(n.seasons[s] && n.seasons[s].done)) || Object.values(n.seasons).some((s) => !s.done); }).slice(0, max);
  let filled = 0, empty = 0, games = 0, stop = null; const late = now + (Number(arg("minutes", 40)) || 40) * 60e3, queue = order.slice();
  const work = async () => {
    while (queue.length && !stop && Date.now() < late) {
      const [ut, x] = queue.shift(), key = SS_PREFIX + "ut/" + ut + ".json.gz";
      try {
        const r = await fill(src.ask, ut, x.sids, index.leagues[ut], index.leagues[ut] ? await store.json(key) : null, now); if (!r) { empty++; continue; }
        r.note.keys = x.keys; r.note.country = x.country || (index.leagues[ut] && index.leagues[ut].country) || ""; r.file.country = r.note.country; r.file.keys = x.keys;
        if (WRITE) await store.save(key, r.file); index.leagues[ut] = r.note; filled++; games += r.file.games.length;
        if (WRITE && filled % 20 === 0) await store.save(SS_PREFIX + "index.json", index);
      } catch (e) { stop = String(e && e.message || e); }
    }
  };
  await Promise.all([work(), work(), work()]); index.at = now; if (WRITE && !stop) await store.save(SS_PREFIX + "index.json", index); else if (WRITE) await store.save(SS_PREFIX + "index.json", Object.assign(index, { at: 0 }));
  const L = Object.values(index.leagues), S = L.flatMap((l) => Object.values(l.seasons)), left = queue.length;
  console.log("Asked the source " + src.count.asked + " times (" + (src.count.bytes / 1e6).toFixed(0) + " MB), no answer " + src.count.failed + ", refused " + src.count.refused + ". " + (WRITE ? "Stored " : "Would store ") + filled + " competitions with " + games + " games, " + empty + " without a finished game, " + left + " left for the next run.");
  console.log("Now stored: " + L.length + " competitions, " + S.length + " seasons (" + S.filter((s) => s.done).length + " finished), " + L.reduce((a, l) => a + l.games, 0) + " games since " + new Date(SINCE * 1000).toISOString().slice(0, 10) + ".");
  for (const [ut, l] of Object.entries(index.leagues).sort((x, y) => y[1].games - x[1].games).slice(0, 40)) console.log("  " + l.games + " games: " + (l.country ? l.country + ", " : "") + l.name + " (" + ut + "), " + Object.values(l.seasons).map((s) => (/(\d\d(\d\d)?([/-]\d\d(\d\d)?)?)\s*$/.exec(s.name) || [])[1] + ":" + s.games + "/" + s.listed).join(" "));
  if (stop) { console.log("::error::" + stop); process.exit(1); }
}
/* facts beside the formula: [count, sum, sum of squares] of a miss with its sign, by name */
const note = (o, k, v) => { if (!isFinite(v)) return; const x = o[k] || (o[k] = [0, 0, 0]); x[0]++; x[1] += v; x[2] += v * v; };
export function factsOf(o, t) {
  const live = t.live, neutral = t.g[8] & 1, off = (t.g[6] - t.g[7]) - (live.A - live.B), block = t.block ? "later" : "earlier";
  note(o, "total: real less formula", t.real[0] - live.A - live.B); if (!neutral) note(o, "home side: real margin less formula", off); else note(o, "neutral ground: real margin less formula", off);
  t.rest.forEach((r, i) => { const miss = i ? t.g[7] - live.B : t.g[6] - live.A; note(o, r === 0 ? "played the day before: real points less formula" : "rested: real points less formula", miss); });
  /* what much simpler numbers would have missed */
  note(o, "miss of the formula, " + block, Math.abs(t.real[0] - live.A - live.B)); if (t.level.n >= 80) note(o, "miss of the league average, " + block, Math.abs(t.real[0] - 2 * t.level.sum[0] / t.level.n));
  const own = (L) => L.filter((g) => g.sid === t.season), a = own(t.A), b = own(t.B), mean = (L, k) => L.reduce((x, g) => x + g[k][0], 0) / L.length; if (a.length >= 10 && b.length >= 10) { note(o, "miss of the season average, from 10 games on, " + block, Math.abs(t.real[0] - (mean(a, "s") + mean(a, "a") + mean(b, "s") + mean(b, "a")) / 2)); note(o, "miss of the formula, from 10 games on, " + block, Math.abs(t.real[0] - live.A - live.B)); }
  if (a.length < 10 || b.length < 10) note(o, "miss of the formula, last season's games still in the window", Math.abs(t.real[0] - live.A - live.B));
}
async function replayOne(store, rules, ut) { const file = await store.json(SS_PREFIX + "ut/" + ut + ".json.gz"); if (!file) return null; const facts = {}, r = replay(file, rules, (t) => factsOf(facts, t)); return { ut, r, facts }; }
const html = () => fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
if (!isMainThread && workerData && workerData.replay) { const store = openStore(), rules = appRules(html()); for (const ut of workerData.replay) { try { parentPort.postMessage(await replayOne(store, rules, ut)); } catch (e) { parentPort.postMessage({ ut, why: String(e && e.message || e) }); } } }

const cfgText = (c) => "g " + c.g + ", own attack " + c.wOff + ", head-to-head " + c.hCap + ", newer games " + (c.lam || 0) + ", last " + c.window, r3 = (x) => Math.round(x * 1000) / 1000, sig = (x) => r3(x.d) + " +-" + r3(x.se);
async function runReplay() {
  const at = Date.now(), store = openStore(), index = await store.json(SS_PREFIX + "index.json"); if (!index) throw new Error("no past seasons are stored yet");
  const list = Object.entries(index.leagues).sort((x, y) => y[1].games - x[1].games).filter((x) => x[1].games >= 30).map((x) => x[0]), N = 4, all = newCells(), facts = {}, by = {}; let judged = 0, early = 0, games = 0, first = 1e12; const bad = [];
  await Promise.all(Array.from({ length: N }, (_, i) => new Promise((done, stop) => {
    const w = new Worker(fileURLToPath(import.meta.url), { workerData: { replay: list.filter((_x, k) => k % N === i) } });
    w.on("message", (m) => { if (!m || m.why) { bad.push(m ? m.ut + ": " + m.why : "?"); return; } addCells(all, m.r.cells); judged += m.r.judged; early += m.r.early; games += m.r.games; if (m.r.first) first = Math.min(first, m.r.first); for (const k of Object.keys(m.facts)) { const x = facts[k] || (facts[k] = [0, 0, 0]); m.facts[k].forEach((v, j) => { x[j] += v; }); } by[m.ut] = { judged: m.r.judged, cells: m.r.cells, facts: m.facts }; });
    w.on("error", stop); w.on("exit", (c) => (c ? stop(new Error("a replay stopped")) : done()));
  })));
  if (bad.length) throw new Error("not replayed: " + bad.slice(0, 5).join(", "));
  console.log("Replayed " + judged + " past games of " + list.length + " competitions since " + new Date(first * 1000).toISOString().slice(0, 10) + " in " + Math.round((Date.now() - at) / 1000) + " s (stored " + games + "; " + early + " more had only 5 to 9 earlier games).");
  const before = readCells(all, [0]), later = readCells(all, [1]), both = readCells(all), nr = (m, cfg) => both[m].set.findIndex((x) => JSON.stringify(x.cfg) === JSON.stringify(cfg));
  console.log("Average miss of the live formula, and the setting that was best before " + new Date(LATER_FROM * 1000).toISOString().slice(0, 10) + ", judged on the games after it (minus = nearer):");
  for (const m of MARKETS) { if (!both[m] || !before[m] || !later[m]) continue; const c = before[m].set.reduce((a, x, i) => (x.d < before[m].set[a].d ? i : a), 0), top = later[m].set.reduce((a, x, i) => (x.d < later[m].set[a].d ? i : a), 0); console.log("  " + m + ": " + both[m].n + " games, miss " + r3(before[m].miss) + " before, " + r3(later[m].miss) + " after | chosen " + cfgText(SETTINGS[c]) + ": " + sig(before[m].set[c]) + " before, " + sig(later[m].set[c]) + " after | best after: " + cfgText(SETTINGS[top]) + " " + sig(later[m].set[top])); }
  console.log("One thing changed at a time (full game, all seasons):");
  for (const [k, vals] of [["g", [0.4, 0.5, 0.6, 0.7, 0.85, 1]], ["wOff", [0.4, 0.5, 0.6]], ["hCap", [0, 0.2, 0.35]], ["lam", [0, 0.8]], ["window", [5, 10]]]) console.log("  " + k + ": " + vals.map((v) => v + " " + sig(both.ft.set[nr("ft", Object.assign({}, LIVE, { [k]: v }))] || { d: NaN, se: NaN })).join(" | "));
  console.log("  the same with g 0.5: " + [["wOff", 0.4], ["wOff", 0.6], ["hCap", 0], ["hCap", 0.2], ["lam", 0], ["window", 5]].map(([k, v]) => k + " " + v + " " + sig(both.ft.set[nr("ft", Object.assign({}, LIVE, { g: 0.5, [k]: v }))])).join(" | "));
  console.log("Facts:"); for (const k of Object.keys(facts).sort()) { const [n, a, b] = facts[k], mean = a / n; console.log("  " + k + ": " + r3(mean) + " +-" + r3(Math.sqrt(Math.max(0, b / n - mean * mean) / n)) + " (" + n + ")"); }
  const big = Object.entries(by).sort((x, y) => y[1].judged - x[1].judged).slice(0, 45); console.log("By competition (full game; what each g changes; home side's extra points):");
  for (const [ut, x] of big) { const c = readCells(x.cells); if (!c.ft) continue; const h = x.facts["home side: real margin less formula"]; console.log("  " + index.leagues[ut].country + ", " + index.leagues[ut].name + " (" + ut + "): " + c.ft.n + " games, miss " + r3(c.ft.miss) + " | " + [0.4, 0.5, 0.6, 0.7, 0.85].map((g) => g + " " + sig(c.ft.set[nr("ft", Object.assign({}, LIVE, { g }))])).join(" | ") + (h ? " | home " + r3(h[1] / h[0]) + " +-" + r3(Math.sqrt(Math.max(0, h[2] / h[0] - (h[1] / h[0]) ** 2) / h[0])) : "")); }
}
/* Does the replay see what the app saw? The app's saved predictions stand beside the replay of the same games, and both formulas beside the bookmaker's line. Totals only. */
async function runCheck() {
  const E = require("../shared/bb-evidence-engine.js"), store = openStore(), rules = appRules(html()), index = await store.json(SS_PREFIX + "index.json"), base = await store.json("evidence/v1/" + require("./evidence-job.js").engineUser() + "/base.json.gz");
  const saved = Object.values((base && base.batches) || {}), use = saved.filter((b) => b && b.reconstructed !== true && b.eventDateMs && b.omegaCtx && b.omegaCtx.series && b.omegaCtx.series.ft), per = {}; for (const b of use) (per[String(b.league).toLowerCase()] = per[String(b.league).toLowerCase()] || []).push(b);
  const rowsAll = E.flatten(saved.filter((b) => b && b.reconstructed !== true)), gameOf = new Map(rowsAll.filter((r) => r.game && r.game.form).map((r) => [r.eventKey, r.game])), appNumber = (b) => { const g = gameOf.get(E.eventKeyOf(b)); return g ? E.marketNumber(under(g, LIVE), null, "ft") : NaN; };
  const best = new Map(), list = (L, k, p) => L.slice(0, 10).map((g) => g[k][p]), same = (x, y) => { let n = 0; for (let i = 0; i < 10; i++) if (x[i] === y[i]) n++; return n; };
  for (const [ut, l] of Object.entries(index.leagues)) {
    const recs = (l.keys || []).flatMap((k) => per[k] || []); if (!recs.length) continue; const file = await store.json(SS_PREFIX + "ut/" + ut + ".json.gz"); if (!file) continue;
    replay(file, rules, (t) => {
      for (const b of recs) {
        if (Math.abs(b.eventDateMs - t.g[1] * 1000) > 20 * 36e5) continue; const s = b.omegaCtx.series.ft; if (!s.aS || s.aS.length < 10 || !s.bS || s.bS.length < 10) continue;
        const A = [list(t.A, "s", 0), list(t.B, "a", 0), list(t.B, "s", 0), list(t.A, "a", 0)], one = same(s.aS, A[0]) + same(s.bA, A[1]) + same(s.bS, A[2]) + same(s.aA, A[3]), two = same(s.aS, A[2]) + same(s.bA, A[3]) + same(s.bS, A[0]) + same(s.aA, A[1]), n = Math.max(one, two), old = best.get(b);
        if (!old || n > old.n) best.set(b, { n, league: String(b.league).toLowerCase(), gap: Math.abs(appNumber(b) - t.live.A - t.live.B) });
      }
    }, 1);
  }
  const got = [...best.values()], near = got.filter((x) => x.n >= 20), share = (n) => n + " (" + (100 * n / Math.max(1, near.length)).toFixed(1) + "%)", med = (v) => v.sort((x, y) => x - y)[Math.floor(v.length / 2)];
  console.log("Saved predictions with their last ten games: " + use.length + "; a stored past game near that time and league: " + got.length + "; recognised (at least 20 of the 40 numbers equal): " + near.length);
  console.log("  all 40 numbers equal " + share(near.filter((x) => x.n === 40).length) + ", 36 to 39 " + share(near.filter((x) => x.n >= 36 && x.n < 40).length) + ", 20 to 35 " + share(near.filter((x) => x.n < 36).length) + "; same number within half a point in " + share(near.filter((x) => x.gap <= 0.5).length) + ", typical gap " + r3(med(near.map((x) => x.gap).filter(isFinite)) || 0) + " (" + near.filter((x) => isFinite(x.gap)).length + " games with a number)");
  const lg = {}; near.forEach((x) => { const y = lg[x.league] || (lg[x.league] = [0, 0]); y[0]++; if (x.n === 40) y[1]++; }); console.log("  by league (all equal of recognised): " + Object.entries(lg).sort((x, y) => y[1][0] - x[1][0]).slice(0, 30).map(([k, v]) => k + " " + v[1] + "/" + v[0]).join(", "));
  /* the app's own inputs, its finished games, and the bookmaker's line */
  const rows = rowsAll.filter((r) => r.observed && r.line > 0 && r.game && r.actual != null && r.quality !== "QUARANTINED"), show = (name, R) => {
    const by = {}; for (const r of R) { const half = Object.assign({}, LIVE, { g: 0.5 }), n = [LIVE, half, Object.assign({}, LIVE, { g: 0.6 })].map((c) => E.marketNumber(under(r.game, c), null, r.market)); if (!n.every(isFinite)) continue; const x = by[r.market] || (by[r.market] = { n: 0, line: 0, now: 0, half: 0, six: 0, d: 0, dd: 0 }), m = n.map((v) => Math.abs(r.actual - v)); x.n++; x.line += Math.abs(r.actual - r.line); x.now += m[0]; x.half += m[1]; x.six += m[2]; x.d += m[1] - m[0]; x.dd += (m[1] - m[0]) ** 2; }
    console.log(name); for (const k of Object.keys(by).sort()) { const x = by[k], d = x.d / x.n; console.log("  " + k + ": " + x.n + " games | the line " + r3(x.line / x.n) + " | formula now (g 1) " + r3(x.now / x.n) + " | g 0.6 " + r3(x.six / x.n) + " | g 0.5 " + r3(x.half / x.n) + " (" + r3(d) + " +-" + r3(Math.sqrt(Math.max(0, x.dd / x.n - d * d) / x.n)) + ")"); }
  };
  show("Your own finished games with a line, average miss:", rows); show("The same, only games of last ten full lists:", rows.filter((r) => r.seriesDepth >= 10));
}
const jobs = [["--fill", runFill], ["--replay", runReplay], ["--check", runCheck]].filter((x) => process.argv.includes(x[0]));
if (isMainThread && jobs.length) try { for (const j of jobs) await j[1](); } catch (e) { console.log("::error::Backtest: " + (e && e.stack || e)); process.exit(1); }
