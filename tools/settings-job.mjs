/* Design: The backtest of every setting for basketball (tools/settings-core.mjs, tools/settings-run.mjs): brings in the stored past seasons, what the live formula of the app and the team
   ratings said before each game, and the bookmakers' lines where they are stored. It only reads; the log shows totals.  CF_TOKEN=... CF_ACC=... node tools/settings-job.mjs */
import fs from "fs"; import { createRequire } from "module"; import { fileURLToPath } from "url"; const require = createRequire(import.meta.url), E = require("../shared/bb-evidence-engine.js");
import { SS_PREFIX } from "./season-store.mjs"; import { appRules, replay, LATER_FROM, LIVE } from "./backtest-core.mjs"; import { prepare, follow } from "./ratings-core.mjs"; import { joinGames, flipped } from "./past-lines.mjs"; import { LEAGUES, clean } from "./past-lines-job.mjs"; import { thread, main, isMainThread, workerData } from "./settings-run.mjs";
const add = (v) => v.reduce((x, y) => x + y, 0), pair = (h, a) => [h + a, h - a]; let rules = null;
export const PARTS = ["full game", "1st half", "2nd half", "1st quarter"];
/* LOCKED NOTE #761: fixed for good, do not review or change. See LOCKED-NOTES.md. */
export function bring(file, had) {
  rules = rules || appRules(fs.readFileSync(new URL("../index.html", import.meta.url), "utf8")); const P = prepare(file), K = follow(P), four = file.games.every((g) => g[4].length === 4), now = new Map(), J = had ? joinGames(had.list, file.games.map((g) => [g[0], g[1], g[2], g[3], g[6], g[7]])) : null, over = []; let more = 0, n = 200, done = 0;
  const parts = (o) => [[o.ft, o.d], [o.h1, o.h1d], [o.h2, NaN], [o.q1, o.q1d]];
  replay(file, rules, (t) => { const s = t.real.length && t.g[4].length === 4 ? shares(t) : null, m = (k) => E.marketNumber(t.live, s, k); now.set(t.g[0], parts({ ft: m("ft"), d: m("winner"), h1: m("h1"), h1d: m("h1_team_a") - m("h1_team_b"), h2: m("h2"), q1: m("q1"), q1d: m("q1_team_a") - m("q1_team_b") }).map((x, p) => (p === 2 ? [x[0], t.live.a2 - t.live.b2] : x))); }, [LIVE]);
  const games = P.rows.map((p, i) => {
    const g = file.games[i], half = g[4].length / 2, H = add(g[4]), A = add(g[5]), h1 = add(g[4].slice(0, half)), a1 = add(g[5].slice(0, half)), ok = K.until(p.t), r = ok && E.ratedNumbers(K.rate(p)), j = J && J.joined.get(p.id), l = j && had.games[j[0]]; for (; done < over.length && over[done][0] + P.wait <= p.t; done++) { n++; more += (over[done][1] - more) / Math.min(n, 2000); }
    over.push([p.t, g[6] + g[7] - H - A]); let line = null; if (l) { const [last, first] = [clean(l[1]), clean(l[2], l[1])].map((x) => (j[1] ? flipped(x) : x)), T = (x) => (x && x[1] > 50 ? x[1] : null), D = (x) => (x && x[0] !== null ? -x[0] : null); line = { t: [T(first), T(last)], d: [D(first), D(last)] }; }
    const m1 = r ? r.h1_team_a - r.h1_team_b : 0;
    return { t: p.t, known: p.t + P.wait, a: p.a, b: p.b, neutral: p.neutral, y: [pair(H, A), pair(h1, a1), pair(H - h1, A - a1), four ? pair(g[4][0], g[5][0]) : [NaN, NaN]], now: now.get(p.id) || null, rate: r ? [[r.h1 + r.h2, r.winner], [r.h1, m1], [r.h2, r.winner - m1], r.q1 === undefined ? [NaN, NaN] : [r.q1, r.q1_team_a - r.q1_team_b]] : null, final: pair(g[6], g[7]), extra: [more, 0], line };
  });
  return { key: file.ut, name: (file.country ? file.country + ", " : "") + file.name + " (" + file.ut + ")", games };
}
/* the app's share of the first quarter is the one its replay works with: from the games of the last 150 days */
const shares = (t) => t.s || null;
const load = async (store, ut) => { const file = await store.json(SS_PREFIX + "ut/" + ut + ".json.gz"), L = LEAGUES.find((x) => x.ut === Number(ut)); return file && bring(file, L ? await store.json(SS_PREFIX + "lines-" + L.key + ".json.gz") : null); };
const plan = async (store) => { const index = await store.json(SS_PREFIX + "index.json"), list = Object.entries(index.leagues).filter((x) => x[1].games >= 60).sort((x, y) => y[1].games - x[1].games).map((x) => x[0]); return { list, parts: PARTS, valid: Date.UTC(2024, 6, 1) / 1000, later: LATER_FROM, groups: { NBA: [132], WNBA: [486], "College men": [648], "College women": [21384] }, scale: 1, show: 80, detail: [132, 648] }; };
if (!isMainThread && workerData && workerData.settings) await thread(load); else if (isMainThread && process.argv[1] && fs.existsSync(process.argv[1]) && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) main(fileURLToPath(import.meta.url), plan).catch((e) => { console.log("::error::Settings: " + ((e && e.stack) || e)); process.exit(1); });
