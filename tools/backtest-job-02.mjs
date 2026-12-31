/* Split part 2 of 2 of tools/backtest-job.mjs (maximum-split pilot; behaviour unchanged). */
import { E, require } from "./backtest-job-01.mjs";
import { openStore } from "./r2-store.mjs";
import { SS_PREFIX, SINCE, source, fill } from "./season-store.mjs";
import { appRules, replay, under, linkSaved, readCells, newCells, addCells, resultOf, MARKETS, SETTINGS, LIVE } from "./backtest-core.mjs";
import { Worker, isMainThread, parentPort, workerData } from "worker_threads";
import { fileURLToPath, pathToFileURL } from "url";
import { createHash } from "crypto";
import { gaps, NOT_PLAYED } from "./backtest-core.mjs";
import fs from "fs";
import { WRITE, cfgText, html, join, r3, read, runFill, sig, tell, userKey } from "./backtest-job-01.mjs";
export async function runReplay() {
  const at = Date.now(), store = openStore(), index = await store.json(SS_PREFIX + "index.json"); if (!index) throw new Error("no past seasons are stored yet");
  /* settings now live or on trial that were proven under an older formula are judged as well */
  const reg = await store.json(userKey() + "promotions.json"), older = []; for (const e of Object.values((reg && reg.entries) || {})) for (const x of [e.challenger, e.champion]) if (e.kind === "projection" && x && x.cfg && x.cfg.f !== 2 && !older.some((y) => E.cfgId(y) === E.cfgId(x.cfg))) older.push(x.cfg);
  const settings = SETTINGS.concat(older), S = settings.length, list = Object.entries(index.leagues).filter((x) => x[1].games >= 30).sort((x, y) => y[1].games - x[1].games).map((x) => x[0]), N = 4, all = newCells(S), facts = {}, by = {}, per = {}, own = {}, bad = []; let games = 0, stored = 0, first = 1e12, last = 0;
  await Promise.all(Array.from({ length: N }, (_, i) => new Promise((done, stop) => {
    const w = new Worker(fileURLToPath(import.meta.url), { workerData: { replay: list.filter((_x, k) => k % N === i), older } });
    w.on("message", (m) => {
      if (m.why) { bad.push(m.ut + ": " + m.why); return; } const { r } = m; addCells(all, r.cells); games += r.judged; stored += r.games; if (r.judged) { first = Math.min(first, r.first); last = Math.max(last, r.last); } join(facts, m.facts); by[m.ut] = m;
      for (const k of new Set(m.keys)) { per[k] = per[k] ? addCells(per[k], r.cells) : addCells(newCells(S), r.cells); own[k] = join(own[k] || {}, m.facts); }
    });
    w.on("error", stop); w.on("exit", (c) => (c ? stop(new Error("a replay stopped")) : done()));
  })));
  if (bad.length) throw new Error("not replayed: " + bad.slice(0, 5).join(", "));
  const looks = (await store.json(SS_PREFIX + "backtest-looks.json")) || { v: 1, n: 0, list: [] }, dataHash = createHash("sha256").update(Object.keys(by).sort().map((k) => k + ":" + by[k].mark).join("\n")).digest("hex").slice(0, 16), commit = String(process.env.GITHUB_SHA || "").slice(0, 12) || null;
  const res = resultOf(all, per, settings, { at, commit, dataHash, looks: looks.n + 1, from: first * 1000, to: last * 1000, games, stored, leagues: Object.values(by).filter((x) => x.r.judged).length, facts: Object.fromEntries(Object.keys(facts).sort().map((k) => [k, read(facts[k])])), leagueFacts: Object.fromEntries(Object.keys(own).sort().map((k) => [k, { home: read(own[k]["home side: margin less formula"]), tired: read(own[k]["rest 0: team's points less formula"]), rested: read(own[k]["rest 2: team's points less formula"]) }]))}), day = (t) => new Date(t).toISOString().slice(0, 10);
  if (WRITE) { await store.save(SS_PREFIX + "backtest.json.gz", res); looks.n++; looks.list.push({ at, commit, dataHash, formula: res.formula, games, summary: res.summary }); looks.list = looks.list.slice(-200); await store.save(SS_PREFIX + "backtest-looks.json", looks); }
  console.log("Replayed " + games + " past games of " + res.leagues + " competitions, " + day(res.from) + " to " + day(res.to) + ", in " + Math.round((Date.now() - at) / 1000) + " s (stored " + stored + "). " + (WRITE ? "The result is stored for the learner: " + Object.keys(res.per).length + " leagues with a result of their own." : "Nothing was stored."));
  console.log("Average miss of the live formula " + res.formula + "; the setting that was best on the seasons before " + day(res.laterFrom) + ", and what it did on the games since (minus = nearer):");
  for (const m of Object.keys(res.summary)) { const x = res.summary[m]; console.log("  " + m + ": " + x.n + " games, miss " + x.miss + " | " + cfgText(x.cfg) + ": " + x.d1 + " +-" + x.se1 + " before, " + x.d2 + " +-" + x.se2 + " since (" + x.n2 + " games, miss " + x.miss2 + ")"); }
  const T = readCells(all, [0, 1], settings), nr = (cfg) => settings.findIndex((x) => E.cfgId(x) === E.cfgId(cfg)), at_ = (m, x) => sig(T[m] && T[m].set[nr(Object.assign({}, LIVE, x))]);
  console.log("How much of a team's distance from the league average counts (g; 0.6 is live since 22 Dec, 1 was live from 16 Dec, 0.5 before):"); for (const m of MARKETS) if (T[m]) console.log("  " + m + ": " + [0.4, 0.5, 0.7, 0.85, 1].map((g) => g + " " + at_(m, { g })).join(" | "));
  console.log("One more thing changed in the live formula (full game): " + [["wOff", 0.4], ["wOff", 0.6], ["hCap", 0], ["hCap", 0.2], ["lam", 0], ["window", 5]].map(([k, v]) => k + " " + v + " " + at_("ft", { [k]: v })).join(" | "));
  for (const c of older) console.log("On trial, proven under an older formula, " + E.cfgId(c) + ": " + ["ft", "h1", "h1_team_a", "h1_team_b"].map((m) => m + " " + sig(T[m] && T[m].set[nr(c)])).join(" | "));
  console.log("Facts:"); for (const k of Object.keys(res.facts)) console.log("  " + k + ": " + tell(facts[k]));
  console.log("By competition (full game; what each g changes; home side; day after a game, two days' rest):");
  for (const [ut, x] of Object.entries(by).sort((x, y) => y[1].r.judged - x[1].r.judged).slice(0, 45)) { const c = readCells(x.r.cells, [0, 1], settings); if (c.ft) console.log("  " + index.leagues[ut].country + ", " + index.leagues[ut].name + " (" + ut + "): " + c.ft.n + " games, miss " + r3(c.ft.miss) + " | " + [0.4, 0.5, 0.7, 0.85, 1].map((g) => g + " " + sig(c.ft.set[nr(Object.assign({}, LIVE, { g }))])).join(" | ") + " | home " + tell(x.facts["home side: margin less formula"]) + " | " + tell(x.facts["rest 0: team's points less formula"]) + ", " + tell(x.facts["rest 2: team's points less formula"])); }
}
/* Does the replay see what the app saw? The app's saved predictions stand beside the replay of the same games, and both formulas beside the bookmaker's line. Totals only. */
export async function runCheck() {
  const store = openStore(), rules = appRules(html()), index = await store.json(SS_PREFIX + "index.json"), base = await store.json(userKey() + "base.json.gz");
  const saved = Object.values((base && base.batches) || {}), use = saved.filter((b) => b && b.reconstructed !== true && b.eventDateMs && b.omegaCtx && b.omegaCtx.series && b.omegaCtx.series.ft), per = {}; for (const b of use) (per[String(b.league).toLowerCase()] = per[String(b.league).toLowerCase()] || []).push(b);
  const rowsAll = E.flatten(saved.filter((b) => b && b.reconstructed !== true)), gameOf = new Map(rowsAll.filter((r) => r.game && r.game.form).map((r) => [r.eventKey, r.game])), appNumber = (b) => { const g = gameOf.get(E.eventKeyOf(b)); return g ? E.marketNumber(under(g, LIVE), null, "ft") : NaN; };
  const best = new Map();
  for (const [ut, l] of Object.entries(index.leagues)) {
    const recs = (l.keys || []).flatMap((k) => per[k] || []); if (!recs.length) continue; const file = await store.json(SS_PREFIX + "ut/" + ut + ".json.gz"); if (!file) continue;
    for (const [b, x] of linkSaved(file, rules, recs)) if (!best.has(b) || x.n > best.get(b).n) best.set(b, { n: x.n, league: String(b.league).toLowerCase(), gap: Math.abs(appNumber(b) - x.live) });
  }
  const got = [...best.values()], near = got.filter((x) => x.n >= 10), share = (n) => n + " (" + (100 * n / Math.max(1, near.length)).toFixed(1) + "%)", med = (v) => v.sort((x, y) => x - y)[Math.floor(v.length / 2)];
  console.log("Saved predictions with their last five games: " + use.length + "; a stored past game near that time and league: " + got.length + "; recognised (at least 10 of the 20 numbers equal): " + near.length);
  console.log("  all 20 numbers equal " + share(near.filter((x) => x.n === 20).length) + ", 18 to 19 " + share(near.filter((x) => x.n >= 18 && x.n < 20).length) + ", 10 to 17 " + share(near.filter((x) => x.n < 18).length) + "; same number within half a point in " + share(near.filter((x) => x.gap <= 0.5).length) + ", typical gap " + r3(med(near.map((x) => x.gap).filter(isFinite)) || 0) + " (" + near.filter((x) => isFinite(x.gap)).length + " games with a number)");
  const lg = {}; near.forEach((x) => { const y = lg[x.league] || (lg[x.league] = [0, 0]); y[0]++; if (x.n === 20) y[1]++; }); console.log("  by league (all equal of recognised): " + Object.entries(lg).sort((x, y) => y[1][0] - x[1][0]).slice(0, 30).map(([k, v]) => k + " " + v[1] + "/" + v[0]).join(", "));
  /* an alarm when the replay no longer sees what the app saw */
  const alike = near.filter((x) => x.n === 20).length / Math.max(1, near.length); if (near.length >= 100 && alike < 0.9) throw new Error("only " + (100 * alike).toFixed(1) + "% of the saved predictions have the same last five games as the replay");
  /* the bare formula beside the number the page gave, market by market: the rest comes from the steps that are not played again */
  { const by = {}; for (const r of rowsAll) if (r.game && Number.isFinite(r.projection)) { const v = E.marketNumber(under(r.game, LIVE), null, r.market); if (Number.isFinite(v)) (by[r.market] = by[r.market] || []).push([v, r.projection]); } console.log("The bare formula against the page's own number (not played again: " + NOT_PLAYED.join(", ") + "):"); for (const k of Object.keys(by).sort()) { const x = gaps(by[k]); console.log("  " + k + ": " + x.n + " predictions, usual difference " + r3(x.middle) + ", nine of ten within " + r3(x.nineOfTen)); } }
  /* the app's own inputs, its finished games, and the bookmaker's line */
  const rows = rowsAll.filter((r) => r.observed && (r.market === "handicap" ? Number.isFinite(r.line) : r.line > 0) && r.game && r.actual != null && r.quality !== "QUARANTINED"), show = (name, R) => {
    const by = {}; for (const r of R) { const half = Object.assign({}, LIVE, { g: 0.5 }), n = [LIVE, half, Object.assign({}, LIVE, { g: 1 })].map((c) => E.marketNumber(under(r.game, c), null, r.market)); if (!n.every(isFinite)) continue; const x = by[r.market] || (by[r.market] = { n: 0, line: 0, now: 0, half: 0, whole: 0, d: 0, dd: 0 }), m = n.map((v) => Math.abs(r.actual - v)); x.n++; x.line += Math.abs(r.actual - (r.market === "handicap" ? -r.line : r.line)); x.now += m[0]; x.half += m[1]; x.whole += m[2]; x.d += m[1] - m[0]; x.dd += (m[1] - m[0]) ** 2; }
    console.log(name); for (const k of Object.keys(by).sort()) { const x = by[k], d = x.d / x.n; console.log("  " + k + ": " + x.n + " games | the line " + r3(x.line / x.n) + " | formula now (g 0.6) " + r3(x.now / x.n) + " | g 1 " + r3(x.whole / x.n) + " | g 0.5 " + r3(x.half / x.n) + " (" + r3(d) + " +-" + r3(Math.sqrt(Math.max(0, x.dd / x.n - d * d) / x.n)) + ")"); }
  };
  /* the picks each strength would have made on those games: at the bookmaker's main line and today's threshold of the league */
  const JOB = require("./evidence-job.js"), limit = JOB.thresholdMap(JOB.leagueThresholdTable(), rowsAll), kinds = [["g 0.6 (now)", LIVE], ["g 1 (16 to 22 Dec)", Object.assign({}, LIVE, { g: 1 })], ["g 0.5 (until 16 Dec)", Object.assign({}, LIVE, { g: 0.5 })]], score = {};
  for (const r of rows) {
    if (!E.TOTAL_MARKETS.includes(r.market)) continue; const line = E.decisionView(r).line, need = limit[r.league + "|" + r.market], n = kinds.map((k) => E.marketNumber(under(r.game, k[1]), null, r.market)); if (!(line > 0) || !(need > 0) || !n.every(isFinite)) continue;
    n.forEach((v, i) => { for (const m of [r.market, "all markets"]) { const x = (score[m] = score[m] || kinds.map(() => ({ n: 0, w: 0, l: 0 })))[i]; x.n++; if (Math.abs(v - line) >= need && r.actual !== line) x[(v > line) === (r.actual > line) ? "w" : "l"]++; } });
  }
  console.log("Picks each strength would have made on these games (main line, today's thresholds): won of made");
  for (const m of Object.keys(score).sort()) console.log("  " + m + ": " + score[m][0].n + " lines | " + score[m].map((x, i) => kinds[i][0] + " " + x.w + " of " + (x.w + x.l) + (x.w + x.l ? " (" + (100 * x.w / (x.w + x.l)).toFixed(1) + "%)" : "")).join(" | "));
  show("Your own finished games with a line, average miss:", rows); show("The same, only games of last five full lists:", rows.filter((r) => r.seriesDepth >= 10));
}
/* each part runs even when the one before it failed: yesterday's seasons can still be played again */
export const jobs = [["--fill", runFill], ["--replay", runReplay], ["--check", runCheck]].filter((x) => process.argv.includes(x[0])); let failed = 0;
export const direct = isMainThread && !!process.argv[1] && fs.existsSync(process.argv[1]) && [import.meta.url, import.meta.url.replace(/-02(\.mjs)$/, "$1")].includes(pathToFileURL(fs.realpathSync(process.argv[1])).href), known = (a) => !a.startsWith("--") || ["--fill", "--replay", "--check", "--write"].includes(a) || /^--(max|minutes|ut)=/.test(a);
if (direct && (!jobs.length || !process.argv.slice(2).every(known))) { console.log("use: backtest-job.mjs --fill|--replay|--check [--write] [--max=N] [--minutes=N]"); process.exit(1); }
if (direct) { for (const j of jobs) try { await j[1](); } catch (e) { failed++; console.log("::error::Backtest " + j[0].slice(2) + ": " + (e && e.stack || e)); } if (failed) process.exit(1); }
