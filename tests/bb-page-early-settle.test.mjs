/* Browser test: a pick on a part of a running game (22 Dec: Virtus Bologna v Real Madrid stood as "4 - 7" for the first half in minute 5, because the feed sends a 0 for
   quarters that are not played yet). A part counts as over only when a later quarter has points, the same score must come twice a minute apart, and the final checks every
   early result again. Synthetic scores only; every request is aborted. Run: node tests/bb-page-early-settle.test.mjs */
import { createRequire } from "module"; import path from "node:path"; import { fileURLToPath } from "node:url";
const { chromium } = createRequire(import.meta.url)("playwright"), file = "file://" + path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "index.html");
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log("  FAIL " + n + (x === undefined ? "" : " — " + JSON.stringify(x).slice(0, 500))); } };
const browser = await chromium.launch(), page = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage(), errors = []; page.on("pageerror", (e) => errors.push(String(e)));
await page.addInitScript(() => { try { localStorage.setItem("BB_LOCK_TOKEN_V2", JSON.stringify({ token: "t".repeat(64), exp: Date.now() + 36e5 })); } catch (_e) {} });
await page.route("**/*", (r) => (r.request().url().startsWith("file:") ? r.continue() : r.request().url().includes("/lock/v1/") ? r.fulfill({ status: 200, contentType: "application/json", body: '{"ok":true,"locked":false}' }) : r.abort()));
await page.goto(file); await page.waitForFunction(() => typeof settlePendingPicksFromCompetition === "function" && typeof incrowdGameToEspnCompetition === "function" && window.__bbALSettleParts, { timeout: 60000 }); await page.waitForTimeout(1500);

const R = await page.evaluate(async () => {
  window.forceTrackerSaveNow = async () => true; const real = Date.now, t0 = real(); let ahead = 0; Date.now = () => real() + ahead;
  const game = (h, a, o) => Object.assign({ id: "g1", identifier: "E2026_1", code: 1, date: new Date(t0 - 12 * 6e4).toISOString(), status: "playing", played: false, minute: "5",
    home: { code: "VIR", name: "Virtus Bologna", score: h.reduce((x, y) => x + y, 0), quarters: Object.fromEntries(h.map((v, i) => ["q" + (i + 1), v])) },
    away: { code: "MAD", name: "Real Madrid", score: a.reduce((x, y) => x + y, 0), quarters: Object.fromEntries(a.map((v, i) => ["q" + (i + 1), v])) } }, o);
  const pick = (mk, side, line, o) => Object.assign({ pickId: "p-" + mk + side + line, eventId: "g1", league: "euroleague", marketKey: mk, side, line, pick: side + " " + line, homeTeam: "Virtus Bologna", awayTeam: "Real Madrid", teamAName: "Virtus Bologna", teamBName: "Real Madrid",
    homeTeamId: "VIR", awayTeamId: "MAD", eventDate: new Date(t0 - 12 * 6e4).toISOString(), createdAt: new Date(t0 - 36e5).toISOString(), resultStatus: "pending" }, o);
  const start = (list) => { g_trackerState.activePicks = list; g_trackerState.archivedPicks = []; g_bbEarlySeen.clear(); };
  const see = () => g_trackerState.activePicks.map((p) => p.marketKey + ":" + p.resultStatus + ":" + (p.actualScore ?? ""));
  const step = (g, min, end) => { ahead += (min || 0) * 6e4; const c = incrowdGameToEspnCompetition(g); settlePendingPicksFromCompetition("g1", c, !!end); return see(); };
  const all = () => [pick("h1", "OVER", 78.5), pick("h1_team_a", "OVER", 38.5), pick("q1", "UNDER", 40.5), pick("q2", "UNDER", 40.5), pick("q3", "UNDER", 40.5), pick("ft", "OVER", 150.5)], out = {};
  start(all()); const Z = game([4, 0, 0, 0], [7, 0, 0, 0]); step(Z); out.q1running = step(Z, 2); out.period = incrowdGameToEspnCompetition(Z).status.period; out.len = incrowdGameToEspnCompetition(Z).competitors[0].linescores.length;
  step(game([4, 0, 0, 0], [7, 0, 0, 0], { remainingTime: "00:00" })); out.zeroClock = step(game([4, 0, 0, 0], [7, 0, 0, 0], { remainingTime: "00:00" }), 2);
  start(all()); out.oddWord = step(game([20, 0, 0, 0], [21, 0, 0, 0], { status: "breaktime", played: undefined }), 0); out.oddFinal = incrowdGameToEspnCompetition(game([20, 5, 0, 0], [21, 5, 0, 0], { status: "breaktime", played: undefined })).status.type.completed;
  start(all()); const H = game([20, 20, 0, 0], [19, 19, 0, 0], { minute: "20", remainingTime: "HT" }); out.half1 = step(H); out.half2 = step(H, 2);
  start(all()); const T = game([20, 20, 3, 0], [19, 19, 2, 0], { minute: "22" }); step(T); out.third = step(T, 2);
  start(all()); const C1 = game([20, 20, 3, 0], [19, 19, 2, 0]), C2 = game([20, 21, 3, 0], [19, 19, 2, 0]); step(C1); out.changed = step(C2, 2); out.changed2 = step(C2, 2);
  /* a wrong early result, as saved on 22 Dec, meets the final */
  start([pick("h1", "UNDER", 80.5, { resultStatus: "win", settlementSource: "api_period_live", actualScore: "4 - 7", settledAt: new Date(t0).toISOString() }), pick("h1_team_a", "OVER", 38.5, { resultStatus: "loss", settlementSource: "manual", actualScore: "4 - 7" })]);
  const F = game([25, 22, 20, 21], [20, 21, 18, 19], { status: "result", played: true }); out.final = step(F, 60, true); out.src = g_trackerState.activePicks[0].settlementSource;
  /* the learner's own early result */
  const W = window.__bbALSettleParts; out.learn = typeof W.early === "function" ? (() => { const b = { eventId: "g9", league: "euroleague", roleA: "home", teamAName: "Virtus Bologna", teamBName: "Real Madrid" }, m = { marketKey: "h1" }, c = incrowdGameToEspnCompetition(T), x = [W.early(m, b, incrowdGameToEspnCompetition(Z), false), W.early(m, b, c, false)]; ahead += 12e4; x.push(W.early(m, b, c, false)); return x; })() : "missing";
  /* old early results are asked for again: this league from the start of the season, others for a week */
  ahead = 0; const d = (n) => new Date(t0 - n * 864e5).toISOString(), old = (id, lg, days) => pick("h1", "UNDER", 80.5, { eventId: id, league: lg, eventDate: d(days), resultStatus: "win", settlementSource: "api_period", actualScore: "4 - 7" });
  g_bbFinalAsked.clear(); const L = [old("a", "euroleague", 60), old("b", "nba", 60), old("c", "nba", 2), old("d", "euroleague", 0.05)]; out.ask = bbEarlyToCheck(L, t0).map((p) => p.eventId); out.askAgain = bbEarlyToCheck(L, t0 + 6e4).length;
  const K = kblGameToEspnCompetition({ id: "k", status: "playing", isStarted: true, home: { code: "1", name: "A", score: 9, quarters: { q1: 9, q2: 0, q3: 0, q4: 0 } }, away: { code: "2", name: "B", score: 8, quarters: { q1: 8, q2: 0, q3: 0, q4: 0 } } }); out.kbl = [K.status.period, K.competitors[0].linescores.length];
  Date.now = real; return out;
});
/* the notice of a settled handicap: the server counts from the picked team's side, a saved pick has Team A's line, and Team A may be the guest */
{ const fs = await import("node:fs"), W = fs.readFileSync(new URL("../new-worker.js", import.meta.url), "utf8"), cut = (n) => { const i = W.indexOf("function " + n + "("); return W.slice(i, W.indexOf("\n}", i) + 2); }, S = new Function(cut("pushCleanWatch") + cut("pushVerdict") + "return { pushCleanWatch, pushVerdict };")();
  const items = await page.evaluate(() => [["home", "TEAM A -3.5", -3.5], ["away", "TEAM B +4.5", -4.5], ["away", "TEAM B +4.5", -4.5, 1], ["OVER", "OVER 80.5", 80.5], ["OVER", "OVER 80.5", 80.5, 1]].map(([side, pick, line, turn]) => bbWatchItem({ eventId: "sr:match:61234567", league: "nba", marketKey: /^TEAM/.test(pick) ? "handicap" : "team_a", side, line, pick, originalPredictionText: pick, predictionText: pick.replace("TEAM A", "Bears").replace("TEAM B", "Wolves"), homeTeam: "Bears", awayTeam: "Wolves", teamAName: turn ? "Wolves" : "Bears", teamBName: turn ? "Bears" : "Wolves", eventDate: new Date(Date.now() + 36e5).toISOString() })));
  const m = (h, a) => ({ status: { _id: 100, name: "Ended" }, matchstatus: "result", result: { home: h, away: a }, periods: {}, teams: { home: { name: "Bears" }, away: { name: "Wolves" } } }), v = (h, a) => items.map((i) => S.pushVerdict(S.pushCleanWatch(i), m(h, a)).st).join();
  ok("the notice of a settled handicap", v(84, 80) === "win,win,win,win,loss" && v(85, 80) === "win,loss,win,win,loss" && v(78, 81) === "loss,win,win,loss,win", [v(84, 80), v(85, 80), v(78, 81), items]); }
const pend = (l) => l.every((x) => x.includes(":pending:")), has = (l, x) => l.includes(x);
ok("zeros for later quarters: nothing settles in the first quarter", pend(R.q1running) && R.period === 1 && R.len === 1, R.q1running); ok("a clock at zero proves nothing", pend(R.zeroClock), R.zeroClock);
ok("an unknown status word is no final", pend(R.oddWord) && R.oddFinal === false, R.oddWord);
ok("half-time: the first read only remembers", pend(R.half1), R.half1); ok("half-time 40-38: the first half settles at the second read", has(R.half2, "h1:loss:40 - 38") && R.half2.some((x) => x.startsWith("h1_team_a:win")), R.half2);
ok("the third quarter and the full game wait", R.half2.some((x) => x.startsWith("q3:pending")) && R.half2.some((x) => x.startsWith("ft:pending")), R.half2);
ok("points in the third quarter close the first two and the half", ["h1:", "q1:", "q2:"].every((k) => R.third.some((x) => x.startsWith(k) && !x.includes("pending"))) && R.third.some((x) => x.startsWith("q3:pending")), R.third);
ok("a score that still changes waits for another read", R.changed.find((x) => x.startsWith("h1:")).includes("pending") && R.changed.find((x) => x.startsWith("q1:")).includes("win"), R.changed); ok("and settles with the corrected score", has(R.changed2, "h1:win:41 - 38"), R.changed2);
ok("the final corrects a wrong early result", R.final[0] === "h1:loss:47 - 41" && R.src === "api", R.final); ok("a result set by hand is left alone", R.final[1] === "h1_team_a:loss:4 - 7", R.final);
ok("the learner waits in the same way", R.learn[0] === null && R.learn[1] === null && R.learn[2] === 78, R.learn);
ok("old early results are looked up again: the whole season here, a week elsewhere, never a game that may still run", R.ask.sort().join() === "a,c" && R.askAgain === 0, [R.ask, R.askAgain]);
ok("the Korean feed counts quarters in the same way", R.kbl.join() === "1,1", R.kbl); ok("no error on the page", errors.length === 0, errors.slice(0, 3));
await browser.close(); console.log("Early settlement tests: " + pass + " passed, " + fail + " failed"); if (fail) process.exit(1);
