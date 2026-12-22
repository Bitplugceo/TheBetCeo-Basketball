/* One formula in the real page: whole predictions on made-up games, saved with their inputs and version, and worked out
   again by the learner. Also: a proven setting adds what the learner judged, and the Learning page tells it. Test data
   only; the network is blocked. Run: node tests/bb-page-formula.test.mjs [folder for screenshots] */
import { createRequire } from "module"; const require = createRequire(import.meta.url); const { chromium } = require("playwright");
import path from "path"; import { fileURLToPath } from "url";
const dir = path.dirname(fileURLToPath(import.meta.url)), E = require("../shared/bb-evidence-engine.js"), shots = process.argv[2] || "";
let pass = 0, fail = 0; const ok = (name, c, extra) => { if (c) pass++; else { fail++; console.log("  FAIL " + name + (extra === undefined ? "" : " — " + (typeof extra === "string" ? extra : JSON.stringify(extra)))); } };
const browser = await chromium.launch(), errors = [];
const open = async (stored) => {
  const page = await (await browser.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 2 })).newPage(); page.on("pageerror", (e) => errors.push(String(e).slice(0, 300)));
  await page.addInitScript((stored) => { localStorage.setItem("BB_LOCK_TOKEN_V2", JSON.stringify({ token: "t".repeat(64), exp: Date.now() + 36e5 })); Object.keys(stored).forEach((k) => localStorage.setItem(k, stored[k])); }, stored || {});
  await page.route("**/*", (r) => r.request().url().startsWith("file:") ? r.continue() : r.abort());
  await page.goto("file://" + path.join(dir, "..", "index.html")); await page.waitForTimeout(2500); return page;
};
const page = await open();
const start = (Math.floor(Date.now() / 864e5) + 1) * 864e5 + 5 * 36e5;
const R = await page.evaluate(async ({ start }) => {
  window.bbEvPromotions.pull = async () => null; window.__bbParlaySuppressAutoload = true; window.bbApplyL10CompletenessGate = () => {};
  /* the page's sources of games, sides, injuries and earlier meetings are replaced by the made-up league */
  let quarters = null, meet = {}, inj = [1, 1], turn = 0; const ids = { A: "sofascore|12::0", B: "sofascore|12::1" }, role = { A: "unknown", B: "unknown" };
  window.bbQxIndex = () => quarters; window.bbQxTeamIds = () => ids; window.bbQxManualQuarterGames = () => null; window.getMassacreH2HSeries = (mk) => meet[mk] || { A: [], B: [] };
  window.getCurrentCompetitionIdentity = () => ({ competitionId: "12", seasonType: null }); window.getFixtureSideRole = (s) => role[s];
  window.bbInjMult = (l) => (l === g_injA && l !== g_injB) ? inj[0] : (l === g_injB && l !== g_injA) ? inj[1] : inj[turn++ % 2];
  const put = (id, v) => { const el = document.getElementById(id); if (!el) return; el.value = v; el.dispatchEvent(new Event("input", { bubbles: true })); };
  let picks = null; const build = window.buildResultRows;
  window.buildResultRows = function (a) { a.fixtureMeta = Object.assign({}, a.fixtureMeta || {}, AppState.context.data.fixtureMeta); picks = (a.finalPicks || []).map((p) => ({ mk: p.marketKey, proj: p.proj, line: p.line, v: p.bbEvFormula, cor: p.bbEvCorrection })); return build.apply(this, arguments); };
  const part = { FT: [0, 1, 2, 3], "1H": [0, 1], "2H": [2, 3], Q1: [0], Q2: [1], Q3: [2], Q4: [3] }, setting = { f: 2, window: 10, wOff: 0.5, hCap: 0.35, lam: 0.8, g: 0.6 }, out = [];
  for (let no = 0; no < 14; no++) {
    let s = (no * 7919 + 77) >>> 0; const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; for (let i = 0; i < 5; i++) rnd();
    const z = () => rnd() + rnd() + rnd() + rnd() - 2, lg = ["nba", "ncaa", "wnba", "euroleague"][no % 4], lv = getLeagueScoreBase(lg) / 2, team = Array.from({ length: 12 }, () => [z() * 0.1, z() * 0.1]), games = [];
    const play = (h, a, day) => { const q = (x, y, home) => [1.03, 1, 0.99, 0.98].map((k) => Math.max(0, Math.round(lv / 4 * k * (1 + team[x][0] + team[y][1]) + home + z() * lv / 12))), hp = q(h, a, 0.4), ap = q(a, h, -0.4), sum = (v) => v.reduce((x, y) => x + y, 0), id = String(games.length + 1);
      games.push({ id, fixtureId: "f" + id, ns: "sofascore|12", src: "sofascore", ut: "12", se: "2026", competitionId: "12", h: String(h), a: String(a), hKey: "sofascore|12::" + h, aKey: "sofascore|12::" + a, t: start - (day + 1) * 864e5, hp, ap, hr: sum(hp), ar: sum(ap) }); };
    for (let round = 0; round < 14; round++) for (let k = 0; k < 6; k++) { const y = 6 + (k + round) % 6; rnd() < 0.5 ? play(k, y, 2 + round * 2.5) : play(y, k, 2 + round * 2.5); }
    for (let k = 0; k < [0, 3, 6][no % 3]; k++) play(k % 2, 1 - k % 2, 40 + k * 30);
    const four = getLeagueRegulationPeriods(lg) === 4, byId = {}; games.forEach((g) => { g.utn = lg; byId[g.id] = g; }); window._bbTeamBaseCache = {}; window.bbQxStoreLoad = () => ({ games: four ? byId : {} }); quarters = four ? { games: byId, bySeason: { "12|2026": games }, teams: {} } : { games: {}, bySeason: {}, teams: {} };
    const last = (t, both) => games.filter((g) => (g.h === t || g.a === t) && (g.h + g.a === "01" || g.h + g.a === "10") === both).sort((x, y) => y.t - x.t).slice(0, 10), points = (g, t, mine, p) => part[p].reduce((x, k) => x + ((g.h === t) === mine ? g.hp : g.ap)[k], 0);
    const ls = document.getElementById("leagueSelect"); if (ls.value !== lg) { ls.value = lg; ls.dispatchEvent(new Event("change", { bubbles: true })); await new Promise((r) => setTimeout(r, 60)); }
    put("teamAName", "Alpha " + no); put("teamBName", "Beta " + no); const avg = {}, mean = (v) => v.reduce((x, y) => x + y, 0) / v.length;
    Object.keys(part).forEach((p) => { const none = p[0] === "Q" && !four; ["a", "b"].forEach((side, k) => { const t = String(k), own = last(t, false).map((g) => points(g, t, true, p)), let_ = last(t, false).map((g) => points(g, t, false, p)); avg[side + p] = [mean(own), mean(let_)]; put(side + p + "Scored", none ? "" : own.join(",")); put(side + p + "Allowed", none ? "" : let_.join(",")); put(side + p + "H2H", none ? "" : last(t, true).map((g) => points(g, t, true, p)).join(",")); }); });
    meet = {}; [["ft", "FT"], ["h1", "1H"], ["h2", "2H"]].forEach(([k, p]) => { const old = bbH2HTemporalDecayProfile(last("0", true).map((g) => ({ ms: g.t })), start); meet[k] = { A: last("0", true).map((g) => points(g, "0", true, p)), B: last("1", true).map((g) => points(g, "1", true, p)), weights: old.weights, temporalFactor: old.temporalFactor, competitionVerified: true }; });
    const A = (p) => (avg["a" + p][0] + avg["b" + p][1]) / 2, B = (p) => (avg["b" + p][0] + avg["a" + p][1]) / 2, line = (id, v, sp) => put(id, Math.round(v + (rnd() - 0.5) * sp * lv / 115) + 0.5);
    [["ftMarket", A("FT") + B("FT"), 26], ["h1Market", A("1H") + B("1H"), 15], ["h2Market", A("2H") + B("2H"), 15], ["teamAMarket", A("FT"), 14], ["teamBMarket", B("FT"), 14], ["h1TeamAMarket", A("1H"), 8], ["h1TeamBMarket", B("1H"), 8], ["q1Market", A("Q1") + B("Q1"), 8], ["q2Market", A("Q2") + B("Q2"), 8], ["q3Market", A("Q3") + B("Q3"), 8], ["q4Market", A("Q4") + B("Q4"), 8], ["teamAQ1Market", A("Q1"), 5], ["teamBQ1Market", B("Q1"), 5]].forEach(([id, v, sp]) => line(id, v, sp)); put("hcpMarket", -3.5);
    role.A = no % 2 ? "home" : "away"; role.B = no % 2 ? "away" : "home"; inj = no % 4 === 1 ? [0.94, 1] : [1, 1]; turn = 0;
    const live = no >= 10; window.bbEvPromotions.state.registry = { v: 2, entries: live ? { "projection:ALL|ft": { key: "projection:ALL|ft", kind: "projection", scope: "ALL|ft", state: "CHAMPION", champion: { cfg: setting, version: 1, fingerprint: "x" }, cfg: setting, explanation: "test" } } : {} };
    const d = AppState.context.data; d.league = lg; d.fixtureMeta = Object.assign({}, d.fixtureMeta || {}, { eventId: String(401990000 + no), eventDate: new Date(start).toISOString(), homeTeam: "Alpha " + no, awayTeam: "Beta " + no, homeId: "2", awayId: "14", competitionId: "12", tournamentId: "12", seasonId: "77", venueName: "Hall", neutralSite: false });
    ["A", "B"].forEach((side, k) => { const t = String(k); d[side] = Object.assign({}, d[side] || {}, { restDays: no % 3 ? 2 : 0, teamId: ids[side], teamCompetitionId: "12" }); d[side].overall = Object.assign({}, d[side].overall || {}, { teamId: ids[side], h2GameRows5: last(t, false).map((g) => ({ completed: true, regulationScoreVerified: true, teamId: ids[side], competitionId: "12", seasonId: "77", eventId: g.id, date: new Date(g.t).toISOString(), h2: points(g, t, true, "2H"), oh2: points(g, t, false, "2H"), isHome: g.h === t, provider: "sofascore", opponentId: g.h === t ? g.a : g.h })) }); });
    picks = null; let err = null; try { await runEngine(); } catch (e) { err = String(e && e.stack || e).slice(0, 300); }
    const b = (window.__bbALState.batches || []).find((x) => String(x.eventId) === String(401990000 + no));
    out.push({ no, lg, live, err, picks, four, games, batch: b ? JSON.parse(JSON.stringify(b)) : null }); window.__bbALState.batches.length = 0;
  }
  window.bbEvPromotions.state.registry = null; return { id: window.BBEvidence.FORMULA_ID, out };
}, { start });
const saved = R.out.filter((o) => o.batch), slim = saved.map((o) => E.slimBatch(JSON.parse(JSON.stringify(o.batch)))), rows = E.flatten(slim), rep = E.formulaReport(rows);
ok("every made-up game is predicted and saved", saved.length === 14 && R.out.every((o) => !o.err && o.picks && o.picks.length >= 7), R.out.map((o) => [o.lg, o.err, o.picks && o.picks.length, !!o.batch]));
ok("the page and the learner hold the same version", R.id === E.FORMULA_ID, R.id);
ok("every pick carries the version", R.out.every((o) => o.picks.every((p) => p.v === E.FORMULA_ID)) && slim.every((b) => b.omegaCtx.form.v === E.FORMULA_ID && b.markets.every((m) => m.features && m.features.bbEvFormula === E.FORMULA_ID)));
ok("the saved inputs hold the games against each other, injuries and home court", saved.some((o) => o.batch.omegaCtx.form.ft.h) && saved.some((o) => o.batch.omegaCtx.form.ft.i) && saved.some((o) => o.batch.omegaCtx.form.ft.x) && saved.some((o) => o.batch.omegaCtx.form.h2) && saved.some((o) => o.batch.omegaCtx.form.s), saved.map((o) => Object.keys(o.batch.omegaCtx.form.ft)));
ok("the learner works out the app's own number again in every game", rep.games === 14 && rep.same === 14 && rows.filter((r) => isFinite(r.again)).length > 100, [rep.same, rep.games, rep.notSame, rows.filter((r) => r.again != null && Math.abs(r.again - r.baseProjection) > E.SAME_POINTS).map((r) => [r.eventKey, r.market, r.again, r.baseProjection])]);
ok("all eleven markets with a total are covered", ["ft", "team_a", "team_b", "h1", "h1_team_a", "h1_team_b", "h2", "q1", "q2", "q3", "q4"].every((m) => rows.some((r) => r.market === m && r.again != null)), [...new Set(rows.filter((r) => r.again != null).map((r) => r.market))]);
const live = saved.filter((o) => o.live), cor = live.map((o) => { const p = o.picks.find((x) => x.mk === "ft"), r = rows.find((x) => x.eventKey.endsWith(String(401990000 + o.no)) && x.market === "ft"), c = { f: 2, window: 10, wOff: 0.5, hCap: 0.35, lam: 0.8, g: 0.6 }; return [p.cor, E.settingShift(r.game, r.series, "ft", c, r.baseProjection), r.liveShift, E.deltaReplay(r, c) - r.baseProjection]; });
ok("a live setting adds exactly what the learner judges", live.length === 4 && cor.some((c) => Math.abs(c[0]) > 1) && cor.every((c) => Math.abs(c[0] - c[1]) < 0.002 && c[2] === c[0] && Math.abs(c[3]) < 0.002), cor);
/* the backtest on past seasons puts the same inputs together from the bare list of past games */
const { appRules, formBefore } = await import("../tools/backtest-core.mjs"), rules = appRules((await import("fs")).readFileSync(path.join(dir, "..", "index.html"), "utf8")), sums = (v) => [v[0] + v[1] + v[2] + v[3], v[0] + v[1], v[2] + v[3]];
const again = saved.map((o) => {
  const mine = (t, both) => o.games.filter((g) => (g.h === t || g.a === t) && (g.h + g.a === "01" || g.h + g.a === "10") === both).sort((x, y) => y.t - x.t), row = (t) => (g) => ({ t: g.t / 1000, s: sums(g.h === t ? g.hp : g.ap), a: sums(g.h === t ? g.ap : g.hp) });
  const lately = o.games.filter((g) => g.t >= start - 150 * 864e5), level = o.four && lately.length >= 40 ? [0, 1, 2].map((p) => lately.reduce((x, g) => x + sums(g.hp)[p] + sums(g.ap)[p], 0) / (2 * lately.length)) : [0, 0, 0];
  const f = formBefore(rules, o.lg, start / 1000, mine("0", false).map(row("0")), mine("1", false).map(row("1")), mine("0", true).map((g) => ({ t: g.t / 1000, a: row("0")(g).s, b: row("1")(g).s })), level, null).form, had = o.batch.omegaCtx.form;
  return { no: o.no, lg: o.lg, off: ["ft", "h1", "h2"].flatMap((p) => { const bad = [], same = (k, x, y) => { if (!(x == null && y == null) && !((x || []).length === (y || []).length && x.every((v, i) => (v == null && y[i] == null) || Math.abs(v - y[i]) < 0.002))) bad.push([p, k, x, y]); }; same("averages", f[p].v, had[p].v); same("league level", [f[p].b, f[p].c], [had[p].b, had[p].c]); if (f[p].h && had[p].i) f[p].h[3] /= 1 + Math.abs(had[p].i[0] - had[p].i[1]) * rules.param("h2hInjuryRiskSlope"); /* an injury also takes weight from old meetings; the backtest knows of none */ same("games against each other", f[p].h, had[p].h); return bad; }) };
});
ok("the backtest puts the app's own inputs together from the list of past games", again.length === 14 && again.every((x) => !x.off.length), again.filter((x) => x.off.length).slice(0, 3));
ok("the inputs take little room", saved.every((o) => JSON.stringify(o.batch.omegaCtx.form).length < 1200), Math.max(...saved.map((o) => JSON.stringify(o.batch.omegaCtx.form).length)));
/* the Learning page */
const report = E.runAll(slim, { nowMs: Date.now(), advancePromotions: false }); report.source = { runner: "server" }; report.formula = Object.assign({}, report.formula, { simulationShift: { games: 212, missChange: 0.21, ci: [-0.11, 0.53] } });
const cfg = { f: 2, window: 10, wOff: 0.5, hCap: 0.35, lam: 0.8, g: 0.6 }, older = { window: 10, wOff: 0.6, hCap: 0.2, lam: 0 }, entry = (k, x) => Object.assign({ key: "projection:" + k, v: 2, kind: "projection", scope: k, champion: null, challenger: null, championHistory: [], rejected: [], history: [] }, x);
const reg = { v: 2, entries: { "projection:ALL|ft": entry("ALL|ft", { state: "CANARY", challenger: { version: 1, fingerprint: "a", cfg, sinceMs: Date.now() } }), "projection:ALL|h1": entry("ALL|h1", { state: "CHAMPION", champion: { version: 1, fingerprint: "b", cfg: older, sinceMs: Date.now() } }) } };
const learning = await open({ BB_EVIDENCE_REPORT_V1: JSON.stringify(report) }), text = await learning.evaluate((reg) => { window.bbEvPromotions.pull = async () => null; window.bbEvPromotions.state.registry = reg; if (typeof openTrackerModal === "function") openTrackerModal(); if (typeof setTrackerModalView === "function") setTrackerModalView("configs"); window.renderConfigsPanel(); return document.getElementById("bbEvidenceHost").textContent; }, reg);
ok("the Learning page tells how often both give the same number", text.includes("One formula for app and learner (same number in 100.0% of 14 games)") && text.includes("Formula " + E.FORMULA_ID + ".") && /Full game \d+\/\d+ · 1st half/.test(text) && text.includes("Version " + E.FORMULA_ID + " since"), text.slice(text.indexOf("One formula"), text.indexOf("One formula") + 700));
ok("and what the simulation's own points did", text.includes("Over 212 finished games this made the miss 0.21 points bigger a game (95%: -0.11 to 0.53)."));
ok("live settings are told in words, new and older ones", text.includes("own attack 50%, games against each other up to 35%, newer games count more, distance from the league average x1.2") && text.includes("own attack 60%, games against each other up to 20%, all games count the same, older formula"));
if (shots) { await learning.waitForTimeout(500); await learning.locator('#bbEvidenceHost [data-evk="parity"] > summary').click(); await learning.locator('#bbEvidenceHost [data-evk="parity"]').screenshot({ path: path.join(shots, "formula.png") }); }
ok("no page errors", errors.length === 0, errors);
await browser.close(); console.log("one formula in the page: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
