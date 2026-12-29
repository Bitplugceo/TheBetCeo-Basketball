/* LOCKED NOTES of the second round: LOCKED #1552 (issue 1072) */
/* RESULTS-VIEW-V1: the 📊 icon in the Tracked Picks header opens a hidden Results table (Won/Lost/Pending, one main
   pick per game plus its backups, actual result, grade) that can be filtered to chosen leagues. Test data only. */
import { createRequire } from "module"; const require = createRequire(import.meta.url); const { chromium } = require("playwright");
import path from "path"; import { fileURLToPath } from "url";
const __dirname = path.dirname(fileURLToPath(import.meta.url));
let pass = 0, fail = 0; const ok = (name, c, extra) => { if (c) pass++; else { fail++; console.log("  FAIL " + name + (extra ? " — " + extra : "")); } };
const browser = await chromium.launch(); const page = await browser.newPage({ viewport: { width: 400, height: 860 } });
await page.addInitScript(() => { try { localStorage.setItem("BB_LOCK_TOKEN_V2", JSON.stringify({ token: "t".repeat(64), exp: Date.now() + 3600e3 })); } catch (_e) {} });
const errors = []; page.on("pageerror", (e) => errors.push(String(e)));
await page.route("**/*", (r) => r.request().url().startsWith("file:") ? r.continue() : r.request().url().includes("/lock/v1/") ? r.fulfill({ status: 200, contentType: "application/json", body: '{"ok":true,"configured":true,"valid":true}' }) : r.abort());
await page.goto("file://" + path.join(__dirname, "..", "index.html"));
await page.waitForTimeout(5000);
const real = await page.evaluate(() => { try { return { n: window.ResultsView._build().length, ok: true }; } catch (e) { return { ok: false, e: String(e) }; } });
ok("reads the real tracked-picks pool without error", real.ok, JSON.stringify(real));
ok("the 📊 icon is in the Tracked Picks header", await page.evaluate(() => !!document.querySelector("#trackerModal .tracker-head-actions #trackerResultsBtn")));
ok("the Results table is hidden until the icon is tapped", await page.evaluate(() => getComputedStyle(document.getElementById("rvOverlay")).display === "none"));
await page.evaluate(() => {
  const d = new Date(); d.setHours(19, 0, 0, 0); const t = d.toISOString(), y = new Date(d.getTime() - 864e5).toISOString();
  const P = (o) => Object.assign({ resultStatus: "pending", confidenceGrade: "B", edgePct: 2 }, o);
  window.getCanonicalTrackedPicksPool = () => [
    P({ winProbability: 0.82, eventId: "e1", league: "lba", homeTeam: "Roma", awayTeam: "Trieste", eventDate: t, marketKey: "team_b", marketName: "Team B Total", predictionText: "TEAM B OVER 85.5", lineAtPick: 85.5, resultStatus: "win", actualScore: "80-103", confidenceGrade: "A", edgePct: 6 }),
    P({ winProbability: 0.81, eventId: "e1", league: "lba", homeTeam: "Roma", awayTeam: "Trieste", eventDate: t, marketKey: "h1", marketName: "1st Half Total", predictionText: "OVER 89.5", lineAtPick: 89.5, resultStatus: "win", actualScore: "90" }),
    P({ winProbability: 0.75, eventId: "e1", league: "lba", homeTeam: "Roma", awayTeam: "Trieste", eventDate: t, marketKey: "handicap", marketName: "Handicap", predictionText: "AWAY +7.5", lineAtPick: 7.5, resultStatus: "win", actualScore: "80-103" }),
    P({ winProbability: 0.6, eventId: "e2", league: "acb", homeTeam: "Real Madrid", awayTeam: "Barcelona", eventDate: t, marketKey: "ft", marketName: "Full Time Total", predictionText: "UNDER 170.5", lineAtPick: 170.5, resultStatus: "loss", actualScore: "90-88" }),
    P({ eventId: "e9", league: "acb", homeTeam: "Oldgame", awayTeam: "Barcelona", eventDate: y, marketKey: "ft", marketName: "Full Time Total", predictionText: "UNDER 170.5", lineAtPick: 170.5, resultStatus: "loss", actualScore: "90-88" }),
    P({ winProbability: 0.9, eventId: "e3", league: "acb", homeTeam: "Unicaja", awayTeam: "Baskonia", eventDate: t, marketKey: "ft", marketName: "Full Time Total", predictionText: "OVER 160.5", lineAtPick: 160.5 }),
    P({ eventId: "e4", league: "acb", homeTeam: "X", awayTeam: "Y", eventDate: t, marketKey: "ft", predictionText: "NO PLAY" })
  ];
});
await page.evaluate(() => document.getElementById("trackerResultsBtn").click());
const v = await page.evaluate(() => {
  const ov = document.getElementById("rvOverlay"); const rows = Array.from(ov.querySelectorAll("tbody tr")).map((tr) => Array.from(tr.cells).map((c) => c.textContent.trim()));
  return { shown: getComputedStyle(ov).display !== "none", cards: Array.from(ov.querySelectorAll(".rv-card:not(.lk-pct) b")).map((b) => b.textContent), rows };
});
ok("tapping the icon opens the table", v.shown);
ok("Won / Lost / Pending count one main pick per game (no-play left out)", JSON.stringify(v.cards) === '["1","1","1"]', JSON.stringify(v.cards));
const main = v.rows.find((r) => /Roma vs Trieste/.test(r[0])) || [];
ok("main pick: Trieste over 85.5, actual Trieste 103, WON", /Trieste/.test(main[1]) && /85\.5/.test(main[1]) && /^Trieste : 103$/.test(main[2]) && main[3] === "WON", JSON.stringify(main));
ok("main picks only by default (no backups); yesterday's game left out", !v.rows.some((r) => r[0] === "Backup") && !v.rows.some((r) => /Oldgame/.test(r[0])) && v.rows.length === 3, JSON.stringify(v.rows.map((r) => r[0])));
await page.evaluate(() => document.querySelector('#rvOverlay [data-rv="mode"][data-m="all"]').click());
const va = await page.evaluate(() => { const ov = document.getElementById("rvOverlay"); return { cards: Array.from(ov.querySelectorAll(".rv-card:not(.lk-pct) b")).map((b) => b.textContent), rows: Array.from(ov.querySelectorAll("tbody tr")).map((tr) => Array.from(tr.cells).map((c) => c.textContent.trim())) }; });
ok("All picks: backups listed and every pick counted (3 won, 1 lost, 1 pending)", JSON.stringify(va.cards) === '["3","1","1"]', JSON.stringify(va.cards));
const order = v.rows.map((r) => r[0]);
ok("games run by start time, then by the main pick's Win% (Auto Parlay order)", /Unicaja/.test(order[0]) && /Roma/.test(order[1]) && /Real Madrid/.test(order[2]), JSON.stringify(order));
const iMain = va.rows.findIndex((r) => /Roma vs/.test(r[0]));
ok("backups follow in Win% order (highest first)", va.rows[iMain + 1] && va.rows[iMain + 1][0] === "Backup" && va.rows[iMain + 1][1].indexOf("1st Half Total") === 0, JSON.stringify(va.rows[iMain + 1]));
const bks = va.rows.filter((r) => r[0] === "Backup");
ok("two backups under it: 1H over 89.5 = 90 1H, Trieste +7.5 = Trieste won by 23", bks.length === 2 && bks.some((r) => /89\.5/.test(r[1]) && /^1H : 90$/.test(r[2])) && bks.some((r) => /Trieste/.test(r[1]) && /7\.5/.test(r[1]) && /^Trieste won by 23 : 80 - 103$/.test(r[2])), JSON.stringify(bks));
ok("lost and pending games show LOST / PENDING", v.rows.some((r) => /Real Madrid/.test(r[0]) && r[3] === "LOST") && v.rows.some((r) => /Unicaja/.test(r[0]) && r[3] === "PENDING"));
await page.evaluate(() => document.querySelector('#rvOverlay [data-rv="mode"][data-m="main"]').click());
ok("the 🏷️ stands in the Results header, before the refresh button", await page.evaluate(() => { const h = document.querySelector("#rvOverlay .rv-head"), t = h.querySelector('[data-rv="ftoggle"]'); const hr = h.getBoundingClientRect(), tr = t.getBoundingClientRect(); return t.textContent.trim() === "🏷️" && tr.width === 38 && tr.top >= hr.top && tr.bottom <= hr.bottom && tr.right <= h.querySelector(".lk-fresh").getBoundingClientRect().left; }));
/* league filter */
await page.evaluate(() => document.querySelector('#rvOverlay [data-rv="ftoggle"]').click());
const chips = await page.evaluate(() => Array.from(document.querySelectorAll("#rvOverlay .rv-chip")).map((c) => c.textContent));
ok("league chips list every league with its game count", chips.length === 3 && chips[0] === "All leagues (3)" && chips.some((c) => /\(2\)$/.test(c)) && chips.some((c) => /\(1\)$/.test(c)), JSON.stringify(chips));
await page.evaluate(() => document.querySelector('#rvOverlay [data-rv="lg"][data-lg="lba"]').click());
const f = await page.evaluate(() => ({ cards: Array.from(document.querySelectorAll("#rvOverlay .rv-card:not(.lk-pct) b")).map((b) => b.textContent), games: document.querySelectorAll("#rvOverlay tr.rv-main").length, saved: localStorage.getItem("bb_results_leagues_v1") }));
ok("choosing one league shows only its games and counts", JSON.stringify(f.cards) === '["1","0","0"]' && f.games === 1 && f.saved === '["lba"]', JSON.stringify(f));
await page.evaluate(() => document.querySelector('#rvOverlay [data-rv="lg"][data-lg="acb"]').click());
const f2 = await page.evaluate(() => ({ cards: Array.from(document.querySelectorAll("#rvOverlay .rv-card:not(.lk-pct) b")).map((b) => b.textContent), games: document.querySelectorAll("#rvOverlay tr.rv-main").length }));
ok("adding a second league shows both", JSON.stringify(f2.cards) === '["1","1","1"]' && f2.games === 3, JSON.stringify(f2));
ok("the league list fills the page below the header", await page.evaluate(() => { const r = document.getElementById("rvLgPanel").getBoundingClientRect(); return r.bottom >= window.innerHeight - 2 && getComputedStyle(document.getElementById("rvLgPanel")).overflowY === "auto"; }));
ok("header: plain Results title, 🏷️ in a round one like the refresh button", await page.evaluate(() => { const h = document.querySelector("#rvOverlay .rv-head"), t = h.querySelector(".rv-tag"), cs = getComputedStyle(t); return h.firstElementChild.textContent === "Results" && cs.borderTopWidth === "0px" && cs.borderTopLeftRadius === "50%"; }));
const grid = await page.evaluate(() => { const c = Array.from(document.querySelectorAll("#rvOverlay .rv-grid .rv-chip")).map((b) => Math.round(b.getBoundingClientRect().top)); return { n: c.length, firstRow: c.filter((y) => y === c[0]).length }; });
ok("league chips sit 3 to a row", grid.n === 3 && grid.firstRow === 3, JSON.stringify(grid));
await page.evaluate(() => document.querySelector('#rvOverlay [data-rv="fclose"]').click());
ok("✕ on the league list hides all the leagues", await page.evaluate(() => !document.querySelector("#rvLgPanel").classList.contains("open") && document.querySelectorAll("#rvOverlay .rv-chip").length === 0));
await page.evaluate(() => document.querySelector('#rvOverlay [data-rv="ftoggle"]').click());
await page.evaluate(() => document.querySelector('#rvOverlay [data-rv="all"]').click());
const f3 = await page.evaluate(() => ({ cards: Array.from(document.querySelectorAll("#rvOverlay .rv-card:not(.lk-pct) b")).map((b) => b.textContent), games: document.querySelectorAll("#rvOverlay tr.rv-main").length, saved: localStorage.getItem("bb_results_leagues_v1") }));
ok("All leagues brings every game back and forgets the choice", JSON.stringify(f3.cards) === '["1","1","1"]' && f3.games === 3 && (f3.saved === "[]" || f3.saved === null), JSON.stringify(f3));
await page.evaluate(() => document.querySelector('#rvOverlay [data-rv="close"]').click());
ok("✕ closes it", await page.evaluate(() => getComputedStyle(document.getElementById("rvOverlay")).display === "none"));
ok("no page errors", errors.length === 0, errors.slice(0, 3).join(" | "));
await browser.close();
console.log((fail ? "FAIL" : "PASS") + " bb-results-view: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
