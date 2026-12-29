/* Design: Backtest on past seasons. --fill reads and stores the past seasons (tools/season-store.mjs), --replay plays every stored game again the way the
   app would have seen it that day (tools/backtest-core.mjs) and stores what every setting would have done. It asks the source and the storage directly,
   so it uses none of the Worker's daily requests.
   CF_TOKEN=... CF_ACC=... node tools/backtest-job.mjs --fill --replay [--write] [--max=<competitions>] */
import fs from "fs"; import { Worker, isMainThread, parentPort, workerData } from "worker_threads"; import { fileURLToPath, pathToFileURL } from "url"; import { createRequire } from "module"; const require = createRequire(import.meta.url), E = require("../shared/bb-evidence-engine.js");
import { createHash } from "crypto"; import { openStore } from "./r2-store.mjs"; import { SS_PREFIX, SINCE, source, fill } from "./season-store.mjs"; import { bbsBlocked } from "../worker/bb-snapshot.js";
/* LOCKED NOTE #695: fixed for good, do not review or change. See LOCKED-NOTES.md. */
import { appRules, replay, under, linkSaved, readCells, newCells, addCells, resultOf, MARKETS, SETTINGS, LIVE } from "./backtest-core.mjs";
import { gaps, NOT_PLAYED } from "./backtest-core.mjs";
const arg = (n, none) => { const a = process.argv.find((x) => x.startsWith("--" + n + "=")); return a ? a.slice(n.length + 3) : none; }, WRITE = process.argv.includes("--write");

/* the app's own league list: competition -> its league names and the seasons written there; the college leagues have another source in the app */
export function appLeagues(html) {
  const a = html.indexOf("const SR_LEAGUES = {"), b = html.indexOf("\n};", a), text = html.slice(a, b), out = new Map(), add = (ut, key, sids) => { const x = out.get(ut) || { keys: [], sids: [] }; if (!x.keys.includes(key)) x.keys.push(key); for (const s of sids) if (!x.sids.includes(s)) x.sids.push(s); out.set(ut, x); };
  for (const m of text.matchAll(/\n([a-z0-9_]+): \{\s*ut: \[([^\]]*)\],\s*sids: \[([^\]]*)\]/g)) for (const ut of m[2].split(",").map(Number).filter(Boolean)) add(ut, m[1], m[3].split(",").map(Number).filter(Boolean));
  if (out.size < 200) throw new Error("the app's league list was not found"); add(648, "ncaa", []); add(21384, "ncaaw", []); return out;
}
/* every competition played on one day, with its running season */
async function onDay(ask, day, into) {
  const d = await ask("sport_matches/2/" + day + "/1"); let n = 0;
  /* LOCKED NOTE #831: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  for (const c of (d && d.data && d.data.sport && d.data.sport.realcategories) || []) for (const t of ((c && c.tournaments) || []).filter(Boolean)) {
    if (bbsBlocked(c.name, t.name)) continue; const ut = Number(t._utid), m = (t.matches || [])[0], sid = t.seasonid != null ? t.seasonid : m && m._seasonid; if (!ut || !sid) continue; n++;
    const x = into.get(ut) || { keys: [], sids: [] }; x.country = x.country || String(c.name || ""); x.title = x.title || String(t.name || ""); if (!x.sids.includes(Number(sid))) x.sids.push(Number(sid)); into.set(ut, x);
  }
  return n;
}
async function runFill() {
  const max = Number(arg("max", 0) || 0) || 1e9, minutes = Number(arg("minutes", 40)); if (!(max > 0) || !(minutes > 0)) throw new Error("--max and --minutes must be numbers above 0");
  const now = Date.now(), store = openStore(), src = source(), index = (await store.json(SS_PREFIX + "index.json")) || { v: 1, at: 0, leagues: {} }, all = appLeagues(html());
  /* the day lists name the running season of every competition; the first time half a year is looked at, later only the days since the last run,
     and always the coming week, so a new season is known before its first game */
  const back = index.at ? Math.min(180, Math.ceil((now - index.at) / 864e5) + 1) : 180, days = []; for (let d = 1; d <= back; d += back > 14 ? (d % 7 < 3 ? 1 : 3) : 1) days.push(new Date(now - d * 864e5).toISOString().slice(0, 10)); for (let d = 0; d <= 7; d++) days.push(new Date(now + d * 864e5).toISOString().slice(0, 10));
  for (let i = 0; i < days.length; i += 3) await Promise.all(days.slice(i, i + 3).map((d) => onDay(src.ask, d, all)));
  console.log("Competitions: " + all.size + " (" + days.length + " day lists read); stored so far: " + Object.keys(index.leagues).length);
  const whole = [...all].sort((x, y) => (index.leagues[x[0]] ? 1 : 0) - (index.leagues[y[0]] ? 1 : 0) || x[0] - y[0]).filter(([ut, x]) => { const n = index.leagues[ut]; return !n || !n.older || x.sids.some((s) => !(n.seasons[s] && n.seasons[s].done)) || Object.values(n.seasons).some((s) => !s.done); }), order = whole.slice(0, max);
  let filled = 0, empty = 0, games = 0, stop = null; const late = now + minutes * 60e3, queue = order.slice();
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
  await Promise.all([work(), work(), work()]); const was = index.at, dead = src.count.silent >= 5 && src.count.silent * 6 > src.count.asked; /* most questions stayed without an answer: the days are asked again next time */ index.at = dead || queue.length || order.length < whole.length ? was : now; if (WRITE && !stop) await store.save(SS_PREFIX + "index.json", index); else if (WRITE) await store.save(SS_PREFIX + "index.json", Object.assign(index, { at: 0 }));
  const L = Object.values(index.leagues), S = L.flatMap((l) => Object.values(l.seasons)), left = queue.length;
  console.log("Asked the source " + src.count.asked + " times (" + (src.count.bytes / 1e6).toFixed(0) + " MB), no answer " + src.count.failed + ", refused " + src.count.refused + ". " + (WRITE ? "Stored " : "Would store ") + filled + " competitions with " + games + " games, " + empty + " without a finished game, " + left + " left for the next run.");
  console.log("Now stored: " + L.length + " competitions, " + S.length + " seasons (" + S.filter((s) => s.done).length + " finished), " + L.reduce((a, l) => a + l.games, 0) + " games since " + new Date(SINCE * 1000).toISOString().slice(0, 10) + ".");
  for (const [ut, l] of Object.entries(index.leagues).sort((x, y) => y[1].games - x[1].games).slice(0, 40)) console.log("  " + l.games + " games: " + (l.country ? l.country + ", " : "") + l.name + " (" + ut + "), " + Object.values(l.seasons).map((s) => (/(\d\d(\d\d)?([/-]\d\d(\d\d)?)?)\s*$/.exec(s.name) || [])[1] + ":" + s.games + "/" + s.listed).join(" "));
  /* LOCKED NOTE #424: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  if (stop) throw new Error(stop); if (dead) throw new Error("the source did not answer: " + src.count.silent + " questions");
}
/* facts beside the formula: [count, sum, sum of squares] by name */
const note = (o, k, v) => { if (!isFinite(v)) return; const x = o[k] || (o[k] = [0, 0, 0]); x[0]++; x[1] += v; x[2] += v * v; }, join = (to, from) => { for (const k of Object.keys(from)) { const x = to[k] || (to[k] = [0, 0, 0]); from[k].forEach((v, i) => { x[i] += v; }); } return to; };
const read = (x) => { if (!x) return null; const [n, a, b] = x, mean = a / n; return [r3(mean), r3(Math.sqrt(Math.max(0, b / n - mean * mean) / n)), n]; }, tell = (x) => { const y = read(x); return y ? y[0] + " +-" + y[1] + " (" + y[2] + ")" : "NaN"; };
export function factsOf(o, t) {
  const { g, live, rest, level, real } = t, neutral = g[8] & 1, reg = [g[4], g[5]].map((v) => v.reduce((x, y) => x + y, 0)), block = t.block ? "later" : "earlier", now = Math.abs(real[0] - live.A - live.B), tired = t.game.form.ft.x || [0, 0];
  note(o, "total with overtime less formula", real[0] - live.A - live.B); note(o, "total without overtime less formula", reg[0] + reg[1] - live.A - live.B); note(o, "share of games with overtime", g[8] & 2 ? 1 : 0);
  note(o, neutral ? "neutral ground: margin less formula" : "home side: margin less formula", real[3] - live.A + live.B);
  /* a team's points in regular time against the formula without its points for rest */
  rest.forEach((r, i) => note(o, "rest " + (r <= 0 ? "0" : r >= 4 ? "4 or more" : r) + ": team's points less formula", reg[i] - (i ? live.B : live.A) + tired[i]));
  /* what much simpler numbers would have missed */
  note(o, "miss of the formula, " + block, now); if (level.n >= 80) note(o, "miss of the league average, " + block, Math.abs(real[0] - 2 * level.sum[0] / level.n));
  const [a, b] = [t.A, t.B].map((L) => L.filter((x) => x.sid === t.season)), mean = (L, k) => L.reduce((x, y) => x + y[k][0], 0) / L.length;
  if (a.length >= 10 && b.length >= 10) { note(o, "both teams 10 games into the season: miss of the season average, " + block, Math.abs(real[0] - (mean(a, "s") + mean(a, "a") + mean(b, "s") + mean(b, "a")) / 2)); note(o, "both teams 10 games into the season: miss of the formula, " + block, now); } else note(o, "last season's games still among the last ten: miss of the formula", now);
}
const html = () => fs.readFileSync(new URL("../index.html", import.meta.url), "utf8"), userKey = () => "evidence/v1/" + require("./evidence-job.js").engineUser() + "/";
if (!isMainThread && workerData && workerData.replay) {
  const store = openStore(), rules = appRules(html());
  for (const ut of workerData.replay) try { const file = await store.json(SS_PREFIX + "ut/" + ut + ".json.gz"), facts = {}, mark = createHash("sha256").update(JSON.stringify(file.games)).digest("hex"), r = replay(file, rules, (t) => factsOf(facts, t), SETTINGS.concat(workerData.older)); parentPort.postMessage({ ut, keys: file.keys || [], r, facts, mark }); } catch (e) { parentPort.postMessage({ ut, why: String(e && e.message || e) }); }
}

const cfgText = (c) => "g " + c.g + ", own attack " + c.wOff + ", head-to-head " + c.hCap + ", newer games " + (c.lam || 0) + ", last " + c.window, r3 = (x) => Math.round(x * 1000) / 1000, sig = (x) => (x && x.d !== null ? r3(x.d) + " +-" + r3(x.se) : "NaN");
async function runReplay() {
  const at = Date.now(), store = openStore(), index = await store.json(SS_PREFIX + "index.json"); if (!index) throw new Error("no past seasons are stored yet");
  /* settings now live or on trial that were proven under an older formula are judged as well */
  const reg = await store.json(userKey() + "promotions.json"), older = []; for (const e of Object.values((reg && reg.entries) || {})) for (const x of [e.challenger, e.champion]) if (e.kind === "projection" && x && x.cfg && x.cfg.f !== 2 && !older.some((y) => E.cfgId(y) === E.cfgId(x.cfg))) older.push(x.cfg);
  const settings = SETTINGS.concat(older), S = settings.length, list = Object.entries(index.leagues).filter((x) => x[1].games >= 30).sort((x, y) => y[1].games - x[1].games).map((x) => x[0]), N = 4, all = newCells(S), facts = {}, by = {}, per = {}, own = {}, bad = []; let games = 0, early = 0, stored = 0, first = 1e12, last = 0;
  await Promise.all(Array.from({ length: N }, (_, i) => new Promise((done, stop) => {
    const w = new Worker(fileURLToPath(import.meta.url), { workerData: { replay: list.filter((_x, k) => k % N === i), older } });
    w.on("message", (m) => {
      if (m.why) { bad.push(m.ut + ": " + m.why); return; } const { r } = m; addCells(all, r.cells); games += r.judged; early += r.early; stored += r.games; if (r.judged) { first = Math.min(first, r.first); last = Math.max(last, r.last); } join(facts, m.facts); by[m.ut] = m;
      /* LOCKED NOTE #1461: fixed for good, do not review or change. See LOCKED-NOTES.md. */
      for (const k of new Set(m.keys)) { per[k] = per[k] ? addCells(per[k], r.cells) : addCells(newCells(S), r.cells); own[k] = join(own[k] || {}, m.facts); }
    });
    w.on("error", stop); w.on("exit", (c) => (c ? stop(new Error("a replay stopped")) : done()));
  })));
  if (bad.length) throw new Error("not replayed: " + bad.slice(0, 5).join(", "));
  /* LOCKED NOTE #1735: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  const looks = (await store.json(SS_PREFIX + "backtest-looks.json")) || { v: 1, n: 0, list: [] }, dataHash = createHash("sha256").update(Object.keys(by).sort().map((k) => k + ":" + by[k].mark).join("\n")).digest("hex").slice(0, 16), commit = String(process.env.GITHUB_SHA || "").slice(0, 12) || null;
  const res = resultOf(all, per, settings, { at, commit, dataHash, looks: looks.n + 1, from: first * 1000, to: last * 1000, games, stored, early, leagues: Object.values(by).filter((x) => x.r.judged).length, facts: Object.fromEntries(Object.keys(facts).sort().map((k) => [k, read(facts[k])])), leagueFacts: Object.fromEntries(Object.keys(own).sort().map((k) => [k, { home: read(own[k]["home side: margin less formula"]), tired: read(own[k]["rest 0: team's points less formula"]), rested: read(own[k]["rest 2: team's points less formula"]) }]))}), day = (t) => new Date(t).toISOString().slice(0, 10);
  if (WRITE) { await store.save(SS_PREFIX + "backtest.json.gz", res); looks.n++; looks.list.push({ at, commit, dataHash, formula: res.formula, games, summary: res.summary }); looks.list = looks.list.slice(-200); await store.save(SS_PREFIX + "backtest-looks.json", looks); }
  console.log("Replayed " + games + " past games of " + res.leagues + " competitions, " + day(res.from) + " to " + day(res.to) + ", in " + Math.round((Date.now() - at) / 1000) + " s (stored " + stored + "; " + early + " more had only 5 to 9 earlier games). " + (WRITE ? "The result is stored for the learner: " + Object.keys(res.per).length + " leagues with a result of their own." : "Nothing was stored."));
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
async function runCheck() {
  const store = openStore(), rules = appRules(html()), index = await store.json(SS_PREFIX + "index.json"), base = await store.json(userKey() + "base.json.gz");
  const saved = Object.values((base && base.batches) || {}), use = saved.filter((b) => b && b.reconstructed !== true && b.eventDateMs && b.omegaCtx && b.omegaCtx.series && b.omegaCtx.series.ft), per = {}; for (const b of use) (per[String(b.league).toLowerCase()] = per[String(b.league).toLowerCase()] || []).push(b);
  const rowsAll = E.flatten(saved.filter((b) => b && b.reconstructed !== true)), gameOf = new Map(rowsAll.filter((r) => r.game && r.game.form).map((r) => [r.eventKey, r.game])), appNumber = (b) => { const g = gameOf.get(E.eventKeyOf(b)); return g ? E.marketNumber(under(g, LIVE), null, "ft") : NaN; };
  const best = new Map();
  for (const [ut, l] of Object.entries(index.leagues)) {
    const recs = (l.keys || []).flatMap((k) => per[k] || []); if (!recs.length) continue; const file = await store.json(SS_PREFIX + "ut/" + ut + ".json.gz"); if (!file) continue;
    for (const [b, x] of linkSaved(file, rules, recs)) if (!best.has(b) || x.n > best.get(b).n) best.set(b, { n: x.n, league: String(b.league).toLowerCase(), gap: Math.abs(appNumber(b) - x.live) });
  }
  const got = [...best.values()], near = got.filter((x) => x.n >= 20), share = (n) => n + " (" + (100 * n / Math.max(1, near.length)).toFixed(1) + "%)", med = (v) => v.sort((x, y) => x - y)[Math.floor(v.length / 2)];
  console.log("Saved predictions with their last ten games: " + use.length + "; a stored past game near that time and league: " + got.length + "; recognised (at least 20 of the 40 numbers equal): " + near.length);
  console.log("  all 40 numbers equal " + share(near.filter((x) => x.n === 40).length) + ", 36 to 39 " + share(near.filter((x) => x.n >= 36 && x.n < 40).length) + ", 20 to 35 " + share(near.filter((x) => x.n < 36).length) + "; same number within half a point in " + share(near.filter((x) => x.gap <= 0.5).length) + ", typical gap " + r3(med(near.map((x) => x.gap).filter(isFinite)) || 0) + " (" + near.filter((x) => isFinite(x.gap)).length + " games with a number)");
  const lg = {}; near.forEach((x) => { const y = lg[x.league] || (lg[x.league] = [0, 0]); y[0]++; if (x.n === 40) y[1]++; }); console.log("  by league (all equal of recognised): " + Object.entries(lg).sort((x, y) => y[1][0] - x[1][0]).slice(0, 30).map(([k, v]) => k + " " + v[1] + "/" + v[0]).join(", "));
  /* an alarm when the replay no longer sees what the app saw */
  const alike = near.filter((x) => x.n === 40).length / Math.max(1, near.length); if (near.length >= 100 && alike < 0.9) throw new Error("only " + (100 * alike).toFixed(1) + "% of the saved predictions have the same last ten games as the replay");
  /* the bare formula beside the number the page gave, market by market: the rest comes from the steps that are not played again */
  /* LOCKED NOTE #1734: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  { const by = {}; for (const r of rowsAll) if (r.game && Number.isFinite(r.projection)) { const v = E.marketNumber(under(r.game, LIVE), null, r.market); if (Number.isFinite(v)) (by[r.market] = by[r.market] || []).push([v, r.projection]); } console.log("The bare formula against the page's own number (not played again: " + NOT_PLAYED.join(", ") + "):"); for (const k of Object.keys(by).sort()) { const x = gaps(by[k]); console.log("  " + k + ": " + x.n + " predictions, usual difference " + r3(x.middle) + ", nine of ten within " + r3(x.nineOfTen)); } }
  /* the app's own inputs, its finished games, and the bookmaker's line */
  /* LOCKED NOTE #397: fixed for good, do not review or change. See LOCKED-NOTES.md. */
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
  show("Your own finished games with a line, average miss:", rows); show("The same, only games of last ten full lists:", rows.filter((r) => r.seriesDepth >= 10));
}
/* each part runs even when the one before it failed: yesterday's seasons can still be played again */
const jobs = [["--fill", runFill], ["--replay", runReplay], ["--check", runCheck]].filter((x) => process.argv.includes(x[0])); let failed = 0;
/* LOCKED NOTE #2299: fixed for good, do not review or change. See LOCKED-NOTES.md. */
const direct = isMainThread && !!process.argv[1] && fs.existsSync(process.argv[1]) && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href, known = (a) => !a.startsWith("--") || ["--fill", "--replay", "--check", "--write"].includes(a) || /^--(max|minutes|ut)=/.test(a);
if (direct && (!jobs.length || !process.argv.slice(2).every(known))) { console.log("use: backtest-job.mjs --fill|--replay|--check [--write] [--max=N] [--minutes=N]"); process.exit(1); }
if (direct) { for (const j of jobs) try { await j[1](); } catch (e) { failed++; console.log("::error::Backtest " + j[0].slice(2) + ": " + (e && e.stack || e)); } if (failed) process.exit(1); }
