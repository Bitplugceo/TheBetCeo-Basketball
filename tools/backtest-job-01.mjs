/* Split part 1 of 2 of tools/backtest-job.mjs (maximum-split pilot; behaviour unchanged). */
import { createRequire } from "module"; export const require = createRequire(import.meta.url); export const E = require("../shared/bb-evidence-engine.js");
import { bbsBlocked } from "../worker/bb-snapshot.js";
import { openStore } from "./r2-store.mjs";
import { SS_PREFIX, SINCE, source, fill } from "./season-store.mjs";
import fs from "fs";
import { Worker, isMainThread, parentPort, workerData } from "worker_threads";
import { appRules, replay, under, linkSaved, readCells, newCells, addCells, resultOf, MARKETS, SETTINGS, LIVE } from "./backtest-core.mjs";
import { createHash } from "crypto";
/* Design: Backtest on past seasons. --fill reads and stores the past seasons (tools/season-store.mjs), --replay plays every stored game again the way the
   app would have seen it that day (tools/backtest-core.mjs) and stores what every setting would have done. It asks the source and the storage directly,
   so it uses none of the Worker's daily requests.
   CF_TOKEN=... CF_ACC=... node tools/backtest-job.mjs --fill --replay [--write] [--max=<competitions>] */
export const arg = (n, none) => { const a = process.argv.find((x) => x.startsWith("--" + n + "=")); return a ? a.slice(n.length + 3) : none; }, WRITE = process.argv.includes("--write");

/* the app's own league list: competition -> its league names and the seasons written there; the college leagues have another source in the app */
export function appLeagues(html) {
  const a = html.indexOf("const SR_LEAGUES = {"), b = html.indexOf("\n};", a), text = html.slice(a, b), out = new Map(), add = (ut, key, sids) => { const x = out.get(ut) || { keys: [], sids: [] }; if (!x.keys.includes(key)) x.keys.push(key); for (const s of sids) if (!x.sids.includes(s)) x.sids.push(s); out.set(ut, x); };
  for (const m of text.matchAll(/\n([a-z0-9_]+): \{\s*ut: \[([^\]]*)\],\s*sids: \[([^\]]*)\]/g)) for (const ut of m[2].split(",").map(Number).filter(Boolean)) add(ut, m[1], m[3].split(",").map(Number).filter(Boolean));
  if (out.size < 200) throw new Error("the app's league list was not found"); add(648, "ncaa", []); add(21384, "ncaaw", []); return out;
}
/* every competition played on one day, with its running season */
export async function onDay(ask, day, into) {
  const d = await ask("sport_matches/2/" + day + "/1"); let n = 0;
  for (const c of (d && d.data && d.data.sport && d.data.sport.realcategories) || []) for (const t of ((c && c.tournaments) || []).filter(Boolean)) {
    if (bbsBlocked(c.name, t.name)) continue; const ut = Number(t._utid), m = (t.matches || [])[0], sid = t.seasonid != null ? t.seasonid : m && m._seasonid; if (!ut || !sid) continue; n++;
    const x = into.get(ut) || { keys: [], sids: [] }; x.country = x.country || String(c.name || ""); x.title = x.title || String(t.name || ""); if (!x.sids.includes(Number(sid))) x.sids.push(Number(sid)); into.set(ut, x);
  }
  return n;
}
export async function runFill() {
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
  if (stop) throw new Error(stop); if (dead) throw new Error("the source did not answer: " + src.count.silent + " questions");
}
/* facts beside the formula: [count, sum, sum of squares] by name */
export const note = (o, k, v) => { if (!isFinite(v)) return; const x = o[k] || (o[k] = [0, 0, 0]); x[0]++; x[1] += v; x[2] += v * v; }, join = (to, from) => { for (const k of Object.keys(from)) { const x = to[k] || (to[k] = [0, 0, 0]); from[k].forEach((v, i) => { x[i] += v; }); } return to; };
export const read = (x) => { if (!x) return null; const [n, a, b] = x, mean = a / n; return [r3(mean), r3(Math.sqrt(Math.max(0, b / n - mean * mean) / n)), n]; }, tell = (x) => { const y = read(x); return y ? y[0] + " +-" + y[1] + " (" + y[2] + ")" : "NaN"; };
export function factsOf(o, t) {
  const { g, live, rest, level, real } = t, neutral = g[8] & 1, reg = [g[4], g[5]].map((v) => v.reduce((x, y) => x + y, 0)), block = t.block ? "later" : "earlier", now = Math.abs(real[0] - live.A - live.B), tired = t.game.form.ft.x || [0, 0];
  note(o, "total with overtime less formula", real[0] - live.A - live.B); note(o, "total without overtime less formula", reg[0] + reg[1] - live.A - live.B); note(o, "share of games with overtime", g[8] & 2 ? 1 : 0);
  note(o, neutral ? "neutral ground: margin less formula" : "home side: margin less formula", real[3] - live.A + live.B);
  /* a team's points in regular time against the formula without its points for rest */
  rest.forEach((r, i) => note(o, "rest " + (r <= 0 ? "0" : r >= 4 ? "4 or more" : r) + ": team's points less formula", reg[i] - (i ? live.B : live.A) + tired[i]));
  /* what much simpler numbers would have missed */
  note(o, "miss of the formula, " + block, now); if (level.n >= 80) note(o, "miss of the league average, " + block, Math.abs(real[0] - 2 * level.sum[0] / level.n));
  const [a, b] = [t.A, t.B].map((L) => L.filter((x) => x.sid === t.season)), mean = (L, k) => L.reduce((x, y) => x + y[k][0], 0) / L.length;
  if (a.length >= 10 && b.length >= 10) { note(o, "both teams 10 games into the season: miss of the season average, " + block, Math.abs(real[0] - (mean(a, "s") + mean(a, "a") + mean(b, "s") + mean(b, "a")) / 2)); note(o, "both teams 10 games into the season: miss of the formula, " + block, now); } else note(o, "last season's games still among the last five: miss of the formula", now);
}
export const html = () => fs.readFileSync(new URL("../index.html", import.meta.url), "utf8"), userKey = () => "evidence/v1/" + require("./evidence-job.js").engineUser() + "/";
if (!isMainThread && workerData && workerData.replay) {
  const store = openStore(), rules = appRules(html());
  for (const ut of workerData.replay) try { const file = await store.json(SS_PREFIX + "ut/" + ut + ".json.gz"), facts = {}, mark = createHash("sha256").update(JSON.stringify(file.games)).digest("hex"), r = replay(file, rules, (t) => factsOf(facts, t), SETTINGS.concat(workerData.older)); parentPort.postMessage({ ut, keys: file.keys || [], r, facts, mark }); } catch (e) { parentPort.postMessage({ ut, why: String(e && e.message || e) }); }
}

export const cfgText = (c) => "g " + c.g + ", own attack " + c.wOff + ", head-to-head " + c.hCap + ", newer games " + (c.lam || 0) + ", last " + c.window, r3 = (x) => Math.round(x * 1000) / 1000, sig = (x) => (x && x.d !== null ? r3(x.d) + " +-" + r3(x.se) : "NaN");
