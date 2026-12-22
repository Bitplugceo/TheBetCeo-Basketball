/* One formula for the app and the learner: what it gives, that a saved game gives its own number again, that a wrong
   number is caught, and that a setting is judged by exactly what the app would add. Test data only.
   Run: node tests/bb-formula.test.mjs */
import { createRequire } from "module"; const require = createRequire(import.meta.url);
import fs from "fs"; import path from "path"; import vm from "vm"; import { fileURLToPath } from "url";
const dir = path.dirname(fileURLToPath(import.meta.url)), E = require("../shared/bb-evidence-engine.js");
let pass = 0, fail = 0; const ok = (name, c, extra) => { if (c) pass++; else { fail++; console.log("  FAIL " + name + (extra === undefined ? "" : " — " + (typeof extra === "string" ? extra : JSON.stringify(extra)))); } };
const near = (a, b, t = 1e-6) => Math.abs(a - b) <= t, sum = (a) => a.reduce((x, y) => x + y, 0);
const LIVE = E.LIVE_BASELINE, WHOLE = Object.assign({}, LIVE, { g: 1 }), MARKETS = ["ft", "team_a", "team_b", "h1", "h1_team_a", "h1_team_b", "h2"], QUARTERS = ["q1", "q2", "q3", "q4", "q1_team_a", "q1_team_b"];

/* ---------- 1. the formula by hand ---------- */
{
  const v = [120, 116, 104, 108], p = E.teamPoints({ v, b: 110, c: 30 }, WHOLE);
  ok("a team scores its own attack plus what the other lets in, counted from the league's average team", near(p.a, 120 + 116 - 110) && near(p.b, 104 + 108 - 110), p);
  const now = E.teamPoints({ v, b: 110, c: 30 }), same = E.teamPoints({ v, b: 110, c: 30 }, LIVE);
  ok("live: 0.6 of each distance from the league's average team counts", LIVE.g === 0.6 && near(now.a, 110 + 0.6 * (10 + 6)) && near(now.b, 110 + 0.6 * (-6 - 2)) && near(now.a, same.a), now);
  const half = E.teamPoints({ v, b: 110, c: 30 }, Object.assign({}, LIVE, { g: 0.5 }));
  ok("g 0.5 is the plain average used until 16 Dec", near(half.a, 118) && near(half.b, 106), half);
  const cap = E.teamPoints({ v: [150, 150, 150, 150], b: 110, c: 30 }, WHOLE);
  ok("the total moves by no more than its limit", near(cap.a, 165) && near(cap.b, 165), cap);
  const none = E.teamPoints({ v, b: 0, c: 30 }, LIVE);
  ok("without a league average the plain average stays", near(none.a, 118) && near(none.b, 106), none);
  /* 126 and 102, home +-1.5: 127.5 and 100.5; h2h 118 and 104: 9.5 off, over 9.5/16 - 0.12, weight 0.175 / (1 + over^2 x 2.5) x 0.8 for the 27 point gap */
  const h = [118, 104, 0.35, 0.5, 16, 0.12, 2.5, 15, 0.2], over = 9.5 / 16 - 0.12, w = 0.35 * 0.5 / (1 + over * over * 2.5) * 0.8, a = 127.5 + w * (118 - 127.5), b = 100.5 + w * 3.5;
  const all = E.teamPoints({ v, b: 110, c: 30, x: [1.5, -1.5], h, y: [0.5, -0.5], i: [0.95, 1, 0.5] }, WHOLE);
  ok("home court, the games against each other and injuries come in this order", near(all.w, w) && near(all.preA, 127.5) && near(all.preB, 100.5) && near(all.a, (a + 0.5) * 0.95) && near(all.b, (b - 0.5) * 1.025), all);
  ok("a smaller largest weight for the games against each other counts in proportion", near(E.teamPoints({ v, b: 110, c: 30, x: [1.5, -1.5], h }, Object.assign({}, WHOLE, { hCap: 0.175 })).w, w / 2) && E.teamPoints({ v, b: 110, c: 30, h }, Object.assign({}, LIVE, { hCap: 0 })).w === 0);
  ok("a missing average gives no number", E.teamPoints({ v: [1, 2, 3, NaN], b: 110, c: 30 }, LIVE) === null && E.teamPoints(null, LIVE) === null);
}
/* ---------- 2. one game put together ---------- */
{
  const n = { A: 120, B: 100, a1: 66, b1: 44, a2: 66, b2: 44 }, o = E.fitGame(n), at = (x, m, s) => E.marketNumber(x, s, m);
  ok("both halves add up to the full game", near(at(o, "h1") + at(o, "h2"), 220) && near(o.a1, 60) && near(o.b1, 50), o);
  const full = E.fitGame(n, { ft: 4 }), one = E.fitGame(n, { h1: 4 });
  ok("a setting for the full game is kept whole, one for a half in part", near(at(full, "ft") - at(o, "ft"), 4) && near(at(one, "h1") - at(o, "h1"), 120 * 68 / 134 + 100 * 46 / 90 - 110) && near(at(one, "ft"), 220), [at(one, "h1") - at(o, "h1")]);
  const s = [0.52, 0.49, 0.5, 0.51], q = QUARTERS.slice(0, 4).map((m) => at(o, m, s));
  ok("the quarters add up to their halves", near(q[0] + q[1], at(o, "h1")) && near(q[2] + q[3], at(o, "h2")) && near(at(o, "q1_team_a", s) + at(o, "q1_team_b", s), q[0]) && !isFinite(at(o, "q1")));
  const k = E.withShift(o, [6, -2]);
  ok("points added by the simulation move the halves in proportion", near(at(k, "team_a"), 126) && near(at(k, "team_b"), 98) && near(at(k, "h1"), 63 + 49) && E.withShift(o, [0, 0]) === o);
  ok("margin markets use the difference", near(at(o, "handicap"), 20) && near(at(o, "winner"), 20));
}

/* ---------- 3. saved games: made with the app's own steps ---------- */
function rng(a) { return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const NOW = Date.UTC(2027, 0, 20), HOUR = 36e5;
function game(no, r, opt = {}) {
  const lv = opt.lv || 82, z = () => r() + r() + r() + r() - 2, ten = (m, sp) => Array.from({ length: 10 }, () => Math.round(m + z() * sp)), tilt = () => z() * lv * 0.06, S = {};
  const q = { aS: tilt(), aA: tilt(), bS: tilt(), bA: tilt() }, meet = no % 3 === 0 ? 5 : 0;
  [["ft", 1, 11], ["h1", 0.5, 7], ["h2", 0.5, 7]].forEach(([p, f, sp]) => { S[p] = { aH: ten(lv * f, sp).slice(0, meet), bH: ten(lv * f, sp).slice(0, meet) }; ["aS", "aA", "bS", "bA"].forEach((k) => { S[p][k] = ten((lv + q[k]) * f, sp); }); });
  const av = (l) => E.recencyBlendMean(l, LIVE.lam), inputs = (p, f, c) => ({ formula: Object.assign({ v: [av(S[p].aS), av(S[p].bA), av(S[p].bS), av(S[p].aA)], b: lv * f, c, x: p === "h2" ? null : [1.6 * f, -1.6 * f], y: p === "h2" ? [0.8, -0.8] : null, i: no % 5 === 0 ? [0.95, 1, 0.5] : null }, { h: meet ? [av(S[p].aH), av(S[p].bH), 0.35, 0.4, p === "ft" ? 16 : 11, 0.12, 2.5, NaN, 0.2] : null }) });
  const form = E.formOfRun(inputs("ft", 1, 30), inputs("h1", 0.5, 15), inputs("h2", 0.5, 15)), raw = E.rawNumbers(form, S, LIVE), d = opt.live ? opt.live(form, S) : {}, fit = E.fitGame(raw, d), splits = [0.51, 0.5, 0.49, 0.505], own = no % 4 === 0 ? [2.5, -1.5] : [0, 0];
  E.finishRunForm(form, d, fit, { quarterSplits: splits, overtimeModel: { formatKnown: true }, forecastErrorMarketInputs: { team_a: { calibrationApplied: true, bias: own[0] }, team_b: { calibrationApplied: true, bias: own[1] } } });
  const start = NOW - 30 * 864e5 + no * 5 * HOUR, shown = E.withShift(fit, own), id = "g" + no;
  const batch = { id: "BBAL-" + id, league: opt.league || "acb", eventId: id, eventIdVerified: true, eventIdentityVerified: true, competitionId: "c1", eventDateMs: opt.start || start, capturedAtMs: (opt.start || start) - 5 * HOUR, teamAName: "A" + no, teamBName: "B" + no,
    omegaCtx: { series: Object.assign({ team_a: S.ft, team_b: S.ft, h1_team_a: S.h1, h1_team_b: S.h1 }, S), form }, markets: MARKETS.concat(QUARTERS).map((mk) => { const num = E.marketNumber(shown, splits, mk) + z() * 0.12, line = Math.round(num + z() * 5) + 0.5, act = Math.round(num + z() * 9), edge = num - line; return { marketKey: mk, line, projection: num, baseProjection: num, edge, side: edge > 0 ? "OVER" : "UNDER", decision: "PLAY", pick: (edge > 0 ? "OVER " : "UNDER ") + line, result: (act > line) === (edge > 0) ? "WIN" : "LOSS", actualValue: act, winProbability: 0.6, features: { bbEvFormula: E.FORMULA_ID } }; }) };
  return { batch, form, S, raw, d, fit, own, splits };
}
const r = rng(7), games = Array.from({ length: 160 }, (_, i) => game(i, r)), copy = (x) => JSON.parse(JSON.stringify(x));
const slim = (list) => list.map((b) => E.slimBatch(copy(b))), rows = E.flatten(slim(games.map((g) => g.batch))), rep = E.formulaReport(rows);
ok("every saved game gives its own number again, in every market", rep.games === 160 && rep.same === 160 && rep.rate === 1 && rows.filter((x) => x.replayable).length === 160 * 13, rep);
ok("the version is the formula's own code and is kept with the pick", /^3\.[a-z0-9]+$/.test(E.FORMULA_ID) && rep.id === E.FORMULA_ID && rep.versions.length === 1 && rep.versions[0].id === E.FORMULA_ID && slim([games[0].batch])[0].markets.every((m) => m.features.bbEvFormula === E.FORMULA_ID), rep.versions);
ok("the points added by the simulation are measured", rep.simulationShift.games === 40 && isFinite(rep.simulationShift.missChange), rep.simulationShift);
{
  const bad = copy(games.map((g) => g.batch)); [3, 50, 90].forEach((i) => { bad[i].omegaCtx.form.n[0] += 1; }); [7, 70].forEach((i) => { bad[i].markets.forEach((m) => { if (m.marketKey === "h1") { m.projection += 2; m.baseProjection += 2; } }); });
  const w = E.flatten(slim(bad)), x = E.formulaReport(w), h1 = w.filter((y) => y.market === "h1" && !y.replayable).map((y) => y.eventKey);
  ok("a wrong number is caught, by the formula and by the pick, and no setting is judged on it", x.same === 155 && x.notSame.formula === 3 && x.notSame.picks === 2 && h1.length === 5 && w.filter((y) => !y.replayable).length === 3 * 13 + 2, [x.same, x.notSame, h1]);
  const y = E.runAll(slim(bad), { nowMs: NOW }), ex = y.experiments.find((q) => q.scope === "ALL|h1" && q.kind === "projection");
  ok("the report names the games left out", ex.exclusions.formula_does_not_give_its_number === 5 && y.formula.same === 155 && y.replayParity.h1.withinTolerance === 158 && y.replayParity.h1.n === 160, [ex.exclusions, y.replayParity.h1]);
}
/* ---------- 4. a setting: the app adds exactly what the learner judged ---------- */
const NEW = [{ f: 2, window: 10, wOff: 0.5, hCap: 0.35, lam: 0.8, g: 1 }, { f: 2, window: 5, wOff: 0.6, hCap: 0.2, lam: 0, g: 0.85 }], OLDER = [{ window: 10, wOff: 0.6, hCap: 0.2, lam: 0 }, { window: 5, wOff: 0.5, hCap: 0.35, lam: 0.8 }];
const gameOf = (list, row) => list.find((g) => g.batch.eventId === row.eventKey.split("|")[1]);
{
  let worst = 0, n = 0, moved = 0;
  rows.forEach((x) => { const g = gameOf(games, x); if (QUARTERS.includes(x.market)) return;
    NEW.concat(OLDER).forEach((c) => { const d = E.settingShift({ form: g.form, series: g.S }, x.series, x.market, c, x.baseProjection), app = E.marketNumber(E.withShift(E.fitGame(g.raw, { [x.market]: d }), g.own), g.splits, x.market) - E.marketNumber(E.withShift(E.fitGame(g.raw, {}), g.own), g.splits, x.market), learner = E.deltaReplay(x, c) - x.baseProjection; n++; if (Math.abs(d) > 0.5) moved++; worst = Math.max(worst, Math.abs(app - learner)); }); });
  ok("the learner's replay is what the app would have shown", n === 160 * 7 * 4 && moved > n / 2 && worst < 0.002, [n, moved, worst]);
  const x = rows.find((y) => y.market === "ft"), g = gameOf(games, x), c = OLDER[0];
  ok("a setting proven before keeps the meaning it was proven with", near(E.settingShift({ form: g.form, series: g.S }, x.series, "ft", c), E.coreProjection(x.series, "ft", c) - E.coreProjection(x.series, "ft", E.OLD_BASELINE), 0.0006) && E.settingShift({ form: g.form, series: g.S }, x.series, "ft", LIVE) === 0);
  ok("a setting moves a number by 12 points at most", Math.abs(E.settingShift({ form: Object.assign({}, g.form, { ft: Object.assign({}, g.form.ft, { b: 40, c: 300 }) }), series: g.S }, x.series, "ft", NEW[0])) === 12);
}
{
  /* games predicted while a setting was live: the learner takes it out and puts another in */
  const live = NEW[0], q = rng(21), with_ = Array.from({ length: 40 }, (_, i) => game(i, q, { live: (form, S) => ({ ft: E.settingShift({ form, series: S }, S.ft, "ft", live) }) }));
  with_.forEach((g) => { const m = g.batch.markets.find((x) => x.marketKey === "ft"); m.features.bbEvCorrection = g.d.ft; m.features.bbEvCfg = E.cfgId(live); });
  const w = E.flatten(slim(with_.map((g) => g.batch))), x = E.formulaReport(w), ft = w.filter((y) => y.market === "ft"), back = ft.map((y) => { const g = gameOf(with_, y); return E.deltaReplay(y, LIVE) - E.marketNumber(E.withShift(E.fitGame(g.raw, {}), g.own), null, "ft"); });
  ok("with a live setting the number is still the same", x.same === 40 && x.games === 40, x);
  ok("the learner takes the live setting out before it judges another", ft.length === 40 && ft.some((y) => Math.abs(y.liveShift) > 1) && back.every((d) => Math.abs(d) < 0.35), back.slice(0, 5));
}
/* ---------- 5. games saved before the inputs were kept ---------- */
{
  const until = Date.UTC(2026, 11, 16, 20, 26), q = rng(33), strip = (g, over) => { const b = copy(g.batch); delete b.omegaCtx.form; b.markets.forEach((m) => { delete m.features.bbEvFormula; }); return Object.assign(b, over || {}); };
  /* the numbers formula 1 (half the distance) and formula 2 (the whole distance) gave at their time */
  const plain = Object.assign({}, LIVE, { g: 0.5 }), madeWith = (g, c) => { const o = E.fitGame(E.rawNumbers(g.form, g.S, c)), b = strip(g); b.markets = b.markets.filter((m) => MARKETS.includes(m.marketKey)); b.markets.forEach((m) => { m.baseProjection = m.projection = E.marketNumber(o, null, m.marketKey); }); return b; };
  const old = Array.from({ length: 30 }, (_, i) => madeWith(game(400 + i, q, { start: until - (i + 1) * 9 * HOUR }), plain)), now = Array.from({ length: 30 }, (_, i) => madeWith(game(500 + i, q, { start: Date.UTC(2026, 11, 18) + i * HOUR }), WHOLE)), between = strip(game(600, q, { start: until + 5 * HOUR + 6e4 }));
  const w = E.flatten(slim(old.concat(now, [between]))), x = E.formulaReport(w), ft = w.filter((y) => y.capturedAtMs < until && y.market === "ft"), second = w.filter((y) => y.capturedAtMs > until + HOUR && y.market === "ft");
  ok("no game without its inputs counts as proved", x.games === 0 && x.rate === null && x.rebuilt.old.games === 30 && x.rebuilt.live.games === 30, x);
  ok("an older pick is judged as the live formula would have shown it", ft.filter((y) => y.replayable).length === 30 && ft.every((y) => isFinite(y.madeBy)) && ft.some((y) => Math.abs(y.madeBy) > 0.7) && ft.every((y) => near(E.deltaReplay(y, LIVE), y.baseProjection + y.madeBy)), ft.slice(0, 2).map((y) => [y.baseProjection, y.madeBy]));
  ok("so is a pick of formula 2, which counted the whole distance", second.length === 30 && second.filter((y) => y.replayable).length === 30 && second.some((y) => Math.abs(y.madeBy) > 3) && second.every((y) => near(E.deltaReplay(y, LIVE), y.baseProjection + y.madeBy) && Math.abs(E.deltaReplay(y, WHOLE) - y.baseProjection) < 0.02), second.slice(0, 3).map((y) => [y.baseProjection, y.madeBy, E.deltaReplay(y, WHOLE)]));
  ok("the old formula itself gives the old number back", ft.every((y) => Math.abs(E.deltaReplay(y, plain) - y.baseProjection) < 0.02), ft.slice(0, 3).map((y) => E.deltaReplay(y, plain) - y.baseProjection));
  ok("the three minutes in which the formula was changed are left out", w.filter((y) => y.eventKey === "acb|g600").every((y) => !y.replayable));
  ok("versions are told apart by time where no code was saved", ["1", "2 (not marked yet)"].every((id) => x.versions.some((y) => y.id === id)), x.versions.map((y) => y.id));
}
/* ---------- 6. the learner finds how much of the distance from the league average counts ---------- */
{
  const { league } = require("../tools/pooling-sim.js"), b = [].concat(league("s1", "clear", 400, 11, 0), league("s2", "clear", 400, 12, 0), league("s3", "clear", 400, 13, 0)), x = E.runAll(b.map((y) => E.slimBatch(copy(y))), { nowMs: Date.UTC(2026, 8, 1) }), p = x.experiments.find((y) => y.scope === "ALL|ft" && y.kind === "projection");
  ok("made-up leagues where the live formula does not go far enough: found, and by how much", x.formula.rate === 1 && /VALIDATED|PROMISING/.test(p.status) && p.candidateCfg.f === 2 && p.candidateCfg.g >= 0.85 && p.forward.delta < 0, [p.status, p.candidate, p.forward]);
  ok("the setting is told in plain words", /distance from the league average counted [\d.]+ times/.test(E.promotionExplain({ kind: "projection", scope: "ALL|ft", cfg: p.candidateCfg })));
}
/* ---------- 7. the app holds the same formula ---------- */
{
  const html = fs.readFileSync(path.join(dir, "..", "index.html"), "utf8"), i = html.indexOf('id="bb-evidence-engine-v1"'), from = html.indexOf(">", i) + 1, box = { window: {}, self: undefined }; box.window = box; vm.runInNewContext(html.slice(from, html.indexOf("</script>", from)), box);
  ok("the app's copy has the same version", box.BBEvidence && box.BBEvidence.FORMULA_ID === E.FORMULA_ID, box.BBEvidence && box.BBEvidence.FORMULA_ID);
  /* A changed formula gets a new FORMULA_NO and its code is added here: never change the code of a number already used. */
  const CODES = { 2: "gjk508", 3: "thc8en" };
  ok("a changed formula carries a new number", CODES[E.FORMULA_NO] === E.FORMULA_ID.split(".")[1], E.FORMULA_ID);
}
console.log("one formula: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
