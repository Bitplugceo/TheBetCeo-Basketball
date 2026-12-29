/* LOCKED NOTES of the second round: LOCKED #1515 (issue 817), LOCKED #1528 (issue 832), LOCKED #1529 (issue 833), LOCKED #1530 (issue 834), LOCKED #1569 (issue 1091), LOCKED #1570 (issue 1092), LOCKED #1571 (issue 1093), LOCKED #1572 (issue 1094) */
/* LOCKED NOTE #794 (LOCKED #794): the viewport test follows the no-zoom order. */
/* The page's own self-tests (tests/page-self-tests.js) are put into the page and every one is started. They stood in the page before, where nothing ever started them.
   The clock stands still at 19 October 2026: the made-up games in them have fixed dates. */
import { createRequire } from "module"; import fs from "fs"; import path from "path"; import { fileURLToPath } from "url";
const { chromium } = createRequire(import.meta.url)("playwright"), dir = path.dirname(fileURLToPath(import.meta.url)), file = path.join(dir, "page-self-tests.js"), src = fs.readFileSync(file, "utf8");
let pass = 0, fail = 0; const ok = (name, c, extra) => { if (c) pass++; else { fail++; console.log("  FAIL " + name + (extra === undefined ? "" : " — " + JSON.stringify(extra).slice(0, 900))); } };
const names = [...new Set([...src.matchAll(/^\s*(?:async\s+)?function\s+(\w+SelfTests?)\s*\(/gm), ...src.matchAll(/^\s*(?:const|let|var)\s+(\w+SelfTests?)\s*=/gm), ...src.matchAll(/^\s*(?:window|root)\.(\w+SelfTests?|__BB_RUN_\w+_TESTS__)\s*=/gm)].map((m) => m[1]))];
const browser = await chromium.launch(), page = await browser.newPage();
await page.clock.setFixedTime(new Date("2026-10-19T12:00:00Z"));
await page.route("**/*", (r) => r.request().url().startsWith("file:") ? r.continue() : r.abort()); await page.goto("file://" + path.join(dir, "..", "index.html"), { waitUntil: "domcontentloaded" }); await page.waitForFunction(() => typeof bbTeamPoints === "function" && window.BBEvidence);
await page.addScriptTag({ path: file });
/* a self-test that is added or taken away is written here too */
const known = ["__BB_RUN_MATH_TESTS__", "__BB_RUN_SPORTY_FAST_TESTS__", "bbCompactFetchStatusSelfTest", "bbEuroH2HSideCodeSelfTest", "bbEuroNestedTeamResolverSelfTest", "bbGradeNaNGuardSelfTest", "bbP2FixSelfTest", "bbP3HistoryProviderPolicySelfTest", "bbPriority2MatchupEfficiencySelfTest", "bbPriority3DataIntegritySelfTest", "bbRunSelfTests", "bbStage10AdvancedFeaturesSelfTest", "bbStage10Issue10And27SelfTest", "bbStage3RunIntegritySelfTests", "bbStage9AdvancedStatsSelfTest", "bbTier3NonRegressionSelfTest", "euroleagueGameSideAliasSelfTest"];
ok("the self-tests are found, every one", JSON.stringify(names.slice().sort()) === JSON.stringify(known.slice().sort()), names.filter((n) => !known.includes(n)).concat(known.filter((n) => !names.includes(n))));
for (const n of names) {
  const r = await page.evaluate(async (n) => { try { const f = window[n] || (0, eval)(n), x = await f(), bad = Array.isArray(x) ? x : x.fails || x.failed; return { bad: Array.isArray(bad) ? bad : bad ? [bad, (x.results || []).filter((y) => !(y.pass || y.ok || y.passed)).slice(0, 5)] : [], ok: Array.isArray(x) || x.ok !== false }; } catch (e) { return { bad: [String(e && e.stack || e).slice(0, 300)] }; } }, n);
  ok(n, r.ok && !r.bad.length, r);
}
await browser.close(); console.log("the page's self-tests: " + pass + " passed, " + fail + " failed"); if (fail) process.exit(1);
