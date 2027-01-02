/* The report of the tracked picks is filled and sorted by letter, and two picks with the same chance can be told apart for the LOCK (both stopped with an error when getConfidenceRank was deleted). Synthetic data.
   Run: node tests/bb-page-report.test.mjs */
import { createRequire } from "module"; import path from "path"; import { fileURLToPath } from "url"; const { chromium } = createRequire(import.meta.url)("playwright");
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log("  FAIL " + n + " — " + JSON.stringify(x)); } };
const browser = await chromium.launch(), page = await browser.newPage(); await page.route("**/*", (r) => r.request().url().startsWith("file:") ? r.continue() : r.abort());
await page.goto("file://" + path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "index.html")); await page.waitForFunction(() => typeof renderTrackerAnalytics === "function" && typeof selectLock === "function"); await page.waitForTimeout(1500);
const R = await page.evaluate(() => {
  const out = {}, t = Date.now(), mk = (i, g, r, m, edge) => ({ id: "x" + i + m, eventId: "90" + i, league: "nba", marketKey: m, market: m, pick: "OVER 220.5", line: 220.5, lineAtPick: 220.5, projection: 229, edge, winProbability: .66, confidenceGrade: g, homeTeam: "A" + i, awayTeam: "B" + i, homeId: "1" + i, awayId: "2" + i, resultStatus: r, settledAt: t - 1e6 * i, createdAt: t - 2e7 * i, eventDate: new Date(t - 1e7 * i).toISOString(), actualScore: "120-110", gameScore: { a: 120, b: 110 } });
  AppState.tracker.state = normalizeTrackerState({ activePicks: [mk(1, "C", "loss", "ft", 9), mk(2, "A", "win", "ft", 9), mk(3, "B", "win", "ft", 9)], archivedPicks: [] });
  try { g_trackerModalView = "report"; } catch (e) {} try { AppState.ui.modalView = "report"; } catch (e) {} try { g_lastRenderedTrackerVersion = null; } catch (e) {} document.getElementById("trackerModal").classList.add("open");
  try { renderTrackerAnalytics(); } catch (e) { out.error = String(e); } out.text = document.getElementById("trackerAnalyticsPanel").textContent.replace(/\s+/g, " ").trim();
  out.rank = ["A", "A-", "b", "B+", "C", "D", "NaN", "", null, undefined].map((g) => { try { return getConfidenceRank(g); } catch (e) { return String(e); } });
  const real = bbLockable, c = (g, mk) => ({ marketKey: mk, pick: "OVER 1", winProbability: .66, confidenceGrade: g, edge: 6, line: 160.5, marketIntegrity: { status: "PASS" } }); bbLockable = () => true;
  try { out.tie = [selectLock([c("B", "ft"), c("A", "h1")]), selectLock([c("A", "ft"), c("C", "h1")])]; } catch (e) { out.tie = String(e); } bbLockable = real; return out;
});
ok("the report is filled, without an error", !R.error && R.text.length > 1000 && !/not defined/.test(R.text), [R.error, R.text.length]);
ok("the letters as numbers: A 4, B 3, C 2, none 0", R.rank.join() === "4,4,3,3,2,2,0,0,0,0", R.rank);
ok("the same chance: the better letter takes the LOCK", JSON.stringify(R.tie) === "[1,0]", R.tie);
await browser.close(); console.log((fail ? "FAIL" : "PASS") + " report: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
