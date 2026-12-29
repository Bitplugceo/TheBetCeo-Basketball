/* LOCKED NOTES of the second round: LOCKED #1560 (issue 1082) */
/* Past seasons: which games are kept, how older seasons are found, and that a finished season is read only once. Test data only, no network.
   Run: node tests/bb-season-store.test.mjs */
import { packGame, readSeason, fill, source, rivals, SINCE } from "../tools/season-store.mjs"; import { appLeagues } from "../tools/backtest-job.mjs"; import fs from "fs";
let pass = 0, fail = 0; const ok = (name, c, extra) => { if (c) pass++; else { fail++; console.log("  FAIL " + name + (extra === undefined ? "" : " — " + JSON.stringify(extra))); } };
const DAY = 86400, now = Date.UTC(2026, 11, 22), s0 = now / 1000;
/* one game in the source's own form (taken from a real answer) */
const game = (id, t, h, a, H, A, o) => Object.assign({ _doc: "match", _id: id, teams: { home: { uid: h, name: "T" + h }, away: { uid: a, name: "T" + a } }, postponed: false, walkover: false, retired: false, disqualified: false, neutralground: false, canceled: false, numberofperiods: 4,
  periods: Object.fromEntries([["ft", { home: H.reduce((x, y) => x + y, 0), away: A.reduce((x, y) => x + y, 0) }], ...H.map((v, i) => ["p" + (i + 1), { home: v, away: A[i] }])]), result: { home: H.reduce((x, y) => x + y, 0), away: A.reduce((x, y) => x + y, 0), period: "nt" }, time: { uts: t } }, o);
const g = game(7, s0, 5, 6, [14, 21, 22, 21], [15, 20, 20, 24]);
ok("a finished game is kept with its quarters", JSON.stringify(packGame(g, 9)) === JSON.stringify([7, s0, 5, 6, [14, 21, 22, 21], [15, 20, 20, 24], 78, 79, 0, 9]), packGame(g, 9));
const ot = game(8, s0, 5, 6, [24, 26, 23, 25], [28, 22, 27, 21], { result: { home: 122, away: 120, period: "ot" }, neutralground: true }), po = packGame(ot, 9);
ok("overtime keeps both scores, and neutral ground is marked", po && po[6] === 122 && po[7] === 120 && po[8] === 3 && po[4].reduce((x, y) => x + y) === 98, po);
const two = packGame(game(9, s0, 5, 6, [27, 46], [43, 43], { numberofperiods: 2 }), 9); ok("a league with two halves keeps two periods", two && two[4].length === 2, two);
for (const [name, o] of [["a walkover", { walkover: true }], ["a postponed game", { postponed: true }], ["a cancelled game", { canceled: true }], ["a score below its quarters", { result: { home: 60, away: 79 } }], ["a different final without a draw after four quarters", { result: { home: 88, away: 79 } }], ["a game without a result", { result: { home: null, away: null } }], ["a game without quarters", { periods: { ft: { home: 78, away: 79 } } }], ["a game of a team against itself", { teams: { home: { uid: 5 }, away: { uid: 5 } } }]]) ok(name + " is left out", packGame(Object.assign({}, g, o), 9) === null);

/* a made-up source: one running season, two finished ones, one older than wanted; the lists name only their own season */
const teams = [11, 12, 13, 14], season = (sid, from, days, ended) => { const m = []; let id = sid * 1000; for (let d = 0; d < days; d++) for (let k = 0; k < 2; k++) { const h = teams[(d + k) % 4], a = teams[(d + k + 1 + (d % 3)) % 4]; if (h !== a) m.push(game(++id, from + d * DAY, h, a, [20 + d % 5, 20, 21, 22], [18, 19 + k, 20, 23])); } if (!ended) m.push(game(++id, s0 + DAY, 11, 12, [1, 1, 1, 1], [1, 1, 1, 1], { result: { home: null, away: null }, periods: null })); return { _id: String(sid), _utid: 77, name: "Test League " + { 1: "20/21", 2: "24/25", 3: "25/26", 4: "26/27" }[sid], end: { uts: ended ? from + days * DAY : s0 + 90 * DAY }, matches: m }; };
const seasons = { 1: season(1, Date.UTC(2020, 9, 1) / 1000, 60, true), 2: season(2, Date.UTC(2024, 9, 1) / 1000, 100, true), 3: season(3, Date.UTC(2025, 9, 1) / 1000, 100, true), 4: season(4, Date.UTC(2026, 9, 1) / 1000, 80, false) };
let asked = [], dead = new Set();
const answer = (path) => { asked.push(path); if (dead.has(path)) return { status: 200, ok: true, text: async () => JSON.stringify({ doc: [{ event: "exception", data: {} }] }) }; let data = null, pages = 1; const p = path.split("/");
  if (p[0] === "stats_season_fixtures2") { const s = seasons[p[1]]; if (s) { pages = Math.ceil(s.matches.length / 60); const n = Number(p[2] || 1); data = Object.assign({}, s, { matches: s.matches.slice((n - 1) * 60, n * 60) }); } }
  if (p[0] === "stats_team_lastx") data = { matches: [4, 3].flatMap((sid) => seasons[sid].matches.filter((m) => m.result.home && (m.teams.home.uid === Number(p[1]) || m.teams.away.uid === Number(p[1]))).map((m) => Object.assign({}, m, { _utid: 77, _seasonid: sid }))).concat([Object.assign({}, g, { _utid: 99, _seasonid: 500 })]) };
  if (p[0] === "stats_team_versus") data = { matches: [3, 2, 1].flatMap((sid) => seasons[sid].matches.slice(0, 2).map((m) => Object.assign({}, m, { _utid: 77, _seasonid: sid }))) };
  return { status: 200, ok: true, text: async () => JSON.stringify({ doc: [data ? { event: "x", _pages: pages, data } : { event: "exception", data: {} }] }) }; };
const src = source({ fetch: async (url) => answer(url.split("/gismo/")[1]), wait: async () => {} });
const s2 = await readSeason(src.ask, 2); ok("a season of several pages is read whole", s2 && s2.all && s2.listed === seasons[2].matches.length && asked.length === Math.ceil(seasons[2].matches.length / 60), [s2 && s2.listed, asked]);
dead.add("stats_season_fixtures2/2/3"); const part = await readSeason(src.ask, 2); ok("a missing page is noticed", part && part.all === false); dead.clear();
asked = []; const one = await fill(src.ask, 77, [4], null, null, now), n = one && Object.keys(one.note.seasons).sort().join();
ok("the older seasons are found, down to the first wanted one", n === "2,3,4", n); ok("only games since the first wanted day are kept, in order of time", one.file.games.every((x, i, a) => x[1] >= SINCE && (!i || a[i - 1][1] <= x[1])) && one.file.games.length === [2, 3, 4].reduce((a, k) => a + seasons[k].matches.filter((m) => m.result.home).length, 0), one.file.games.length);
ok("finished seasons are noted as done, the running one is not", one.note.seasons[2].done && one.note.seasons[3].done && !one.note.seasons[4].done); ok("the name is kept without its year", one.note.name === "Test League", one.note.name);
seasons[4].matches[seasons[4].matches.length - 1] = game(4999, s0 + DAY, 11, 12, [30, 30, 30, 30], [20, 20, 20, 20]); asked = [];
const next = await fill(src.ask, 77, [4], one.note, one.file, now + 2 * DAY * 1000); ok("the next run reads the running season only", asked.length > 0 && asked.every((p) => p.startsWith("stats_season_fixtures2/4")), asked);
ok("and adds its new game without losing or doubling an old one", next.file.games.length === one.file.games.length + 1 && new Set(next.file.games.map((x) => x[0])).size === next.file.games.length, [one.file.games.length, next.file.games.length]);
const other = await fill(src.ask, 78, [4], null, null, now); ok("a season of another competition is not mixed in", other === null);
let calls = 0; const no = source({ fetch: async () => { calls++; return { status: 403, ok: false }; }, wait: async () => {} }); let why = ""; try { for (let i = 0; i < 9; i++) await no.ask("x/" + i); } catch (e) { why = e.message; } ok("a source that refuses is left alone", /refuses/.test(why) && calls === 5, [why, calls]);
ok("the teams that met most often come first", rivals(one.file.games).pairs.length > 2 && rivals(one.file.games).teams.length === 4);
{ const l = [[11, 12], [11, 14], [12, 11], [13, 11], [11, 13], [12, 13], [11, 12]].map(([h, a], i) => [i, i, h, a]); ok("and in the right order", JSON.stringify(rivals(l)) === JSON.stringify({ pairs: ["11/12", "11/13", "11/14", "12/13"], teams: [11, 12, 13, 14] }), rivals(l)); }
const L = appLeagues(fs.readFileSync(new URL("../index.html", import.meta.url), "utf8")); ok("the app's own league list is read", L.size > 250 && L.get(132).keys.includes("nba") && L.get(132).sids.length >= 2 && L.get(648).keys[0] === "ncaa", L.size);
console.log("past seasons: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
