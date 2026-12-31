/* One league average and one spread for every device. Two phones that have loaded different games must give one game the same numbers; a saved prediction
   brings the average it was made with; a league the server does not know, and a look back, go on as before. Also the job's own sums. Test data only; no
   real network. Run: node tests/bb-page-league-base.test.mjs */
import { createRequire } from "module"; const require = createRequire(import.meta.url); const { chromium } = require("playwright");
import path from "path"; import zlib from "zlib"; import { fileURLToPath } from "url"; import { baseSums, basesOf } from "../tools/ratings-job.mjs"; import { levelOf } from "../tools/backtest-core.mjs";
const dir = path.dirname(fileURLToPath(import.meta.url)); let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log("  FAIL " + n + (x === undefined ? "" : " — " + JSON.stringify(x).slice(0, 500))); } }, near = (a, b, d = 0.006) => Math.abs(a - b) <= d;
const NOW = Date.now(), DAY = 86400, s = (days) => Math.floor(NOW / 1000 - days * DAY), sum = (v) => v.reduce((x, y) => x + y, 0);

/* the job: 60 games of two teams with known points, one old game, one that has not ended, one competition under a double name */
{
  const row = (id, t, h, a, hp, ap) => [id, t, h, a, hp, ap, sum(hp) + 7, sum(ap), 0, 1], games = []; for (let i = 0; i < 60; i++) games.push(row(i, s(100 - i), 1, 2, i % 2 ? [20, 20, 25, 25] : [22, 22, 27, 27], [15, 20, 20, 15]));
  const all = [row(900, s(160), 1, 2, [90, 90, 90, 90], [90, 90, 90, 90]), ...games, row(901, s(0.02), 1, 2, [90, 90, 90, 90], [90, 90, 90, 90])], b = baseSums({ games: all }, NOW), one = basesOf([[["x", "x"], b]]).x;
  ok("average of a team in regular time and in both halves; the overtime points, an old game and one still running do not count", one[0] === 60 && near(one[1], (94 + 70) / 2) && near(one[2], (42 + 35) / 2) && near(one[3], (52 + 35) / 2), one);
  ok("the spread is that of each team around its own average", near(one[4], Math.sqrt(60 * 16 / (59 + 59)), 0.01), [one[4], Math.sqrt(60 * 16 / 118)]);
  const second = Array.from({ length: 20 }, (_, i) => row(100 + i, s(50 - i), 1, 2, [30, 30, 30, 30], [25, 25, 25, 25])), two = basesOf([[["x"], b], [["x", "y"], baseSums({ games: second }, NOW)]]); ok("two competitions under one league are put together; a league with few games gives only their number", two.x[0] === 80 && near(two.x[1], 89) && near(two.x[2], 42.63, 0.01) && near(two.x[3], 46.38, 0.01) && near(two.x[4], 2.48, 0.01) && two.y.length === 1 && two.y[0] === 20, two);
  const young = basesOf([[["y"], baseSums({ games: second }, NOW)], [["none"], baseSums({ games: [] }, NOW)]], () => 160), old = basesOf([[["x"], b]], () => 160).x; ok("a league with few games: its games mixed with the typed average, which counts like 30 games; no game, no row", near(young.y[1], (20 * 110 + 30 * 80) / 50) && near(young.y[2], (20 * 55 + 30 * 40) / 50) && young.y[4] === 0 && young.none.length === 1, young); ok("30 games at 170 with a typed 160 give 165", near(2 * levelOf([30 * 170, 0, 0], 60, 160)[0], 165)); ok("with 40 games the typed average is out", near(old[1], 82), old);
  const half = basesOf([[["z"], baseSums({ games: games.map((g) => [g[0], g[1], g[2], g[3], [40, 50], [35, 35], 0, 0, 0, 1]) }, NOW)]]).z; ok("a league that plays two halves", near(half[1], 80) && near(half[2], 37.5) && near(half[3], 42.5), half);
}

const bases = { italy_a2: [300, 78.5, 38.25, 40.25, 12.5], cba: [160, 101, 52, 49, 10.3], poland_1liga: [12], hungary_magyar_kupa: [12, 81.5, 40, 41.5, 0], nba: [434, 112.17, 56.3, 55.87, 11.59] };
const file = { v: 1, id: "1/x", at: NOW, leagues: {}, bases, joined: [{ ut: 777777, name: "Testland - Superliga", sids: [55], periods: 4 }] }, CORS = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" }, browser = await chromium.launch(), errors = [];
/* a phone; pace: how its games score; answer: what the server says to the question for the file */
const phone = async (pace, answer, stored) => {
  const ctx = await browser.newContext(), page = await ctx.newPage(), hits = { n: 0 }; page.on("pageerror", (e) => errors.push(String(e).slice(0, 300)));
  await page.addInitScript((stored) => { localStorage.setItem("BB_LOCK_TOKEN_V2", JSON.stringify({ token: "t".repeat(64), exp: Date.now() + 36e5 })); Object.keys(stored).forEach((k) => localStorage.setItem(k, stored[k])); }, stored || {});
  await page.route("**/*", async (r) => {
    const u = r.request().url(); if (u.startsWith("file:")) return r.continue(); if (r.request().method() === "OPTIONS") return r.fulfill({ status: 204, headers: CORS });
    if (u.includes("/evidence/v1/ratings")) { if (/\/evidence\/v1\/ratings(\?lk=|$)/.test(u)) hits.n++; if (answer === "none") return r.abort(); if (answer === "slow") await new Promise((f) => setTimeout(f, 1500)); return r.fulfill({ status: 200, contentType: "application/gzip", headers: CORS, body: zlib.gzipSync(JSON.stringify(file)) }); }
    return r.abort();
  });
  await page.goto("file://" + path.join(dir, "..", "index.html")); await page.waitForFunction(() => window.bbTeamRatings && typeof bbLeagueTeamScoreBase === "function");
  await page.evaluate((pace) => {
    const games = {}; ["italy_a2", "cba", "poland_1liga", "nba", "norway_blno"].forEach((lg, l) => { for (let i = 0; i < 60; i++) { const q = [0, 1, 2, 3].map((k) => pace + k + (i % 3)), a = q.map((x) => x - 2), k = lg + i, sum = (v) => v.reduce((x, y) => x + y, 0); games[k] = { id: k, utn: lg, ut: String(l), h: "1", a: "2", t: Date.now() - (i + 2) * 864e5, hp: q, ap: a, hr: sum(q), ar: sum(a), rp: 4 }; } });
    window.bbQxStoreLoad = () => ({ games }); window.__mine = (lg) => [bbLeagueTeamScoreBase(lg, 70), bbLeagueTeamScoreBase(lg, 35, "h1"), bbLeagueTeamScoreBase(lg, 35, "h2"), getLeagueVolLimit(lg)].map((x) => Math.round(x * 1000) / 1000);
    ["italy_a2", "norway_blno", "poland_1liga"].forEach((lg, j) => { const ids = Array.from({ length: 40 }, (_, i) => "g" + i); updateLeagueVolCache(lg, ids.map((_, i) => 70 + (i % 2 ? pace : -pace)), ids, "t" + j); });
  }, pace);
  return { page, hits, close: () => ctx.close() };
};
const read = (p, lgs) => p.page.evaluate((lgs) => Object.fromEntries(lgs.map((l) => [l, window.__mine(l)])), lgs), LG = ["italy_a2", "cba", "poland_1liga", "nba", "norway_blno"];
const [A, B, N, K] = await Promise.all([phone(16), phone(24, "slow"), phone(24, "none"), phone(24, "none", { BB_LEAGUE_BASES_V1: JSON.stringify({ at: NOW - 2 * 864e5, b: { italy_a2: [300, 78.5, 38.25, 40.25, 12.5] } }) })]);
{ const x = await A.page.waitForFunction(() => { const o = document.querySelector('#leagueSelect option[value="sr_777777"]'); if (!o) { window.bbTeamRatings.pull(true); return null; } const p = bbEdgeLab.pauseFor("sr_777777", "ft"); if (p.scope === "learner-not-loaded") return null; return { name: o.textContent, periods: getLeagueRegulationPeriods("sr_777777"), min: getLeagueRegulationMinutes("sr_777777"), who: BBAutoParlay.leagueForTournament({ ut: 777777, name: "x" }), byName: BBAutoParlay.leagueForTournament({ name: "Superliga", category: { name: "Testland" }, sport: { name: "Basketball" } }), p }; }, null, { timeout: 20000, polling: 400 }).then((h) => h.jsonValue(), (e) => String(e));
  ok("a league the server says has joined stands in the list, with its format, found by its number alone", x.name === "Testland - Superliga" && x.periods === 4 && x.min === 40 && x.who === "sr_777777" && !x.byName, x); ok("and its picks are held as NO PLAY", x.p && x.p.paused === true && /new league, 0 of 100/.test(x.p.reason), x.p); }

/* before the file is there: each phone has its own numbers; ready() waits for it, also when the answer takes a while */
const before = await Promise.all([read(A, ["italy_a2"]), read(B, ["italy_a2"])]); ok("without the file two phones differ (that was the fault)", before[0].italy_a2[0] !== before[1].italy_a2[0] && before[0].italy_a2[3] !== before[1].italy_a2[3], before);
await Promise.all([A, B, N].map((p) => p.page.evaluate(() => window.bbTeamRatings.ready())));
const [a, b, n] = await Promise.all([read(A, LG), read(B, LG), read(N, LG)]), F = await A.page.evaluate(() => BB_TOTAL_SD_FACTOR);
ok("with it both give the same average for the game and both halves", JSON.stringify(a.italy_a2) === JSON.stringify(b.italy_a2) && a.italy_a2.slice(0, 3).join() === "78.5,38.25,40.25" && a.cba.slice(0, 3).join() === "101,52,49", [a.italy_a2, b.italy_a2]);
ok("and the same spread, from the league's own games", near(a.italy_a2[3], 12.5 * F, 0.002) && near(a.cba[3], 10.3 * F, 0.002), [a.italy_a2[3], 12.5 * F]);
ok("a league with few games: the app's fixed average on both, not what the phone has loaded", a.poland_1liga.slice(0, 3).join() === "70,35,35" && JSON.stringify(a.poland_1liga) === JSON.stringify(b.poland_1liga), [a.poland_1liga, b.poland_1liga]);
{ const y = await Promise.all([read(A, ["hungary_magyar_kupa"]), read(B, ["hungary_magyar_kupa"])]); ok("a league with few games takes the mixed average the server gives", y[0].hungary_magyar_kupa.slice(0, 3).join() === "81.5,40,41.5" && JSON.stringify(y[0]) === JSON.stringify(y[1]) && y[0].hungary_magyar_kupa[3] > 0, y); }
ok("a league the file does not know goes on as before", a.norway_blno[0] !== b.norway_blno[0] && a.norway_blno[0] > 0 && a.norway_blno[3] !== b.norway_blno[3], [a.norway_blno, b.norway_blno]);
ok("a league with a fixed spread keeps it", a.nba[3] === b.nba[3] && near(a.nba[3], 12 * F, 0.002) && a.nba[0] === 112.17, a.nba);
{ const was = await N.page.evaluate(async () => { for (let i = 0; i < 3; i++) await window.bbTeamRatings.ready(); }).then(() => N.hits.n), quick = await N.page.evaluate(async () => { const t = Date.now(); await window.bbTeamRatings.ready(); return Date.now() - t < 200; });
  ok("no answer from the server: as before; after three tries it is left alone for a while", n.italy_a2[0] !== 78.5 && quick && N.hits.n === was && was >= 3 && was <= 4 /* three tries, and the app's own question six seconds after its start */, [n.italy_a2, was, N.hits]); }
const k = await read(K, ["italy_a2", "cba"]); ok("the copy of the last start serves while the server is not reached", k.italy_a2[0] === 78.5 && k.cba[0] !== 101 && await K.page.evaluate(async () => { const t = Date.now(); await window.bbTeamRatings.ready(); return Date.now() - t < 200; }), k);
ok("the phone keeps a small copy for the next start", await A.page.evaluate(() => { const x = localStorage.getItem("BB_LEAGUE_BASES_V1"); return x && x.length < 2000 && JSON.parse(x).b.italy_a2[1] === 78.5; }));
/* a look back at an older game must not use today's average */
const old = await A.page.evaluate(() => { const f = window.bbResolvePredictionCutoffMs; window.bbResolvePredictionCutoffMs = () => Date.now() - 10 * 864e5; const v = window.__mine("italy_a2"); window.bbResolvePredictionCutoffMs = f; return [v, window.__mine("italy_a2")]; }); ok("a look back takes only what was known then", old[0][0] !== 78.5 && old[1][0] === 78.5, old);
/* a saved prediction brings its own numbers, for its own game */
const fast = await A.page.evaluate(() => {
  const ls = document.getElementById("leagueSelect"), sel = document.getElementById("fixtureSelect"), opt = (v) => { const o = document.createElement("option"); o.value = v; sel.appendChild(o); }; ls.value = "italy_a2"; opt("e1"); opt("e2"); sel.value = "e1";
  const snap = window.bbFastRepredict.capture({}, {}); const kept = JSON.stringify(snap.base); snap.base = [250, 77, 37, 40, 11]; window.bbFastRepredict.apply(snap); const one = window.__mine("italy_a2"), other = window.__mine("cba"); sel.value = "e2"; const two = window.__mine("italy_a2"); return { kept, ev: snap.fixture.value, one, other, two };
}); ok("a saved prediction keeps the row it was made with", fast.kept === JSON.stringify(bases.italy_a2) && fast.ev === "e1", fast);
ok("and is worked out again with exactly that row; the next game has today's", fast.one.slice(0, 3).join() === "77,37,40" && fast.other[0] === 101 && fast.two[0] === 78.5, fast);
/* the run itself waits for the file */
const W = await phone(16, "slow"), ran = await W.page.evaluate(async () => { let seen = null; window.bbRunEngineImpl = async () => { seen = window.bbTeamRatings.base("italy_a2"); return "ok"; }; window.__bbFetchBusy = 0; const r = await runEngine(); return [r, seen]; }); ok("a prediction right after the start waits for the file", ran[0] === "ok" && ran[1] && ran[1].ft === 78.5, ran);
ok("no page errors", errors.length === 0, errors);
await browser.close(); console.log((fail ? "FAIL" : "PASS") + " bb-page-league-base: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
