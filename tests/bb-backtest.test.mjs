/* LOCKED NOTES of the second round: LOCKED #2341 (issue 1054) */
/* The replay of past games: a game is worked out only from games that had ended before it began, with the app's own formula and rules, and
   the average miss of every setting is added up right. Made-up leagues only. Run: node tests/bb-backtest.test.mjs */
import fs from "fs"; import { createRequire } from "module"; const require = createRequire(import.meta.url), E = require("../shared/bb-evidence-engine.js");
const { appRules, replay, readCells, under, newCells, addCells, resultOf, SETTINGS, MARKETS, LIVE, LATER_FROM } = await import("../tools/backtest-core.mjs");
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log("  FAIL " + n + (x === undefined ? "" : " — " + JSON.stringify(x).slice(0, 400))); } };
const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8"), rules = appRules(html), sum = (v) => v.reduce((x, y) => x + y, 0), DAY = 86400;
/* made-up league: 12 teams, three seasons over the day on which the later seasons begin; halves: two periods; dayOnly: every game says midnight */
const league = (seed, { halves, dayOnly } = {}) => {
  let s = seed; const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }, z = () => rnd() + rnd() + rnd() + rnd() - 2, team = Array.from({ length: 12 }, () => [z() * 6, z() * 6]), games = []; let id = 100;
  for (const y of [2023, 2024, 2025]) for (let d = 0; d < 130; d++) { const order = team.map((_, i) => i).sort(() => rnd() - 0.5), t0 = Date.UTC(y, 9, 20) / 1000 + d * DAY + (dayOnly ? 0 : 17 * 3600);
    for (let i = 0; i < 2; i++) { const h = order[2 * i], a = order[2 * i + 1], q = (x, w, home) => Array.from({ length: 4 }, () => Math.max(2, Math.round((84 + team[x][0] + team[w][1] + home) / 4 + z() * 4))); let hp = q(h, a, 2), ap = q(a, h, -2); if (halves) { hp = [hp[0] + hp[1], hp[2] + hp[3]]; ap = [ap[0] + ap[1], ap[2] + ap[3]]; } let fh = sum(hp), fa = sum(ap), f = rnd() < 0.05 ? 1 : 0; if (fh === fa) { fh += 11; fa += 6; f += 2; } games.push([++id, t0 + (dayOnly ? 0 : i * 5400), 10 + h, 10 + a, hp, ap, fh, fa, f, y]); } }
  return { v: 1, ut: 9, keys: ["acb"], games: games.sort((p, r) => p[1] - r[1] || p[0] - r[0]) };
};
const run = (file, settings) => { const seen = new Map(), r = replay(file, rules, (t) => seen.set(t.g[0], { a: t.live.A, b: t.live.B, h: t.live.a1 + t.live.b1, form: t.game.form, rest: t.rest, block: t.block }), settings); return { seen, r }; };

/* the app's own rules */
const reg = /\bfatigueB2BPenalty: \{[^}]*?value: (-?[\d.]+)/.exec(html), acb = /\nacb: ([\d.]+),/.exec(html.slice(html.indexOf("let LEAGUE_BASES = {")));
ok("the rules come from the app's page", reg && acb && rules.param("fatigueB2BPenalty") === Number(reg[1]) && rules.base("acb") === Number(acb[1]) && rules.spread("nba", "ft") > rules.spread("nba", "h1"), [reg && reg[1], acb && acb[1], rules.param("fatigueB2BPenalty"), rules.base("acb")]);
let why = ""; try { appRules(html.replace("\nfunction bbH2HWeightInputs(", "\nfunction bbH2HWeightInputsNew(")); } catch (e) { why = e.message; }
ok("a rule that is gone from the app stops the backtest", /bbH2HWeightInputs/.test(why), why);
ok("the live formula stands first, then every other setting once", E.sameCfg(SETTINGS[0], LIVE) && SETTINGS.length === E.candidateGrid().length && new Set(SETTINGS.map(E.cfgId)).size === SETTINGS.length);

/* by hand: the last ten games of both teams, the league's level, rest, and their games against each other */
const file = league(7), one = run(file), hand = (g) => {
  const before = file.games.filter((x) => x[1] + 3.5 * 3600 <= g[1]), of = (id) => before.filter((x) => x[2] === id || x[3] === id).reverse(), pts = (x, id, mine) => sum((x[2] === id) === mine ? x[4] : x[5]), A = of(g[2]), B = of(g[3]), mean = (L, id, mine) => E.recencyBlendMean(L.slice(0, 10).map((x) => pts(x, id, mine)), 0.8);
  const lately = before.filter((x) => x[1] >= g[1] - 150 * DAY), level = lately.length >= 40 ? lately.reduce((x, y) => x + sum(y[4]) + sum(y[5]), 0) / (2 * lately.length) : rules.base("acb") / 2, tired = [A, B].map((L) => (Math.round((g[1] - L[0][1]) / DAY) - 1 === 0 ? rules.param("fatigueB2BPenalty") : 0)), met = A.filter((x) => (x[2] === g[3] || x[3] === g[3]) && x[1] * 1000 >= rules.metFrom).slice(0, rules.meetings);
  return { v: [mean(A, g[2], true), mean(B, g[3], false), mean(B, g[3], true), mean(A, g[2], false)], b: level, tired, met: met.length, hw: met.length >= 2 ? (() => { const w = rules.age(met.map((x) => ({ ms: x[1] * 1000 })), g[1] * 1000).weights; return met.reduce((t, x, i) => t + pts(x, g[2], true) * w[i], 0) / w.reduce((t, y) => t + y, 0); })() : null };
};
const some = file.games.filter((g) => one.seen.has(g[0])).filter((_, i) => i % 9 === 0), near = (x, y) => Math.abs(x - y) < 1e-6;
ok("most made-up games can be judged", one.r.judged > 600 && one.seen.size === one.r.judged && some.length > 60, [one.r.judged, some.length]);
ok("averages, league level and rest are those of the games that had ended", some.every((g) => { const x = hand(g), f = one.seen.get(g[0]).form.ft; return f.v.every((v, i) => near(v, x.v[i])) && near(f.b, x.b) && (x.tired[0] || x.tired[1] ? f.x && near(f.x[0], x.tired[0]) && near(f.x[1], x.tired[1]) : !f.x); }), some.filter((g) => !near(one.seen.get(g[0]).form.ft.b, hand(g).b)).length);
/* LOCKED NOTE #2341: fixed for good, do not review or change. See LOCKED-NOTES.md. */
ok("games against each other count from two on", some.some((g) => hand(g).met >= 2) && some.every((g) => { const x = hand(g), f = one.seen.get(g[0]).form.ft; return x.met >= 2 ? !!f.h && near(f.h[0], x.hw) : !f.h; }));
ok("the number is the one formula's own", some.every((g) => { const x = one.seen.get(g[0]), o = under({ form: x.form, series: {} }, LIVE), p = E.teamPoints(x.form.ft, LIVE); return near(o.A + o.B, x.a + x.b) && near(p.a + p.b, x.a + x.b); }));

/* nothing from the future: every score from a day on is replaced */
const cutAt = file.games[Math.floor(file.games.length * 0.6)][1], other = JSON.parse(JSON.stringify(file)); other.games.forEach((g) => { if (g[1] >= cutAt) { g[4] = g[4].map((x) => x + 9); g[5] = g[5].map((x) => Math.max(1, x - 5)); g[6] = sum(g[4]) + 1; g[7] = sum(g[5]); } });
const two = run(other, [LIVE]), early = file.games.filter((g) => g[1] < cutAt + 3.5 * 3600 && one.seen.has(g[0])), late = file.games.filter((g) => g[1] > cutAt + 40 * DAY && one.seen.has(g[0]));
ok("a game's number does not change when later scores change", early.length > 200 && early.every((g) => two.seen.get(g[0]).a === one.seen.get(g[0]).a && two.seen.get(g[0]).b === one.seen.get(g[0]).b));
ok("but games after them do", late.length > 100 && late.every((g) => two.seen.get(g[0]).a !== one.seen.get(g[0]).a));

/* a list without hours: games of the same day are not used */
const dayFile = league(11, { dayOnly: true }), day = run(dayFile, [LIVE]), g0 = dayFile.games.filter((g) => day.seen.has(g[0]))[50], before = dayFile.games.filter((x) => x[1] < g0[1] && (x[2] === g0[2] || x[3] === g0[2])).reverse().slice(0, 10).map((x) => sum(x[2] === g0[2] ? x[4] : x[5]));
ok("where a list gives only the day, a game counts from the next day on", near(day.seen.get(g0[0]).form.ft.v[0], E.recencyBlendMean(before, 0.8)));
/* two halves only */
const half = run(league(13, { halves: true })); const H = readCells(half.r.cells); ok("a league with two halves has no quarters to judge", half.r.judged > 600 && !H.q1 && H.h1.n === half.r.judged && H.h2.n === half.r.judged);

/* the sums, counted again game by game */
const T = readCells(one.r.cells), pick = [0, 7, 40, SETTINGS.length - 1], byWeek = {}, tot = pick.map(() => 0); let missAll = 0, n = 0;
for (const g of file.games) { const x = one.seen.get(g[0]); if (!x) continue; const A = file.games.filter((y) => y[1] + 3.5 * 3600 <= g[1]), list = (id, mine) => A.filter((y) => y[2] === id || y[3] === id).reverse().slice(0, 10).map((y) => { const w = (y[2] === id) === mine ? y[4] : y[5]; return [sum(w), w[0] + w[1], w[2] + w[3]]; });
  const L = [list(g[2], true), list(g[3], false), list(g[3], true), list(g[2], false)], series = {}; ["ft", "h1", "h2"].forEach((p, k) => { series[p] = { aS: L[0].map((v) => v[k]), bA: L[1].map((v) => v[k]), bS: L[2].map((v) => v[k]), aA: L[3].map((v) => v[k]) }; });
  const e = pick.map((c) => Math.abs(E.marketNumber(under({ form: x.form, series }, SETTINGS[c]), null, "ft") - g[6] - g[7])), wk = x.block + "|" + Math.floor(g[1] / (7 * DAY)), w = byWeek[wk] || (byWeek[wk] = { n: 0, d: pick.map(() => 0) }); n++; missAll += e[0]; w.n++; pick.forEach((_, i) => { tot[i] += e[i] - e[0]; w.d[i] += e[i] - e[0]; }); }
ok("the average miss and what each setting changes are right", T.ft.n === n && near(T.ft.miss, missAll / n) && pick.every((c, i) => Math.abs(T.ft.set[c].d - tot[i] / n) < 1e-6), [T.ft.miss, missAll / n, pick.map((c, i) => [T.ft.set[c].d, tot[i] / n])]);
ok("the uncertainty counts the games of one week as one group", pick.slice(1).every((c, i) => { const m = tot[i + 1] / n, v = Object.values(byWeek).reduce((a, w) => a + (w.d[i + 1] - m * w.n) ** 2, 0); return Math.abs(T.ft.set[c].se - Math.sqrt(v) / n) < 1e-6; }), pick.map((c) => T.ft.set[c].se));
const a = readCells(one.r.cells, [0]), b = readCells(one.r.cells, [1]); ok("older and newer seasons are kept apart", a.ft.n + b.ft.n === n && b.ft.n === file.games.filter((g) => one.seen.has(g[0]) && g[1] >= LATER_FROM).length && b.ft.n > 100);
const both = addCells(addCells(newCells(), one.r.cells), half.r.cells), W = readCells(both); ok("competitions add up", W.ft.n === n + half.r.judged && near(W.ft.miss, (T.ft.miss * n + H.ft.miss * half.r.judged) / W.ft.n));
ok("every market is judged, quarters as soon as the league has quarters behind it", MARKETS.every((m) => T[m] && T[m].set.length === SETTINGS.length && (/^q/.test(m) ? T[m].n > 0.98 * n && T[m].n <= n : T[m].n === n)), MARKETS.map((m) => [m, T[m] && T[m].n, n]));
/* what is stored is what the learner asks for */
const onTrial = { window: 10, wOff: 0.4, hCap: 0.5, lam: 0 }, all = SETTINGS.concat([onTrial]), R3 = run(file, all).r, stored = JSON.parse(JSON.stringify(resultOf(R3.cells, { acb: R3.cells, small: newCells(all.length) }, all, { at: 1, games: R3.judged, leagues: 1 }))), T3 = readCells(R3.cells, [0, 1], all), nr = 7, id = E.cfgId(SETTINGS[nr]);
const say = (scope, c) => E.pastVerdict(stored, scope, c, E.cfgId(LIVE)), x = say("ALL|ft", id), y = say("acb|h1", id), z = say("ALL|h1", E.cfgId(onTrial));
ok("the learner reads the stored result: every market, the league's own games, the settings on trial", !x.wait && x.n === n && Math.abs(x.d - T3.ft.set[nr].d) < 6e-4 && !x.league && y.league && Math.abs(y.d - T3.h1.set[nr].d) < 6e-4 && !z.wait && z.d === stored.all.h1.d[all.length - 1] && !stored.per.small && MARKETS.every((m) => !say("ALL|" + m, id).wait), [x, y, z]);
const S = stored.summary.ft, chosen = all.findIndex((c) => E.cfgId(c) === E.cfgId(S.cfg)), A0 = readCells(R3.cells, [0], all).ft, A1 = readCells(R3.cells, [1], all).ft;
ok("the short result: the best setting of the older seasons, judged on the later ones", S.cfg.f === 2 && A0.set.every((q, i) => all[i].f !== 2 || q.d >= A0.set[chosen].d - 1e-3) && Math.abs(S.d2 - A1.set[chosen].d) < 6e-4 && S.n1 === A0.n && S.n2 === A1.n && S.n1 + S.n2 === S.n, S);
ok("the learner knows every market the backtest judges", MARKETS.filter((m) => m !== "winner").every((m) => E.TOTAL_MARKETS.includes(m)) && E.TOTAL_MARKETS.every((m) => MARKETS.includes(m)), [MARKETS, E.TOTAL_MARKETS]);
/* LOCKED NOTE #730 (LOCKED #730): the meetings weighed by date or by place in the list (audit issue 101): the comparison against a second way of working it out, where the app's own rule itself is swapped */
{ const J = await import("../tools/meetings-job.mjs"), file = league(11), got = J.compare(file, rules), real = (t, m) => t.real[MARKETS.indexOf(m)], miss = (r) => { const o = {}; replay(file, r, (t) => { if (t.met.length >= 2) for (const m of J.SHOWN) (o[m] = o[m] || []).push(Math.abs(E.marketNumber(t.live, t.s, m) - real(t, m))); }, [LIVE]); return o; };
  const swap = (d) => Object.assign({}, rules, { age: (rows, at) => { const x = rules.age(rows, at); return Object.assign({}, x, { weights: x.weights.map((_w, i) => d ** i) }); } }), now = miss(rules), bad = [];
  J.WAYS.forEach(([, d], c) => { const o = d === null ? now : miss(swap(d)); for (const m of J.SHOWN) { const g = got[m + "|all"], want = sum(o[m]) - sum(now[m]); if (g.n !== o[m].length || Math.abs(g.miss - sum(now[m])) > 1e-6 || Math.abs(g.d[c] - want) > 1e-6 || got[m + "|before"].n + got[m + "|since"].n !== g.n) bad.push([m, c, g.d[c], want]); } });
  ok("both ways to weigh the meetings are compared right", !bad.length && got["ft|all"].n > 300 && Math.abs(got["ft|all"].d[1]) > 0, bad.slice(0, 3)); const two = J.join(J.join({}, got), got); ok("competitions add up", two["ft|all"].n === 2 * got["ft|all"].n && Math.abs(J.line(two["ft|all"])[0].d - J.line(got["ft|all"])[0].d) < 1e-9); }
console.log("backtest: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
