/* LOCKED NOTES of the second round: LOCKED #1475 (issue 784) */
/* Booking a slip: all games are read in one question (15 a time), once, and one game that does not answer is left out instead of stopping the whole slip. Synthetic data only. */
import { createRequire } from "module"; const require = createRequire(import.meta.url); const { chromium } = require("playwright");
import path from "path"; import { fileURLToPath } from "url";
const __dirname = path.dirname(fileURLToPath(import.meta.url));
let pass = 0, fail = 0; const ok = (name, c, extra) => { if (c) pass++; else { fail++; console.log("  FAIL " + name + (extra ? " — " + extra : "")); } };
const browser = await chromium.launch(); const page = await browser.newPage(), start = Date.now() + 5 * 36e5, seen = { batch: [], one: [], book: [] }; let bad = "", odd = null;
const ev = (id, line, home) => ({ eventId: "sr:match:" + id, homeTeamName: home || "Home " + id, awayTeamName: "Away " + id, estimateStartTime: start, markets: [{ id: "225", specifier: "total=" + line, status: 0, outcomes: [{ id: "12", desc: "Over", odds: "1.90", status: 0, isActive: 1 }, { id: "13", desc: "Under", odds: "1.90", status: 0, isActive: 1 }] }] });
await page.addInitScript(() => localStorage.setItem("BB_LOCK_TOKEN_V2", JSON.stringify({ token: "t".repeat(64), exp: Date.now() + 36e5 })));
await page.route("**/*", async (r) => {
  const u = r.request().url(), json = (o, s) => r.fulfill({ status: s || 200, contentType: "application/json", headers: { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*" }, body: JSON.stringify(o) });
  if (u.startsWith("file:")) return r.continue();
  if (r.request().method() === "OPTIONS") return json({});
  if (u.includes("/lock/v1/")) return json({ ok: true, configured: true, valid: true });
  if (u.includes("/sporty/events?")) { const ids = new URL(u).searchParams.get("ids").split(","); seen.batch.push(ids); const E = {}; ids.forEach((i) => { if (+i < 9018) E["sr:match:" + i] = { data: ev(i, i === "9003" ? 161.5 : 160.5) }; }); return json({ ok: true, events: E }); }
  if (u.includes("/sporty/event?")) { const i = decodeURIComponent(u).match(/match:(\d+)/)[1]; seen.one.push(i); return i === "9018" ? json({ ok: true, data: ev(i, 160.5) }) : json({ ok: false, error: "event_not_available" }, 404); }
  if (u.includes("/sporty/book")) { seen.book.push(JSON.parse(r.request().postData()).selections); return json({ ok: true, data: { shareCode: "ABC123" } }); }
  return r.abort();
});
await page.goto("file://" + path.join(__dirname, "..", "index.html")); await page.waitForTimeout(3000); seen.batch.length = seen.one.length = 0;
const R = await page.evaluate(async (start) => {
  const T = window.BBAutoParlay._t, G = (id) => ({ key: "sr:match:" + id, value: "sr:match:" + id, home: "Home " + id, away: "Away " + id, eventDate: new Date(start).toISOString(), league: "acb", best: { marketKey: "ft", side: "OVER", pick: "OVER 160.5", line: 160.5, win: 0.6, pushProbability: 0, book: { eventId: "sr:match:" + id, marketId: "225", specifier: "total=160.5", outcomeId: "12" } } });
  const games = []; for (let i = 9000; i < 9020; i++) games.push(G(i)); const skipped = [], t0 = performance.now();
  const a = await T.validateLegs(games, skipped), code = a.length ? await T.postBook(a) : ""; return { n: a.length, skipped, code, moved: a.filter((v) => v.game.best.movedFrom).map((v) => v.game.home + " " + v.game.best.movedFrom + ">" + v.game.best.pick), ms: performance.now() - t0 };
}, start);
ok("20 games are read in two questions of 15 and 5", seen.batch.length === 2 && seen.batch[0].length === 15 && seen.batch[1].length === 5, JSON.stringify(seen.batch.map((x) => x.length)));
ok("only the two games the big question did not bring are asked for on their own, once", seen.one.sort().join() === "9018,9019", seen.one.join());
ok("19 games are booked in one go: the moved line goes to the line of now, only the silent game is left out and named", R.n === 19 && R.code === "ABC123" && seen.book.length === 1 && seen.book[0].length === 19 && R.skipped.length === 1 && /9019/.test(R.skipped.join()) && R.moved.join() === "Home 9003 OVER 160.5>OVER 161.5", JSON.stringify(R));
ok("the booking carries the line of now and the names of the teams", seen.book[0].some((s) => s.eventId === "sr:match:9003" && s.marketId === "225" && s.specifier === "total=161.5" && s.outcomeId === "12" && s.home === "Home 9003" && s.away === "Away 9003" && s.start === start), JSON.stringify(seen.book[0][3]));

/* the owner's slip of 23 Dec: one leg SportyBet refuses, and games whose prediction carries another service's number */
odd = [["9101", "Real Madrid", "Valencia"], ["9102", "Baskonia", "Unicaja"]].map((x) => Object.assign(ev(x[0], 160.5), { homeTeamName: x[1], awayTeamName: x[2], homeTeamId: "h" + x[0], awayTeamId: "a" + x[0], status: 0, sbEventId: "sr:match:" + x[0], provider: "sportybet-snapshot" })); bad = "9005"; seen.book.length = 0;
await page.unroute("**/*").catch(() => {}); await page.route("**/*", async (r) => {
  const u = decodeURIComponent(r.request().url()), json = (o, s) => r.fulfill({ status: s || 200, contentType: "application/json", headers: { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*" }, body: JSON.stringify(o) }); if (r.request().method() === "OPTIONS") return json({}); if (u.includes("/lock/v1/")) return json({ ok: true, configured: true, valid: true });
  const E = (i) => odd.find((e) => e.eventId === "sr:match:" + i) || (/^90/.test(i) ? ev(i, 160.5) : null), wrap = (i) => ({ ok: true, provider: "sportybet-snapshot", sbEventId: "sr:match:" + i, data: E(i) });
  if (u.includes("/sporty/events?")) { const out = {}; u.split("ids=")[1].split("&")[0].split(",").forEach((i) => { if (E(i)) out["sr:match:" + i] = wrap(i); }); return json({ ok: true, events: out }); }
  if (u.includes("/sporty/event?")) { const i = u.match(/match:(\d+)/)[1]; return E(i) ? json(wrap(i)) : json({ ok: false, error: "event_not_available" }, 404); }
  if (u.includes("/sporty/list")) return json({ ok: true, bizCode: 10000, provider: "cloudbet", page: 1, pageSize: 100, totalNum: odd.length, eventCount: odd.length, hasMore: false, endOfData: true, builtAt: Date.now(), data: { totalNum: odd.length, tournaments: [{ id: "1", name: "Liga ACB", categoryName: "Spain", events: odd }] } });
  if (u.includes("/sporty/book")) { const S = JSON.parse(r.request().postData()).selections; seen.book.push(S.map((x) => x.eventId.slice(9))); seen.full = S; return S.some((x) => x.eventId.endsWith(bad)) ? json({ ok: false, error: "booking_failed", bizCode: 19000, message: "invalid event data, no market there" }, 502) : json({ ok: true, data: { shareCode: "OWNER1" } }); }
  return r.abort();
});
const Q = await page.evaluate(async (start) => {
  const T = window.BBAutoParlay._t, G = (id, h, a, book, line) => ({ key: "k" + id, value: id, home: h, away: a, eventDate: new Date(start).toISOString(), league: "acb", best: { market: "FT Total", marketKey: "ft", side: "", grade: "B", pick: "OVER " + (line || 160.5), line: line || 160.5, win: 0.6, push: 0, pushProbability: 0, book: book ? { eventId: "sr:match:" + id, marketId: "225", specifier: "total=160.5", outcomeId: "12" } : {} } });
  const g = []; for (let i = 9000; i < 9010; i++) g.push(G(String(i), "Home " + i, "Away " + i, true)); g.push(G("401700001", "Real Madrid", "Valencia"), G("401700002", "Baskonia", "Unicaja", false, 170.5), G("401700003", "Joventut", "Manresa"));
  const filled = await T.fillBooks(g, null), pf = (T.preflightLegs || window.BBAutoParlay.preflightLegs)(filled), skipped = pf.skipped, a = await T.validateLegs(pf.candidates, skipped), n = a.length, b = await T.bookSafe(a, skipped, null);
  const key = (x) => JSON.stringify([["k", "h", "a", "d", "ft", "OVER 1", "1", "", "", ...x]]); return { n, got: filled[10].best.book, code: b.code, legs: b.legs.map((v) => v.game.home), moved: b.moved, skipped, same: [T.sameSlip(key(["", "", "", ""]), key(["1", "2", "3", "4"])), T.sameSlip(key(["1", "2", "3", "4"]), key(["9", "2", "3", "4"])), T.sameSlip(key(["", "", "", ""]), key(["1", "2", "3", "4"]).replace("OVER 1", "OVER 2"))] };
}, start);
ok("a prediction with another service's number is found by its teams and its start, and booked", Q.got && Q.got.eventId === "sr:match:9101" && Q.legs.includes("Real Madrid"), JSON.stringify(Q));
ok("one refused leg does not stop the slip: the other games are booked and it is named", Q.code === "OWNER1" && Q.n === 12 && Q.legs.length === 11 && !Q.legs.includes("Home 9005") && Q.skipped.some((t) => /Home 9005/.test(t)), JSON.stringify([Q, seen.book.map((x) => x.length)]));
ok("a line that is gone when Book is tapped follows the line of now", Q.legs.includes("Baskonia") && Q.moved.join() === "Baskonia vs Unicaja: OVER 170.5 → OVER 160.5" && seen.full.some((s) => s.eventId === "sr:match:9102" && s.marketId === "225" && s.specifier === "total=160.5" && s.outcomeId === "12"), JSON.stringify(Q));
ok("each game that stays out says why", Q.skipped.some((t) => /Joventut.*does not have this game/.test(t)), JSON.stringify(Q.skipped));
ok("a selection found in the meantime is no changed slip, another pick is", Q.same.join() === "true,false,false", Q.same.join());
await browser.close(); console.log(`booking: ${pass} passed, ${fail} failed`); if (fail) process.exit(1);
