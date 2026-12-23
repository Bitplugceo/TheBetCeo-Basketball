/* Browser regression: the rule on the meetings (3 of 5) stops totals only; for winner and handicap the check is just shown (owner's order of 23 Dec 2026, after the
   backtest beside past bookmaker lines). Synthetic data only, nothing leaves the page. */
import { createRequire } from "module"; import path from "node:path"; import { fileURLToPath } from "node:url";
const { chromium } = createRequire(import.meta.url)("playwright"), file = "file://" + path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "index.html");
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log("  FAIL " + n + (x === undefined ? "" : " — " + JSON.stringify(x).slice(0, 900))); } };
const browser = await chromium.launch(), page = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage(), errors = []; page.on("pageerror", (e) => errors.push(String(e)));
await page.addInitScript(() => { try { localStorage.setItem("BB_LOCK_TOKEN_V2", JSON.stringify({ token: "t".repeat(64), exp: Date.now() + 36e5 })); } catch (_e) {} });
await page.route("**/*", (r) => (r.request().url().startsWith("file:") ? r.continue() : r.request().url().includes("/lock/v1/") ? r.fulfill({ status: 200, contentType: "application/json", body: '{"ok":true,"locked":false}' }) : r.abort()));
await page.goto(file); await page.waitForFunction(() => typeof bb710ApplyGate === "function" && typeof bbSetStrictQualificationMode === "function", null, { timeout: 60000 });
const R = await page.evaluate(() => {
  bb710CutoffMs = () => Date.now(); bb710H2HTeamIds = () => ({ A: "1", B: "2" }); getLeagueMarketEligibility = () => ({ playable: true, reason: "" }); bb710H2HMargins = () => [-14, -13, -15, -12, -14]; bb710H2H = () => [150, 151, 152, 153, 154].map((v, i) => ({ fixtureId: "f" + i, timestamp: 9 - i, value: v }));
  const run = (p, mode) => { bbSetStrictQualificationMode(document.getElementById("bbDisableStrictQualification"), mode, true); const o = Object.assign({ league: "nba" }, p), hit = bb710ApplyGate(o, {}); return [hit, o.pick, o.sevenTen.status, o.sevenTen.hardVetoWouldApply === true, o.sevenTen.detail || ""]; };
  const ft = { marketKey: "ft", pick: "OVER 210.5", line: 210.5 }, hc = { marketKey: "handicap", pick: "TEAM A -5.5", line: -5.5 };
  return { hard: run(ft, "hard"), normal: run(ft, "normal"), hcp: ["hard", "strong", "normal"].map((m) => run(hc, m)), hides: ["ft", "team_a", "h1", "handicap", "winner"].map((k) => bbH2HHides({ marketKey: k, h2hStatus: "FAIL" })), pass: bbH2HHides({ marketKey: "ft", h2hStatus: "PASS" }) };
});
ok("a total against the meetings is no play in Hard and only marked in Normal", R.hard[0] && R.hard[1] === "NO PLAY" && !R.normal[0] && R.normal[1] === "OVER 210.5" && R.normal[3], R);
ok("a handicap is never stopped, the check and the reason are shown", R.hcp.every((x) => !x[0] && x[1] === "TEAM A -5.5" && x[2] === "FAIL" && !x[3] && /only shown/.test(x[4])), R.hcp);
ok("Auto Parlay hides totals for it, never handicap or winner", JSON.stringify(R.hides) === "[true,true,true,false,false]" && !R.pass, R.hides);
ok("no page errors", errors.length === 0, errors.slice(0, 3)); await browser.close();
console.log((fail ? "FAIL" : "PASS") + " bb page meetings: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
