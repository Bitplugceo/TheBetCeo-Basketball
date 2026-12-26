/* LOCKED NOTE #794 (LOCKED #794): the viewport test follows the no-zoom order. */
/* The page's own self-tests (tests/page-self-tests.js) are put into the page and every one is started. They stood in the page before, where nothing ever started them.
   The clock stands still at 19 October 2026: the made-up games in them have fixed dates. */
import { createRequire } from "module"; import fs from "fs"; import path from "path"; import { fileURLToPath } from "url";
const { chromium } = createRequire(import.meta.url)("playwright"), dir = path.dirname(fileURLToPath(import.meta.url)), file = path.join(dir, "page-self-tests.js"), src = fs.readFileSync(file, "utf8");
let pass = 0, fail = 0; const ok = (name, c, extra) => { if (c) pass++; else { fail++; console.log("  FAIL " + name + (extra === undefined ? "" : " — " + JSON.stringify(extra).slice(0, 900))); } };
const names = [...new Set([...src.matchAll(/^function (\w+SelfTests?)\(/gm), ...src.matchAll(/^(?:window|root)\.(\w+SelfTests?|__BB_RUN_\w+_TESTS__) = /gm)].map((m) => m[1]))];
const browser = await chromium.launch(), page = await browser.newPage();
await page.clock.setFixedTime(new Date("2026-10-19T12:00:00Z"));
await page.route("**/*", (r) => r.request().url().startsWith("file:") ? r.continue() : r.abort()); await page.goto("file://" + path.join(dir, "..", "index.html"), { waitUntil: "domcontentloaded" }); await page.waitForFunction(() => typeof bbTeamPoints === "function" && window.BBEvidence);
await page.addScriptTag({ path: file });
ok("the self-tests are found", names.length >= 15, names);
for (const n of names) {
  const r = await page.evaluate(async (n) => { try { const f = window[n] || (0, eval)(n), x = await f(), bad = Array.isArray(x) ? x : x.fails || x.failed; return { bad: Array.isArray(bad) ? bad : bad ? [bad, (x.results || []).filter((y) => !(y.pass || y.ok || y.passed)).slice(0, 5)] : [], ok: Array.isArray(x) || x.ok !== false }; } catch (e) { return { bad: [String(e && e.stack || e).slice(0, 300)] }; } }, n);
  ok(n, r.ok && !r.bad.length, r);
}
await browser.close(); console.log("the page's self-tests: " + pass + " passed, " + fail + " failed"); if (fail) process.exit(1);
