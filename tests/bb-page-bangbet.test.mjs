/* LOCKED #108 LOCKED #109: single tap SportyBet only, double tap Bangbet only. A leg SportyBet refuses goes to a line of SportyBet's own list first. A real page, synthetic data, no real network. */
import { createRequire } from "module"; import path from "path"; import { fileURLToPath } from "url"; const { chromium } = createRequire(import.meta.url)("playwright");
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log("  FAIL " + n + " — " + JSON.stringify(x).slice(0, 1500)); } };
const browser = await chromium.launch(), page = await browser.newPage(), start = Date.now() + 5 * 36e5, errors = []; page.on("pageerror", (e) => errors.push(String(e).slice(0, 200)));
const row = (line, odds, x) => Object.assign({ id: "225", specifier: "total=" + line, status: 0, favourite: 1, outcomes: [{ id: "12", odds: String(odds), status: 0, isActive: 1 }, { id: "13", odds: "1.85", status: 0, isActive: 1 }] }, x);
const ev = (id) => ({ eventId: "sr:match:" + id, homeTeamName: "Home " + id, awayTeamName: "Away " + id, estimateStartTime: start, markets: [row(160.5, 1.9), row(163.5, 2.1)], own: id === "9003" ? [row(158.5, 1.8, { sporty: true })] : [row(160.5, 1.9, { sporty: true })] });
let mode = "pause"; const seen = { book: [], share: [] };
await page.addInitScript(() => localStorage.setItem("BB_LOCK_TOKEN_V2", JSON.stringify({ token: "t".repeat(64), exp: Date.now() + 36e5 })));
await page.route("**/*", async (r) => {
  const q = r.request(), u = decodeURIComponent(q.url()), json = (o, s) => r.fulfill({ status: s || 200, contentType: "application/json", headers: { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*" }, body: JSON.stringify(o) });
  if (u.startsWith("file:")) return r.continue(); if (q.method() === "OPTIONS") return json({}); if (u.includes("/lock/v1/")) return json({ ok: true, configured: true, valid: true });
  if (u.includes("/sporty/events?")) { const E = {}; u.split("ids=")[1].split("&")[0].split(",").forEach((i) => { E["sr:match:" + i] = { data: ev(i) }; }); return json({ ok: true, events: E }); }
  if (u.includes("/sporty/book")) { const S = JSON.parse(q.postData()).selections; seen.book.push(S); if (mode === "pause") return json({ ok: false, error: "rate_limited", reason: "cooldown", retryAfter: 600 }, 429); return S.some((x) => x.eventId === "sr:match:9003" && x.specifier !== "total=158.5") ? json({ ok: false, error: "invalid event data", bizCode: 19000 }, 422) : json({ ok: true, data: { shareCode: "SPORTY1" } }); }
  if (u.includes("bet-api.bangbet.com/api/bet/match/odds")) { const id = JSON.parse(q.postData()).matchId; return json({ result: 1, data: { betradarId: id, producer: 3, marketList: [{ markets: [{ id: "225", specifiers: "total=160.5&", active: true, outcomes: [{ id: "12", odds: 1.91, active: true }, { id: "13", odds: 1.83, active: true }] }] }] } }); }
  if (u.includes("bet-api.bangbet.com/api/bet/share")) { seen.share.push(JSON.parse(q.postData()).items); return json({ result: 1, info: "success", data: "Mxyz12" }); }
  if (u.includes("bet-api.bangbet.com/api/bet/bookingV2")) return json({ result: 1, data: { items: seen.share.at(-1) } });
  return r.abort();
});
await page.goto("file://" + path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "index.html")); await page.waitForFunction(() => window.BBAutoParlay && window.BangBook && document.readyState === "complete"); await page.waitForTimeout(1500);
const book = (mode) => page.evaluate(async ({start, mode}) => {
  const T = window.BBAutoParlay._t, G = (id) => ({ key: "sr:match:" + id, value: "sr:match:" + id, home: "Home " + id, away: "Away " + id, eventDate: new Date(start).toISOString(), league: "acb", best: { marketKey: "ft", side: "OVER", pick: "OVER 160.5", line: 160.5, win: 0.6, evp: 0.7, projection: 175, grade: "B", pushProbability: 0, push: 0, book: { eventId: "sr:match:" + id, marketId: "225", specifier: "total=160.5", outcomeId: "12" } } });
  const games = ["9001", "9002", "9003"].map(G), out = document.createElement("div"), btn = document.createElement("button"); document.body.appendChild(out); T.ctx.tableSel = games; const t0 = performance.now(); await T.bookSlip(games, btn, out, undefined, mode); const ms = performance.now() - t0;

  return { text: out.textContent, ms, codes: (JSON.parse(localStorage.getItem("BB_AP_BOOKINGS_V1") || "{}").codes || []) };
}, {start, mode});
let R = await book("sportybet");
ok("single tap SportyBet only: SportyBet pauses, no Bangbet code is made", R.codes.length === 0 && seen.share.length === 0, [R, seen.share]);
ok("the text says that SportyBet did not book, with no Bangbet code beside it", /Could not book on SportyBet/.test(R.text) && !/Bangbet code/.test(R.text), R.text);
R = await book("bangbet");
ok("double tap Bangbet only: Bangbet code made, no SportyBet booking call", R.codes.length === 1 && R.codes[0].code === "Mxyz12" && R.codes[0].legs.length === 3 && /Bangbet/.test(R.codes[0].label) && seen.book.length === 1, [R, seen.book.length]);
ok("the text says booked on Bangbet", /Booked on Bangbet/.test(R.text) && /Bangbet code Mxyz12 holds 3 of 3 games/.test(R.text), R.text);
ok("Bangbet gets its own spelling, its own price and the pick's side", seen.share.length === 1 && seen.share[0].length === 3 && seen.share[0].every((x) => x.specifiers === "total=160.5&" && x.odds === 1.91 && x.outcomeId === "12" && x.sportId === "sr:sport:2"), seen.share);
ok("our server is told which lines stand in SportyBet's own list", seen.book[0].map((x) => x.own).join() === "true,true,false", seen.book[0]);
mode = "open"; seen.book.length = 0; R = await book("sportybet");
const last = seen.book.at(-1);
ok("SportyBet refuses one line: that game goes to the line of SportyBet's own list, and all three are on the code", R.codes.some((c) => c.code === "SPORTY1" && c.legs.length === 3 && /158\.5/.test(c.moved.join())) && last.some((x) => x.eventId === "sr:match:9003" && x.specifier === "total=158.5"), [R, seen.book.map((s) => s.map((x) => x.eventId.slice(9) + x.specifier))]);
ok("few questions were needed", seen.book.length <= 5, seen.book.length);
ok("SportyBet code added once, earlier Bangbet code still only once, no new Bangbet backup", R.codes.length === 2 && R.codes.filter((c) => c.code === "Mxyz12").length === 1 && R.codes.filter((c) => c.code === "SPORTY1").length === 1 && seen.share.length === 1, [R.codes, seen.share.length]);
ok("SportyBet code is direct and labelled, with its seconds", R.codes.some((c) => c.code === "SPORTY1" && /SportyBet/.test(c.label)) && /Booked on SportyBet in [\d.]+s/.test(R.text) && R.ms < 5000, [R.text, R.ms]);
ok("no error in the page", !errors.length, errors);
await browser.close(); console.log(`bangbet in the page: ${pass} passed, ${fail} failed`); if (fail) process.exit(1);
