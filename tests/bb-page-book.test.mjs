/* Booking a slip: all games are read in one question (15 a time), once, and one game that does not answer is left out instead of stopping the whole slip. Synthetic data only. */
import { createRequire } from "module"; const require = createRequire(import.meta.url); const { chromium } = require("playwright");
import path from "path"; import { fileURLToPath } from "url";
const __dirname = path.dirname(fileURLToPath(import.meta.url));
let pass = 0, fail = 0; const ok = (name, c, extra) => { if (c) pass++; else { fail++; console.log("  FAIL " + name + (extra ? " — " + extra : "")); } };
const browser = await chromium.launch(); const page = await browser.newPage(), start = Date.now() + 5 * 36e5, seen = { batch: [], one: [], book: [] };
const ev = (id, line, home) => ({ eventId: "sr:match:" + id, homeTeamName: home || "Home " + id, awayTeamName: "Away " + id, estimateStartTime: start, markets: [{ id: "225", specifier: "total=" + line, status: 0, outcomes: [{ id: "12", desc: "Over", status: 0, isActive: 1 }, { id: "13", desc: "Under", status: 0, isActive: 1 }] }] });
await page.addInitScript(() => localStorage.setItem("BB_LOCK_TOKEN_V2", JSON.stringify({ token: "t".repeat(64), exp: Date.now() + 36e5 })));
await page.route("**/*", async (r) => {
  const u = r.request().url(), json = (o, s) => r.fulfill({ status: s || 200, contentType: "application/json", headers: { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*" }, body: JSON.stringify(o) });
  if (u.startsWith("file:")) return r.continue();
  if (r.request().method() === "OPTIONS") return json({});
  if (u.includes("/lock/v1/")) return json({ ok: true, locked: false });
  if (u.includes("/sporty/events?")) { const ids = new URL(u).searchParams.get("ids").split(","); seen.batch.push(ids); const E = {}; ids.forEach((i) => { if (+i < 9018) E["sr:match:" + i] = { data: ev(i, i === "9003" ? 161.5 : 160.5) }; }); return json({ ok: true, events: E }); }
  if (u.includes("/sporty/event?")) { const i = decodeURIComponent(u).match(/match:(\d+)/)[1]; seen.one.push(i); return i === "9018" ? json({ ok: true, data: ev(i, 160.5) }) : json({ ok: false, error: "event_not_available" }, 404); }
  if (u.includes("/sporty/book")) { seen.book.push(JSON.parse(r.request().postData()).selections); return json({ ok: true, data: { shareCode: "ABC123" } }); }
  return r.abort();
});
await page.goto("file://" + path.join(__dirname, "..", "index.html")); await page.waitForTimeout(3000); seen.batch.length = seen.one.length = 0;
const R = await page.evaluate(async (start) => {
  const T = window.BBAutoParlay._t, G = (id) => ({ key: "sr:match:" + id, value: "sr:match:" + id, home: "Home " + id, away: "Away " + id, eventDate: new Date(start).toISOString(), league: "acb", best: { marketKey: "ft", side: "OVER", pick: "OVER 160.5", line: 160.5, win: 0.6, pushProbability: 0, book: { eventId: "sr:match:" + id, marketId: "225", specifier: "total=160.5", outcomeId: "12" } } });
  const games = []; for (let i = 9000; i < 9020; i++) games.push(G(i)); const skipped = [], t0 = performance.now();
  const a = await T.validateLegs(games, skipped), code = a.length ? await T.postBook(a) : ""; return { n: a.length, skipped, code, ms: performance.now() - t0 };
}, start);
ok("20 games are read in two questions of 15 and 5", seen.batch.length === 2 && seen.batch[0].length === 15 && seen.batch[1].length === 5, JSON.stringify(seen.batch.map((x) => x.length)));
ok("only the two games the big question did not bring are asked for on their own, once", seen.one.sort().join() === "9018,9019", seen.one.join());
ok("18 games are booked in one go, the moved line and the silent game are left out and named", R.n === 18 && R.code === "ABC123" && seen.book.length === 1 && seen.book[0].length === 18 && R.skipped.length === 2 && /9003/.test(R.skipped.join()) && /9019/.test(R.skipped.join()), JSON.stringify(R));
await browser.close(); console.log(`booking: ${pass} passed, ${fail} failed`); if (fail) process.exit(1);
