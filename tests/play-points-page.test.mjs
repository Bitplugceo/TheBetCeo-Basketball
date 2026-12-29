/* LOCKED NOTE #2515 (LOCKED #2515). Fixed for good, see LOCKED-NOTES.md. */
/* The play list of ESPN: the points of a play must fit its kind (owner's order of 29 Dec 2026, number 4 of the list). Made-up games, the real function of the page. */
import { createRequire } from "module"; import path from "path"; import { fileURLToPath } from "url"; const { chromium } = createRequire(import.meta.url)("playwright");
const b = await chromium.launch(), p = await b.newPage(); let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log("  FAIL " + n + (x === undefined ? "" : " — " + JSON.stringify(x))); } };
await p.route("**/*", (r) => (r.request().url().startsWith("file:") ? r.continue() : r.abort())); await p.goto("file://" + path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "index.html")); await p.waitForFunction(() => typeof bbEspnReconstructPeriodBoxscoresFromPlays === "function");
/* two halves; each team in each half: a three, a two, a made free throw, a miss, a rebound, a turnover = 6 points */
const run = (league, change) => p.evaluate(([league, change]) => {
  let id = 0; const plays = [], put = (t, h, type, text, score, shot) => plays.push({ id: String(++id), type: { text: type }, text, period: { number: h }, team: { id: t }, scoringPlay: score > 0, scoreValue: score, shootingPlay: shot });
  for (const h of [1, 2]) for (const t of ["1", "2"]) { put(t, h, "JumpShot", "A makes 25-foot three point jumper", 3, true); put(t, h, "LayUpShot", "B makes layup", 2, true); put(t, h, "MadeFreeThrow", "C makes free throw 1 of 1", 1, true); put(t, h, "JumpShot", "D misses jumper", 0, true); put(t, h, "Offensive Rebound", "E offensive rebound", 0, false); put(t, h, "Turnover", "F turnover", 0, false); }
  if (change) new Function("plays", change)(plays); const st = { fieldGoalsAttempted: "6", freeThrowsAttempted: "2", offensiveRebounds: "2", turnovers: "2" };
  const r = bbEspnReconstructPeriodBoxscoresFromPlays({ plays }, { teamId: "1", opponentId: "2", league, regulationPeriods: 2, regulationMinutes: 40, overtime: false, teamStats: st, opponentStats: st, teamLineScores: [6, 6], opponentLineScores: [6, 6], pointsFor: 12, pointsAgainst: 12 }); return [r.ok, r.reason];
}, [league, change || ""]);
const good = await run("ncaa"); ok("a sound game is taken", good[0] === true, good);
const NO = /points that do not fit its kind/, no = async (n, league, change) => { const r = await run(league, change); ok(n, r[0] === false && NO.test(r[1]), r); };
await no("a free throw worth 3 and a three worth 1 are refused", "ncaa", "plays[2].scoreValue = 3; plays[0].scoreValue = 1;");
await no("a free throw worth 2 and a layup worth 1 are refused", "nba", "plays[2].scoreValue = 2; plays[1].scoreValue = 1;");
await no("points of a play that is no shot are refused", "ncaa", "plays[1].scoringPlay = false; plays[1].scoreValue = 0; plays.push({ id: 'x', type: { text: 'Technical Foul' }, text: 'technical', period: { number: 1 }, team: { id: '1' }, scoringPlay: true, scoreValue: 2, shootingPlay: false });");
await no("points of a turnover are refused", "ncaa", "plays[1].scoreValue = 0; plays[1].scoringPlay = false; plays[5].scoringPlay = true; plays[5].scoreValue = 2;");
const G = "plays[2].scoreValue = 2; plays[0].text = 'A makes layup'; plays[0].scoreValue = 2;", gl = await run("nba_gl", G); ok("in the G League one free throw can stand for 2", gl[0] === true, gl); await no("in no other league", "nba", G); await no("a basket worth 1 is refused in the G League too", "nba_gl", "plays[2].scoreValue = 2; plays[1].scoreValue = 1;");
await b.close(); console.log((fail ? "FAIL" : "PASS") + " points of a play: " + pass + " passed, " + fail + " failed"); process.exit(fail || pass !== 8 ? 1 : 0);
