/* Team ratings: learnt only from games that had ended, right about made-up teams whose strength is known, the same for the past, the saved predictions
   and the games to come, and judged beside the line by the learner without touching a pick. Made-up data only. Run: node tests/bb-ratings.test.mjs */
import fs from "fs"; import http from "http"; import zlib from "zlib"; import { createRequire } from "module"; const require = createRequire(import.meta.url), E = require("../shared/bb-evidence-engine.js"), JOB = require("../tools/evidence-job.js");
import { prepare, follow, track, TOTAL, MARGIN, RATING, RATING_ID } from "../tools/ratings-core.mjs"; import { pastMiss, rateSaved, rateNext } from "../tools/ratings-job.mjs"; import { packNext, readSeason, fill } from "../tools/season-store.mjs"; import { appRules, replay, under, LIVE } from "../tools/backtest-core.mjs";
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log("  FAIL " + n + (x === undefined ? "" : " — " + JSON.stringify(x).slice(0, 500))); } }, near = (a, b, d = 1e-6) => Math.abs(a - b) <= d, sum = (v) => v.reduce((x, y) => x + y, 0), DAY = 86400;

/* every market from a game's two numbers */
const x = { t: 220, d: 6, f: 109, m: 3, h: 0.495, q: [0.253, 0.249, 0.249, 0.249] }, n = E.ratedNumbers(x), back = E.ratedNumbers(Object.assign({}, x, { d: -6, m: -3 }));
ok("the two teams add up to the total and differ by the margin", near(n.team_a + n.team_b, n.ft) && near(n.team_a - n.team_b, 6) && near(n.h1_team_a + n.h1_team_b, n.h1) && near(n.q1_team_a + n.q1_team_b, n.q1) && n.winner === 6 && n.handicap === 6, n);
ok("both halves make up regular time, overtime adds a little to the full game", near(n.h1 + n.h2, 220 - 0.25 + 0.3 * 0.36) && n.ft > n.h1 + n.h2 && n.ft - n.h1 - n.h2 < 1, n);
ok("seen from the other team it is the mirror image", near(back.ft, n.ft) && near(back.team_a, n.team_b) && near(back.h1_team_a, n.h1_team_b) && near(back.q1_team_b, n.q1_team_a) && back.winner === -6);
const plain = E.ratedNumbers({ t: 140, d: 0, h: 0.49 }); ok("without quarters and without own first halves it still gives halves and teams", plain && near(plain.h1, 0.49 * 140 - 0.27) && plain.q1 === undefined && near(plain.team_a, plain.team_b)); const fast = E.ratedNumbers({ t: 140, d: 0, h: 0.49, f: 73.33, m: 0 }); ok("a team that starts fast lifts the first half by a fifth of it and leaves the full game as it is", near(fast.h1, plain.h1 + 1) && near(fast.h2, plain.h2 - 1) && near(fast.ft, plain.ft)); ok("a missing number gives nothing", [null, {}, { t: 140, d: NaN, h: 0.49 }, { t: 140, d: 1 }, { t: "140", d: 1, h: 0.49 }].every((v) => E.ratedNumbers(v) === null));
ok("a clear favourite makes the game higher", E.ratedNumbers({ t: 140, d: 25, h: 0.49 }).ft > plain.ft + 1);
ok("the version is written down on purpose", E.RATED_ID === "1.ck7e5" && RATING_ID === "1i926hr" && E.FORMULA_ID === "2.gjk508", [E.RATED_ID, RATING_ID]);

/* a made-up league whose teams' strength is known: 14 teams, home court 4 points, three seasons, a new strength partly kept each year */
const world = (seed, opt = {}) => {
  let s = seed; const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }, z = () => (rnd() + rnd() + rnd() + rnd() + rnd() + rnd() - 3) * 1.41, T = 14, home = opt.home === undefined ? 4 : opt.home, games = [], truth = new Map(); let id = 1, str = Array.from({ length: T }, () => [z() * 5, z() * 6]);
  for (const y of [2023, 2024, 2025]) { str = str.map(([a, b]) => [0.8 * a + z() * 3, 0.8 * b + z() * 3.6]); for (let d = 0; d < 150; d++) { const o = str.map((_, i) => i).sort(() => rnd() - 0.5), t0 = Date.UTC(y, 9, 5) / 1000 + d * DAY + 17 * 3600;
    for (let i = 0; i < 2; i++) { const h = o[2 * i], a = o[2 * i + 1], neutral = opt.neutral && rnd() < 0.2 ? 1 : 0, t = 164 + str[h][0] + str[a][0], m = (neutral ? 0 : home) + str[h][1] - str[a][1], q = (k) => Array.from({ length: 4 }, () => Math.max(3, Math.round((t + k * m) / 8 + z() * 4.2))); let hp = q(1), ap = q(-1); if (sum(hp) === sum(ap)) hp[3]++;
      truth.set(id, [t, m]); games.push([id++, t0 + i * 5 * 3600, 500 + h, 500 + a, hp, ap, sum(hp), sum(ap), neutral, 3000 + y]); } } }
  return { file: { v: 1, ut: 9, keys: ["acb"], games }, truth, str };
};
const w = world(11), rules = appRules(fs.readFileSync(new URL("../index.html", import.meta.url), "utf8")), P = prepare(w.file), pos = new Map(P.rows.map((g, i) => [g.id, i]));
{
  const K = follow(P), e = [0, 0, 0, 0, 0]; replay(w.file, rules, (t) => { const g = P.rows[pos.get(t.g[0])]; if (!K.until(g.t)) return; const r = K.rate(g), [T, M] = w.truth.get(g.id); e[0]++; e[1] += Math.abs(r.t - T); e[2] += Math.abs(t.live.A + t.live.B - T); e[3] += Math.abs(r.d - M); e[4] += Math.abs(t.live.A - t.live.B - M); }, [LIVE]);
  ok("the ratings come much nearer to the true strength than the live formula", e[0] > 700 && e[1] < 0.55 * e[2] && e[3] < 0.55 * e[4], e.map((v) => Math.round(100 * v / e[0]) / 100));
  const court = (home) => { const L = follow(prepare(world(23, { home }).file)); L.until(4e9); return L.D.base; }; ok("the league's home court is learnt from its games", near(K.D.base, 4, 1.3) && near(court(9), 9, 1.3) && near(court(-1), -1, 1.3), [K.D.base, court(9), court(-1)]);
  const m = pastMiss(w.file, rules); ok("the past games say so as well, in every market", Object.keys(m).length === 14 && Object.values(m).every((c) => c[0] > 700 && c[2] < c[1] && c[3] > 200 && c[5] < c[4]) && near(m.ft[0], e[0], 0), m.ft);
}
/* nothing from the future */
{
  const at = P.rows[700].t, run = (file) => { const p = prepare(file), K = follow(p), out = []; for (const g of p.rows) if (g.t <= at && K.until(g.t)) out.push(K.rate(g)); return JSON.stringify(out); }, other = Object.assign({}, w.file, { games: w.file.games.map((g) => (g[1] + 3.5 * 3600 > at ? [g[0], g[1], g[2], g[3], [40, 40, 40, 40], [5, 5, 5, 5], 160, 20, 0, g[9]] : g)) });
  ok("a game that had not ended yet changes nothing", run(w.file) === run(other)); const third = Object.assign({}, w.file, { games: w.file.games.map((g, i) => (i === 300 ? [g[0], g[1], g[2], g[3], [40, 40, 40, 40], [5, 5, 5, 5], 160, 20, 0, g[9]] : g)) }); ok("a game that had ended does", run(w.file) !== run(third));
  const day = prepare({ games: w.file.games.map((g) => [g[0], Math.floor(g[1] / DAY) * DAY, ...g.slice(2)]) }); ok("a list with days only counts a game from the next day on", day.wait === DAY && P.wait === 3.5 * 3600);
}
/* one step by hand: two teams nobody knows, then a new season */
{
  const K = track(3, MARGIN), g = (t, a, b, y, season, neutral = 0) => ({ t, a, b, y: [160, y], season, neutral }); K.learn(g(0, 0, 1, 3.2, 0)); const v = RATING[MARGIN].spread, all = 1 + 2 * v + 0.03; ok("the first game moves both teams by what is not known about them", near(K.before(g(0, 0, 2, 0, 0)).y - K.base, 0) && near(K.base, 3.2), K.base);
  K.learn(g(DAY, 0, 1, 23.2, 0)); const a = K.before(g(DAY, 0, 2, 0, 0)).y - K.base; ok("a clear win lifts the winner and lowers the loser as much", a > 3 && near(a, K.base - K.before(g(DAY, 1, 2, 0, 0)).y, 0.2) && near(all, 1.73), [a, K.base]);
  const b = K.before(g(DAY, 0, 2, 0, 1)).y - K.base; ok("a new season keeps a part of it", near(b, a * RATING[MARGIN].keep, 1e-6), [a, b]); ok("on neutral ground there is no home court", near(K.before(g(DAY, 0, 2, 0, 0, 1)).y, a, 1e-9)); ok("a team without a game counts as average", near(K.before(g(DAY, -1, -1, 0, 0)).y, K.base));
  const wild = (y) => { const L = track(2, TOTAL), g = (i, t) => ({ t: i * DAY, a: 0, b: 1, y: [t, 0], season: 0 }); for (let i = 0; i < 6; i++) L.learn(g(i, 160 + (i % 3) * 4)); L.learn(g(6, y)); return L.before(g(7)).y; }; ok("one absurd score cannot throw a rating far", near(wild(700), wild(300)) && wild(300) > wild(170) + 1, [wild(170), wild(300), wild(700)]);
}
/* the app's saved predictions: known by their last ten games, rated as of the time they were made, from the app's own side */
{
  const g = w.file.games[w.file.games.length - 3], ended = (t) => w.file.games.filter((v) => v[1] + 3.5 * 3600 <= t), list = (id, mine) => ended(g[1]).filter((v) => v[2] === id || v[3] === id).reverse().slice(0, 10).map((v) => sum((v[2] === id) === mine ? v[4] : v[5]));
  const rec = (a, b) => ({ league: "acb", eventId: String(g[0]), eventIdVerified: true, eventDateMs: g[1] * 1000, omegaCtx: { series: { ft: { aS: list(a, true), aA: list(a, false), bS: list(b, true), bA: list(b, false) } } } }), hours = (h) => (g[1] - h * 3600) * 1000, A = rec(g[2], g[3]), B = rec(g[3], g[2]);
  const one = rateSaved(w.file, rules, [{ b: A, at: hours(1) }, { b: B, at: hours(1) }]), K = follow(P); K.until(g[1] - 3600); const want = K.rate(P.rows[pos.get(g[0])]);
  ok("a saved prediction gets the rating of that moment", one.size === 2 && one.get(A).n === 40 && JSON.stringify(one.get(A).rate) === JSON.stringify(want), [one.get(A), want]); ok("and its mirror image when the app's first team was the visitor", one.get(B).rate.d === -want.d && one.get(B).rate.m === -want.m && one.get(B).rate.t === want.t);
  const early = follow(P); early.until(g[1] - 60 * 3600); ok("made two and a half days before: later games do not count", JSON.stringify(rateSaved(w.file, rules, [{ b: A, at: hours(60) }]).get(A).rate) === JSON.stringify(early.rate(P.rows[pos.get(g[0])])) && JSON.stringify(early.rate(P.rows[pos.get(g[0])])) !== JSON.stringify(want));
  const strange = rec(g[2], g[3]); strange.omegaCtx.series.ft.aS = strange.omegaCtx.series.ft.aS.map((v) => v + 1); ok("a prediction with other last games is left out", rateSaved(w.file, rules, [{ b: strange, at: hours(1) }]).size === 0);
}
/* the games to come */
{
  const now = (w.file.games[w.file.games.length - 1][1] + 10 * 3600) * 1000, t = now / 1000 + DAY, file = Object.assign({}, w.file, { next: [[9001, t, 501, 502, "One", "Two", 0, 5025], [9002, t, 501, 777, "One", "Newcomer", 1, 9999], [9003, now / 1000 - 9 * 3600, 503, 504, "Old", "Game", 0, 5025]] }), r = rateNext(file, now), K = follow(P); K.until(now / 1000);
  const same = K.rate({ t, a: P.team.get(501), b: P.team.get(502), neutral: 0, season: P.season.get(5025), quarters: true }), g = r.games[0], mine = w.file.games.filter((v) => v[2] === 501 || v[3] === 501).reverse()[0];
  ok("a coming game has the same numbers as a past one would", r.games.length === 2 && r.keys[0] === "acb" && g[0] === 9001 && g[4] === same.t && g[5] === same.d && g[6] === same.f && g[7] === same.m && r.h === same.h && JSON.stringify(r.q) === JSON.stringify(same.q), [g, same]);
  ok("with the last results of both teams, newest first", g[10].length === 8 && g[10][0] === sum(mine[2] === 501 ? mine[4] : mine[5]) && g[10][1] === sum(mine[2] === 501 ? mine[5] : mine[4]) && g[8] > 20, g); const fresh = K.rate({ t, a: P.team.get(501), b: -1, neutral: 1, season: 99, quarters: true }); ok("a newcomer is named as one and counts as average", r.games[1][4] === fresh.t && r.games[1][5] === fresh.d && r.games[1][8] === 0 && r.games[1][11].length === 0 && r.games[1][9] === 1);
  ok("no game to come, nothing to store", rateNext(w.file, now) === null);
}
/* the season lists give the coming games as well */
{
  const now = Date.UTC(2026, 11, 22, 6), u = (h) => Math.floor(now / 1000) + h * 3600, team = (id) => ({ uid: id, name: "T" + id }), m = (id, h, x) => Object.assign({ _id: id, time: { uts: u(h) }, teams: { home: team(1), away: team(2) }, numberofperiods: 4 }, x), done = { result: { home: 80, away: 70 }, periods: { p1: { home: 20, away: 10 }, p2: { home: 20, away: 20 }, p3: { home: 20, away: 20 }, p4: { home: 20, away: 20 } } };
  ok("a coming game is known by id, time, teams and ground", JSON.stringify(packNext(m(5, 30, { neutralground: true }), 77, now)) === JSON.stringify([5, u(30), 1, 2, "T1", "T2", 1, 77])); ok("too far away, long over or called off: left out", [m(1, 300), m(2, -20), m(3, 5, { postponed: true }), m(4, 5, { canceled: true }), {}, null].every((v) => packNext(v, 77, now) === null));
  const ask = async (p) => (/^stats_season_fixtures2\/77$/.test(p) ? { _pages: 1, data: { _utid: 9, name: "Cup 26/27", matches: [m(1, -50, done), m(2, 20), m(3, 400)] } } : null), s = await readSeason(ask, 77, now), f = await fill(ask, 9, [77], { older: true, seasons: {} }, null, now);
  ok("a finished game is stored, the next one is listed", s.games.length === 1 && s.next.length === 1 && s.next[0][0] === 2 && f.file.next.length === 1 && f.file.games.length === 1, f);
}
/* the judge: made-up lines that miss the truth, ratings that know it, an app number that does not */
const T0 = Date.UTC(2026, 11, 22, 8), rowsOf = (seed, games, from, skill) => {
  let s = seed; const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }, z = () => (rnd() + rnd() + rnd() + rnd() + rnd() + rnd() - 3) * 1.41, rows = [], rated = {};
  for (let i = 0; i < games; i++) { const t = 160 + z() * 8, d = z() * 8, k = "acb|" + seed + "-" + i, cap = from + i * 36e5, line = Math.round(t + 0.5 + 0.002 * d * d + z() * 4) + 0.5, real = Math.round(t + 0.5 + z() * 14), rate = { t: Math.round((skill ? t : line + z() * 4) * 100) / 100, d: Math.round(d * 100) / 100, h: 0.5 }, app = line + z() * 6;
    rated[k] = rate; rows.push({ key: k + "|ft", eventKey: k, league: "acb", market: "ft", line, edge: app - line, baseProjection: app, side: app > line ? "OVER" : "UNDER", decision: "PLAY", reason: "", gateOk: true, decisionOk: true, buffer: null, capturedAtMs: cap, eventMs: cap + 6 * 36e5, actual: real, winProbability: 0.6, oldChance: 0.6 }); }
  return { rows, rated };
};
const both = (a, b) => ({ rows: a.rows.concat(b.rows), rated: { v: 1, id: "r1", at: T0, games: Object.assign({}, a.rated, b.rated) } }), start = E.ratedReport(rowsOf(3, 400, T0 - 420 * 36e5, true).rows, { v: 1, id: "r1", at: T0, games: rowsOf(3, 400, T0 - 420 * 36e5, true).rated }, null, T0);
ok("every line is judged from the side the ratings take", start.before.picks[0].n > 0.95 * start.before.n, [start.before.picks[0].n, start.before.n]);
ok("the first run starts the test and changes no pick", start.state === "TESTING" && start.sinceMs === T0 && start.test.n === 0 && start.before.n > 300 && start.changed.key === "ratings:chance" && start.changed.from === "NEW" && /0 of 300 new games/.test(start.needs.join()), start.needs);
ok("on the older lines the ratings come nearer than the line and the app's own number", start.missAll.ratings < start.missAll.line && start.missAll.ratings < start.missAll.app && start.share.part > 0.7 && start.share.part < 1.3, [start.missAll, start.share]);
const later = T0 + 500 * 36e5, good = both(rowsOf(3, 400, T0 - 420 * 36e5, true), rowsOf(5, 420, T0 + 36e5, true)), yes = E.ratedReport(good.rows, good.rated, start, later), poor = both(rowsOf(3, 400, T0 - 420 * 36e5, false), rowsOf(5, 420, T0 + 36e5, false)), no = E.ratedReport(poor.rows, poor.rated, start, later);
ok("ratings that know more than the line pass on 300 new games", yes.state === "PASSED" && yes.sinceMs === T0 && yes.test.games >= 300 && yes.test.vsFair < 0 && yes.test.vsFormula < 0 && yes.test.picks[3].won > 0.56 && yes.changed.to === "PASSED", [yes.needs, yes.test]);
ok("ratings that know nothing do not", no.state === "TESTING" && no.needs.length > 0 && Math.abs(no.params.trust.ft) < 0.15, [no.needs, no.params.trust]);
const few = both(rowsOf(3, 400, T0 - 420 * 36e5, true), rowsOf(5, 120, T0 + 36e5, true)), short = E.ratedReport(few.rows, few.rated, start, later); ok("too few new games: it goes on testing", short.state === "TESTING" && /of 300 new games/.test(short.needs.join()));
const other = E.ratedReport(good.rows, Object.assign({}, good.rated, { id: "r2" }), yes, later); ok("a changed way of rating starts a new test", other.state === "TESTING" && other.sinceMs === later && other.test.n === 0 && other.history.length === 1); ok("no file, no judgement", E.ratedReport(good.rows, null, yes, later) === null && E.ratedReport(good.rows, { v: 2, id: "x", games: {} }, yes, later) === null);
const hc = rowsOf(9, 60, T0 - 100 * 36e5, true), hr = hc.rows.map((r) => Object.assign({}, r, { key: r.eventKey + "|handicap", market: "handicap", line: -3.5, edge: 1, side: "TEAM_A", actual: Math.round(hc.rated[r.eventKey].d) })), hd = E.ratedReport(hr, { v: 1, id: "r1", at: T0, games: hc.rated }, null, T0); ok("a handicap is read from the margin", hd.before.n > 40 && hd.before.picks[0].won > 0.9, hd.before.picks[0]);

/* the whole learner */
{
  const { league } = require("../tools/pooling-sim.js"), slim = [].concat(league("s1", "stable", 300, 11, 0), league("s2", "stable", 300, 12, 0)).map((b) => E.slimBatch(JSON.parse(JSON.stringify(b)))), flat = E.flatten(slim), games = {}; flat.forEach((r) => { if (r.actual > 0 && r.market === "ft") games[r.eventKey] = { t: r.actual, d: 2, h: 0.49 }; });
  const at = Date.UTC(2026, 8, 1), a = E.runAll(slim, { nowMs: at, rated: { v: 1, id: "r1", at, games } }), b = E.runAll(slim, { nowMs: at, promotions: a.promotions }), c = E.runAll(slim, { nowMs: at });
  ok("the report carries the ratings and the registry keeps their state", a.ratings && a.ratings.games === Object.keys(games).length && a.promotions.rated.v === E.RATED_ID + "/r1" && a.promotions.rated.state === "TESTING" && a.promotionChanges.some((x) => x.key === "ratings:chance"), a.ratings && a.ratings.needs);
  ok("a run without the file leaves that state as it is", b.ratings === null && JSON.stringify(b.promotions.rated) === JSON.stringify(a.promotions.rated) && c.ratings === null && !c.promotions.rated);
  const cut = (r) => JSON.stringify([r.experiments, r.honest, Object.values(r.promotions.entries)]); ok("nothing else in the learner changes by it", cut(a) === cut(c));
  ok("the stored state is small", JSON.stringify(a.promotions.rated).length < 6000, JSON.stringify(a.promotions.rated).length);
}
const store = { v: 1, id: "r1", games: { "acb|1": { t: 160, d: 1, h: 0.5 } } }, srv = http.createServer((q, r) => { if (/rated\.json\.gz$/.test(decodeURIComponent(q.url)) && q.headers.authorization === "Bearer key") return r.end(zlib.gzipSync(JSON.stringify(store))); r.statusCode = 404; r.end("{}"); }); await new Promise((f) => srv.listen(0, "127.0.0.1", f));
const env = { CF_TOKEN: "key", CF_ACC: "acc", CF_API: "http://127.0.0.1:" + srv.address().port }; ok("the learner's job reads the ratings straight from the storage, and goes on without them", (await JOB.ratedGames(env)).id === "r1" && (await JOB.ratedGames(Object.assign({}, env, { CF_TOKEN: "other" }))) === null && (await JOB.ratedGames({})) === null); srv.close();
const job = fs.readFileSync(new URL("../tools/evidence-job.js", import.meta.url), "utf8"), yml = fs.readFileSync(new URL("../.github/workflows/backtest.yml", import.meta.url), "utf8"); ok("every run that may change something gets them, and they are made new every day", (job.match(/advancePromotions: promotions !== undefined, past, rated/g) || []).length === 3 && /ratings\|replay\|daily\) node tools\/ratings-job\.mjs/.test(yml));
console.log("team ratings: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
