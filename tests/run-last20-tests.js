#!/usr/bin/env node
/* Step 5 Last-20 test harness. Extracts the EXACT shipped BB-HIST-LAST20-V1 block
   from index.html. Run: node tests/run-last20-tests.js */
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const repoRoot = path.resolve(__dirname, "..");
const html = fs.readFileSync(path.join(repoRoot, "index.html"), "utf8");

function extract(beginMarker, endMarker) {
  const a = html.indexOf(beginMarker);
  const b = html.indexOf(endMarker, a);
  if (a < 0 || b < 0) throw new Error("markers not found: " + beginMarker);
  return html.slice(a, b + endMarker.length);
}
const last20Source = extract("/* === BB-HIST-LAST20-V1 BEGIN === */", "/* === BB-HIST-LAST20-V1 END === */");

let passed = 0, failed = 0;
const failures = [];
function t(name, cond, detail) {
  if (cond) { passed++; }
  else { failed++; failures.push({ name, detail: detail === undefined ? null : detail }); }
}

function makeSandbox() {
  const lsStore = new Map();
  const sb = {
    console: { log() {}, warn() {}, error() {} },
    Date, JSON, Math, Object, Array, Number, String, RegExp, Error, Promise, Symbol,
    isFinite, parseInt, parseFloat, queueMicrotask
  };
  sb.globalThis = sb;
  sb.localStorage = {
    getItem: k => (lsStore.has(k) ? lsStore.get(k) : null),
    setItem: (k, v) => { lsStore.set(k, String(v)); },
    removeItem: k => { lsStore.delete(k); }
  };
  return { sb, lsStore };
}

function freshApi() {
  const { sb } = makeSandbox();
  vm.createContext(sb);
  vm.runInContext(last20Source, sb);
  return { api: sb.BBLast20, sb };
}

const DAY = 86400000;
const now = Date.now();
function game(id, daysAgo, hs, as, extra) {
  return Object.assign({
    id: String(id),
    completedAt: now - daysAgo * DAY,
    homeAway: "home",
    homeScore: hs,
    awayScore: as,
    opponent: "Opp " + id,
    leagueKey: "nba",
    seasonId: "2026",
    provider: "espn-api-backfill",
    verified: true
  }, extra || {});
}

/* ---- l1: merge-only, idempotent, ordering ---- */
suite1();
function suite1() {
  const { api } = freshApi();

  const r1 = api.recordGames("nba", "t1", [game("a", 10, 100, 90), game("b", 5, 95, 93)]);
  t("l1-1: valid finished games are recorded", r1.ok === true && r1.added === 2 && r1.size === 2, r1);
  const w1 = api.getWindow("nba", "t1");
  t("l1-2: window is ordered newest-played first", w1.length === 2 && w1[0].id === "b" && w1[1].id === "a", w1.map(g => g.id));

  const r2 = api.recordGames("nba", "t1", [game("a", 10, 100, 90)]);
  t("l1-3: re-delivering the same game id is idempotent (no duplicate)", r2.added === 0 && api.getWindow("nba", "t1").length === 2, r2);

  const r3 = api.recordGames("nba", "t1", [game("a", 10, 100, 90, { verified: false })]);
  t("l1-4: an unverified re-delivery cannot un-verify a stored game", api.getWindow("nba", "t1").find(g => g.id === "a").verified === true, null);

  const est = api.recordGames("nba", "t2", [game("e1", 3, 80, 70, { completedAt: null, scheduledAt: now - 3 * DAY, verified: false })]);
  const estGame = api.getWindow("nba", "t2")[0];
  t("l1-5: a scheduled-only game is kept with completedAtKnown=false", est.ok === true && estGame && estGame.completedAtKnown === false, estGame);
  api.recordGames("nba", "t2", [game("e1", 3, 80, 70)]);
  const upgraded = api.getWindow("nba", "t2")[0];
  t("l1-6: a later delivery with a real completion time upgrades the record", upgraded.completedAtKnown === true && Math.round((now - upgraded.playedAt) / DAY) === 3, upgraded);

  t("l1-7: separate teams never share a window", api.getWindow("nba", "t1").length === 2 && api.getWindow("nba", "t2").length === 1, null);
  const cross = api.recordGames("euroleague", "t1", [game("x", 1, 70, 60)]);
  t("l1-8: the same team id in another league has its own window", cross.ok === true && api.getWindow("euroleague", "t1").length === 1 && api.getWindow("nba", "t1").length === 2, cross);
}

/* ---- l2: the window only accepts real played games ---- */
suite2();
function suite2() {
  const { api } = freshApi();

  const bad = api.recordGames("nba", "t1", [
    game("no_score", 4, null, null),
    game("zero_zero", 4, 0, 0),
    game("future", -3, 100, 90),
    game("no_date", 4, 100, 90, { completedAt: null, scheduledAt: null }),
    game("no_id", 4, 100, 90, { id: "" })
  ]);
  t("l2-1: postponed/0-0/future/dateless/id-less records never enter the window", bad.added === 0 && api.getWindow("nba", "t1").length === 0, { r: bad, w: api.getWindow("nba", "t1") });

  const ok = api.recordGames("nba", "t2", [game("g1", 2, 88, 80, { homeAway: "away" })]);
  t("l2-2: an away game with a real score is kept", ok.added === 1, ok);
}

/* ---- l3: one 20-game window, L5/L10/L15/L20 are views of it ---- */
suite3();
function suite3() {
  const { api } = freshApi();

  const games = [];
  for (let i = 0; i < 25; i++) games.push(game("g" + i, 30 - i, i % 2 === 0 ? 100 : 80, i % 2 === 0 ? 90 : 110));
  const r = api.recordGames("nba", "t1", games);
  t("l3-1: more than 20 delivered games are capped at exactly 20", r.ok === true && api.getWindow("nba", "t1").length === 20, r);

  const w = api.getWindow("nba", "t1");
  t("l3-2: the cap keeps the NEWEST 20 (g5..g24), oldest delivered games fall off", w[0].id === "g24" && w[19].id === "g5", w.map(g => g.id));

  const v = api.views("nba", "t1");
  t("l3-3: all four views come from the same window", v.l5.size === 5 && v.l10.size === 10 && v.l15.size === 15 && v.l20.size === 20, { l5: v.l5.size, l10: v.l10.size, l15: v.l15.size, l20: v.l20.size });
  t("l3-4: L5 is the newest slice of L20", JSON.stringify(v.l5.games.map(g => g.id)) === JSON.stringify(v.l20.games.slice(0, 5).map(g => g.id)), null);

  t("l3-5: view win/loss math is correct", v.l20.wins === 10 && v.l20.losses === 10 && v.l5.wins === 3 && v.l5.losses === 2, { w: v.l20.wins, l: v.l20.losses, w5: v.l5.wins, l5: v.l5.losses });
  t("l3-6: points for/against are oriented to the team, not the home side", v.l20.pointsFor === 100 * 10 + 80 * 10 && v.l20.pointsAgainst === 90 * 10 + 110 * 10, { pf: v.l20.pointsFor, pa: v.l20.pointsAgainst });

  const homeSplit = api.getWindow("nba", "t1").filter(g => g.homeAway === "home").length;
  t("l3-7: home/away/neutral counts are tracked per view", v.l20.home === homeSplit && v.l20.home + v.l20.away + v.l20.neutral === 20, v.l20);
}

/* ---- l4: cross-season rolling + honest incompleteness ---- */
suite4();
function suite4() {
  const { api } = freshApi();

  api.recordGames("ncaa", "t1", [
    game("new1", 10, 90, 80, { seasonId: "2027" }),
    game("new2", 20, 85, 84, { seasonId: "2027" }),
    game("old1", 200, 70, 60, { seasonId: "2026" }),
    game("old2", 210, 75, 74, { seasonId: "2026" })
  ]);
  const w = api.getWindow("ncaa", "t1");
  t("l4-1: the window rolls across season boundaries without dropping valid games", w.length === 4 && w[0].id === "new1" && w[3].id === "old2", w.map(g => g.id + ":" + g.seasonId));
  t("l4-2: every game keeps its true season id", w.find(g => g.id === "old1").seasonId === "2026" && w.find(g => g.id === "new1").seasonId === "2027", null);

  const v = api.views("ncaa", "t1");
  t("l4-3: fewer than 20 real games is reported honestly (L20 size=4, complete=false)", v.l20.size === 4 && api.coverage("ncaa", "t1").complete === false && api.coverage("ncaa", "t1").size === 4, api.coverage("ncaa", "t1"));

  const r = api.recordGames("", "", [game("z", 1, 1, 0)]);
  t("l4-4: a record with no league/team identity is rejected, not guessed", r.ok === false, r);
}

/* ---- l5: persistence is real, corruption is survivable, quota failure is honest ---- */
suite5();
function suite5() {
  const { sb } = makeSandbox();
  vm.createContext(sb);
  vm.runInContext(last20Source, sb);
  const api = sb.BBLast20;
  api.recordGames("nba", "t1", [game("p1", 1, 100, 90)]);
  const saved = JSON.parse(sb.localStorage.getItem("BB_LAST20_V1"));
  t("l5-1: the window is persisted to localStorage", saved && saved.schema === "bb-last20-v1" && saved.teams["nba|t1"].length === 1, saved);

  const api2 = (function () {
    const { sb: sb2 } = makeSandbox();
    sb2.localStorage.setItem("BB_LAST20_V1", sb.localStorage.getItem("BB_LAST20_V1"));
    vm.createContext(sb2);
    vm.runInContext(last20Source, sb2);
    return sb2.BBLast20;
  })();
  const w2 = api2.getWindow("nba", "t1");
  t("l5-2: a fresh page load reads the persisted window back", w2.length === 1 && w2[0].id === "p1", w2);

  const { sb: sb3 } = makeSandbox();
  sb3.localStorage.setItem("BB_LAST20_V1", "{corrupt json!!");
  vm.createContext(sb3);
  vm.runInContext(last20Source, sb3);
  t("l5-3: a corrupt store starts clean instead of crashing at boot", Array.isArray(sb3.BBLast20.getWindow("nba", "t1")) && sb3.BBLast20.getWindow("nba", "t1").length === 0, null);

  const { sb: sb4 } = makeSandbox();
  sb4.localStorage.setItem = () => { throw new Error("QuotaExceededError"); };
  vm.createContext(sb4);
  vm.runInContext(last20Source, sb4);
  const r4 = sb4.BBLast20.recordGames("nba", "t1", [game("q1", 1, 50, 40)]);
  t("l5-4: a failed durable write is reported ok=false, never silently accepted", r4.ok === false, r4);
}

/* ---- l6: no SofaScore, no step-4 engine references ---- */
suite6();
function suite6() {
  t("l6-1: the Last-20 block never references the banned history provider", /sofascore/i.test(last20Source) === false, null);
  t("l6-2: the Last-20 block performs no network fetch of its own", last20Source.indexOf("fetch(") === -1 && last20Source.indexOf("XMLHttpRequest") === -1, null);
}

console.log("");
if (failed) {
  console.log("FAILED: " + failed);
  failures.forEach(f => console.log("  - " + f.name + (f.detail !== null ? " :: " + JSON.stringify(f.detail).slice(0, 300) : "")));
  process.exit(1);
}
console.log("last20 tests: " + passed + " passed, " + failed + " failed");
