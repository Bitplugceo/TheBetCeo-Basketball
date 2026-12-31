/* Design (owner's question of 27 Dec 2026, last five only since her order of 31 Dec 2026): the engine uses the last five games in two places: its number is made from them, and the 60% rule counts them.
   Every stored past game is played again (tools/backtest-core.mjs) and both places are asked. 1. The number: how many points it is off, with everything else as it is, and with the best other
   last-five setting, chosen on the seasons before July 2025 and judged on the ones since. 2. The rule: the pick is our number's side of a line, the meetings must stand behind it as in the app,
   and the form is counted over the last five games (3 of 5): how many picks stay and how many of them win, beside the same picks with the form not asked. The lines are the bookmakers' own
   where they are stored (NBA, WNBA, college men), and for all competitions a stand-in, what the team ratings said before the game, set on a half. A stand-in is no bookmaker: it only shows
   what the rule keeps, not what would have been earned.
It only reads, stores nothing and changes no prediction; the log shows totals. */
/* LOCKED NOTE #14: chosen by the owner, see LOCKED-NOTES.md. */
import fs from "fs"; import { Worker, isMainThread, parentPort, workerData } from "worker_threads"; import { fileURLToPath } from "url"; import { createRequire } from "module"; const require = createRequire(import.meta.url), E = require("../shared/bb-evidence-engine.js");
import { openStore } from "./r2-store.mjs"; import { SS_PREFIX } from "./season-store.mjs"; import { appRules, replay, readCells, newCells, addCells, LIVE, SETTINGS, MARKETS, LATER_FROM } from "./backtest-core.mjs"; import { prepare, follow } from "./ratings-core.mjs"; import { joinGames, flipped } from "./past-lines.mjs"; import { LEAGUES, clean } from "./past-lines-job.mjs";
new Function(fs.readFileSync(new URL("../shared/one-rule.js", import.meta.url), "utf8"))(); const R = globalThis.engineRule;
export const FIVE = Object.assign({}, LIVE, { window: 5 }), SETS = [...SETTINGS];
/* market: [name, the part of the game, what is counted, from which distance between number and line] */
export const ASKED = { ft: ["full game total", 0, "total", [0, 3, 6]], margin: ["handicap", 0, "margin", [0, 3, 6]], h1: ["1st half total", 1, "total", [0, 2, 4]], h2: ["2nd half total", 2, "total", [0, 2, 4]], team_a: ["home team's points", 0, "a", [0, 2, 4]], team_b: ["away team's points", 0, "b", [0, 2, 4]] };
export const WAYS = ["number 5, form 5 (live)", "number 5, form not asked"];
/* the form rule of the app for the last five games: every asked team needs its 60%, and one game that ended on the line may be missing */
export function formOk(lists, line, side) { return lists.every((l) => { const c = R.count(l, line, side, 5); return c.decided >= 4 && c.hits >= c.required; }); }
/* the meetings: against it only when at least two decide and too few stand behind it */
export function meetOk(list, line, side) { const c = R.count(list, line, side, R.MEETINGS); return c.decided < 2 || c.hits >= c.required; }
/* what each way does with one game at one line: a pick on `side`, by our number from the last five games. lists: a side -> the teams' games seen from it; met: the meetings the same way */
export function picks(n, line, see) {
  const side = n > line ? 1 : -1, v = see(side), x = { side, gap: Math.abs(n - line), m: meetOk(v.met, v.line, v.word), b: formOk(v.teams, v.line, v.word) };
  return [[x, x.m && x.b], [x, x.m]].map(([w, yes]) => [w, yes && w.gap > 0]);
}
/* how one market of a game looks from one side. A handicap is seen from the picked team, so it is always OVER */
export function view(t, key, line) {
  const [, p, what] = ASKED[key], five = (l, f) => l.slice(0, 5).map((g) => f(g.s[p], g.a[p])), sum = (s, a) => s + a, dif = (s, a) => s - a;
  if (what === "margin") return (side) => ({ word: "OVER", line: line * side, teams: [five(t.A, dif).map((v) => v * side), five(t.B, dif).map((v) => -v * side)], met: t.met.map((m) => side * (m.a[p] - m.b[p])) });
  const teams = what === "total" ? [five(t.A, sum), five(t.B, sum)] : [five(what === "a" ? t.A : t.B, (s) => s)], met = t.met.map((m) => (what === "total" ? m.a[p] + m.b[p] : m[what][p])); return (side) => ({ word: side > 0 ? "OVER" : "UNDER", line, teams, met });
}
const num = (o, key) => E.marketNumber(o, null, key === "margin" ? "winner" : key), onHalf = (v) => Math.floor(v) + 0.5;
/* one competition; had: its stored bookmakers' lines or null */
export function play(file, rules, had) {
  const P = prepare(file), K = follow(P), at = new Map(P.rows.map((g) => [g.id, g])), J = had ? joinGames(had.list, file.games.map((g) => [g[0], g[1], g[2], g[3], g[6], g[7]])) : null, tally = {}, seat = (k) => tally[k] || (tally[k] = [0, 0, 0, 0]);
  const judge = (kind, key, block, n, line, real, see, prices) => { if (![n, line, real].every(Number.isFinite)) return; picks(n, line, see).forEach(([x, yes], w) => { if (!yes) return; ASKED[key][3].forEach((d, i) => { if (x.gap < d) return; const o = seat([kind, key, block, i, w].join("|")), win = real === line ? 0 : (real > line) === (x.side > 0) ? 1 : -1, price = prices && prices[x.side > 0 ? 0 : 1] > 1 ? prices[x.side > 0 ? 0 : 1] : 1.9; if (!win) { o[2]++; return; } o[0]++; if (win > 0) o[1]++; o[3] += win > 0 ? price - 1 : -1; }); }); };
  const r = replay(file, rules, (t) => {
    const g = at.get(t.g[0]); if (!g) return; const real = { ft: t.real[0], margin: t.real[3], h1: t.real[4], h2: t.real[7], team_a: t.real[1], team_b: t.real[2] }, rate = K.until(g.t) ? E.ratedNumbers(K.rate(g)) : null;
    if (rate) for (const key of Object.keys(ASKED)) { const line = onHalf(num2(rate, key)); judge("stand-in", key, t.block, num(t.live, key), line, real[key], view(t, key, line)); }
    const j = J && J.joined.get(g.id), l = j && had.games[j[0]]; if (!l) return; const both = [clean(l[2], l[1]), clean(l[1])].map((x) => (j[1] ? flipped(x) : x));
    both.forEach((x, i) => { if (!x) return; const kind = i ? "bookmaker's last line" : "bookmaker's first line"; if (x[1] > 50) judge(kind, "ft", t.block, num(t.live, "ft"), x[1], real.ft, view(t, "ft", x[1]), [x[6], x[7]]); if (x[0] !== null) judge(kind, "margin", t.block, num(t.live, "margin"), -x[0], real.margin, view(t, "margin", -x[0]), [x[4], x[5]]); });
  }, SETS);
  return { cells: r.cells, judged: r.judged, first: r.first, last: r.last, tally };
}
const num2 = (rate, key) => rate[key === "margin" ? "winner" : key];
export const joinTally = (to, from) => { for (const k of Object.keys(from)) { const o = to[k] || (to[k] = [0, 0, 0, 0]); from[k].forEach((v, i) => { o[i] += v; }); } return to; };
/* the best last-five setting on the older seasons, and what it did since */
export function tuned(cells, market) { const a = readCells(cells, [0], SETS)[market], b = readCells(cells, [1], SETS)[market]; if (!a || !b) return null; let c = -1; SETS.forEach((x, i) => { if (x.window === 5 && (c < 0 || a.set[i].d < a.set[c].d)) c = i; }); return { cfg: SETS[c], before: a.set[c].d, since: b.set[c].d, se: b.set[c].se, miss: b.miss + b.set[c].d }; }
const sg = (x) => (x > 0 ? "+" : "") + x.toFixed(3), pc = (o) => (o && o[0] ? o[0] + " picks, " + (100 * o[1] / o[0]).toFixed(1) + "% won" : "none"), rulesOf = () => appRules(fs.readFileSync(new URL("../index.html", import.meta.url), "utf8"));
async function run() {
  const store = openStore(), index = await store.json(SS_PREFIX + "index.json"); if (!index) throw new Error("no past seasons are stored yet"); const list = Object.entries(index.leagues).filter((x) => x[1].games >= 30).sort((x, y) => y[1].games - x[1].games).map((x) => x[0]), N = 4, all = newCells(SETS.length), tally = {}, by = {}, bad = [], unjudged = []; let games = 0, first = 1e12, last = 0;
  await Promise.all(Array.from({ length: N }, (_, i) => new Promise((done, stop) => { const w = new Worker(fileURLToPath(import.meta.url), { workerData: { windows: list.filter((_x, k) => k % N === i) } }); w.on("message", (m) => { if (m.why) { bad.push(m.ut + ": " + m.why); return; } if (!m.r) { bad.push(m.ut + ": stored file missing"); return; } if (!m.r.judged) { unjudged.push(m.ut); return; } addCells(all, m.r.cells); joinTally(tally, m.r.tally); by[m.ut] = m.r; games += m.r.judged; first = Math.min(first, m.r.first); last = Math.max(last, m.r.last); }); w.on("error", stop); w.on("exit", (c) => (c ? stop(new Error("a part stopped")) : done())); })));
  if (bad.length) throw new Error("not played again: " + bad.slice(0, 5).join(", ")); const day = (t) => new Date(t * 1000).toISOString().slice(0, 10);
  console.log("Last five only: " + games + " past games of " + Object.keys(by).length + " competitions, " + day(first) + " to " + day(last) + "." + (unjudged.length ? " " + unjudged.length + " competitions had no game old enough to judge (" + unjudged.join(", ") + ")." : ""));
  console.log("\n1. THE NUMBER. Average miss in points (lower is better); minus = nearer than the live last-five number. Since = games since " + day(LATER_FROM) + ".");
  const T = readCells(all, [0, 1], SETS), B = readCells(all, [1], SETS);
  for (const m of MARKETS) if (T[m]) { const b = tuned(all, m); console.log("  " + m + ": " + T[m].n + " games | live last 5 " + T[m].miss.toFixed(3) + (b ? " | best last-five setting chosen before, since: " + b.miss.toFixed(3) + " (" + sg(b.since) + " +- " + b.se.toFixed(3) + "; before " + sg(b.before) + ")" : "")); }
  console.log("\n2. THE 60% RULE. Picks and how many won (a result on the line is left out).");
  for (const kind of ["bookmaker's first line", "bookmaker's last line", "stand-in"]) for (const key of Object.keys(ASKED)) { if (!tally[[kind, key, 0, 0, 1].join("|")] && !tally[[kind, key, 1, 0, 1].join("|")]) continue; ASKED[key][3].forEach((d, i) => { console.log("  " + kind + ", " + ASKED[key][0] + ", number " + d + " or more from the line (before | since | all" + (kind === "stand-in" ? "" : ", paid for each 1 staked") + "):"); WAYS.forEach((name, w) => { const x = [0, 1].map((b) => tally[[kind, key, b, i, w].join("|")] || [0, 0, 0, 0]), s = x[0].map((v, k) => v + x[1][k]); console.log("    " + name + ": " + pc(x[0]) + " | " + pc(x[1]) + " | " + pc(s) + (s[0] ? " +- " + (100 * 0.5 / Math.sqrt(s[0])).toFixed(1) + (kind === "stand-in" ? "" : ", " + sg(s[3] / s[0])) : "")); }); }); }
}
if (!isMainThread && workerData && workerData.windows) { const store = openStore(), rules = rulesOf(); for (const ut of workerData.windows) try { const file = await store.json(SS_PREFIX + "ut/" + ut + ".json.gz"), L = LEAGUES.find((x) => x.ut === Number(ut)); parentPort.postMessage({ ut, r: file ? play(file, rules, L ? await store.json(SS_PREFIX + "lines-" + L.key + ".json.gz") : null) : null }); } catch (e) { parentPort.postMessage({ ut, why: String((e && e.message) || e) }); } }
else if (isMainThread && process.argv[1] && fs.existsSync(process.argv[1]) && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) run().catch((e) => { console.log("::error::Last five only: " + ((e && e.stack) || e)); process.exit(1); });
