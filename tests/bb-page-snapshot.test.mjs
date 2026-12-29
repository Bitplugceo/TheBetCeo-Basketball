/* LOCKED NOTES of the second round: LOCKED #1562 (issue 1078) */
/* Basketball page against a mocked worker that serves the SportyBet snapshot (test data only, never stored).
   Checks: the main-page league selector always shows the full registry regardless of the fixture day; Auto Parley owns its separate day-filtered league list; a match's lines fill from
   the snapshot even when it is 25 min old; the page never calls SportyBet or Cloudbet routes itself. */
import { createRequire } from "module"; const require = createRequire(import.meta.url); const { chromium } = require("playwright");
import path from "path"; import { fileURLToPath } from "url";
import * as S from "../worker/bb-snapshot.js";
const __dirname = path.dirname(fileURLToPath(import.meta.url));
let pass = 0, fail = 0; const ok = (name, c, extra) => { if (c) pass++; else { fail++; console.log("  FAIL " + name + (extra ? " — " + extra : "")); } };
const store = new Map(); const ENV = { BRAIN_BUCKET: { get: async (k) => store.has(k) ? { text: async () => store.get(k) } : null, put: async (k, v) => { store.set(k, String(v)); } } };
const now = Date.now(), H = 3600e3, M = 60e3;
const day = (off, h) => { const d = new Date(); d.setDate(d.getDate() + off); d.setHours(h, 0, 0, 0); return d.getTime(); };
const todayT = Math.max(now + 2 * H, day(0, 21)) > day(0, 23) + 59 * M ? null : Math.max(now + 2 * H, day(0, 21));
const mk = (id, spec, fav, oa, ob, ids, desc) => ({ id, desc, specifier: spec, status: 0, favourite: fav, outcomes: [{ id: ids[0], desc: ids[0] === "12" ? "Over " + spec.split("=")[1] : "Home", odds: oa, isActive: 1 }, { id: ids[1], desc: ids[1] === "13" ? "Under " + spec.split("=")[1] : "Away", odds: ob, isActive: 1 }] });
const ev = (n, t, tn, cat, h, a) => ({ eventId: "sr:match:" + n, homeTeamName: h, awayTeamName: a, estimateStartTime: t, status: 0, sport: { category: { id: "c" + cat, name: cat, tournament: { id: "sr:tournament:" + n, name: tn } } },
  markets: [mk("225", "total=160.5", 1, "1.87", "1.93", ["12", "13"], "Over/Under"), mk("223", "hcp=-4.5", 1, "1.9", "1.9", ["1714", "1715"], "Handicap")] });
const events = [];
if (todayT) events.push(ev(1, todayT, "Liga ACB", "Spain", "Real Madrid", "FC Barcelona"));
events.push(ev(2, day(1, 20), "Serie A", "Italy", "Olimpia Milano", "Virtus Bologna"));
await S.bbsRefresh(ENV, { fetchPage: async () => ({ status: 200, text: JSON.stringify({ bizCode: 10000, data: { totalNum: events.length, tournaments: [{ events }] } }) }) }, now - 25 * M);
const listBody = (p) => S.bbsListResponse(ENV, p, now), evBody = (id) => S.bbsEventResponse(ENV, id, now);
const browser = await chromium.launch(); const page = await browser.newPage();
await page.addInitScript(() => { try { localStorage.setItem("BB_LOCK_TOKEN_V2", JSON.stringify({ token: "t".repeat(64), exp: Date.now() + 3600e3 })); } catch (_e) {} });
const errors = []; page.on("pageerror", (e) => errors.push(String(e)));
const seen = { list: 0, event: 0, cb: 0, sb: 0 };
await page.route("**/*", async (r) => { const u = r.request().url();
  if (u.startsWith("file:")) return r.continue();
  if (/sportybet\.com|cloudbet\.com|\/sporty\/cb\//.test(u)) { seen.sb++; return r.abort(); }
  if (u.includes("/sporty/list")) { seen.list++; const q = new URL(u); const x = await listBody(Number(q.searchParams.get("page")) || 1); return r.fulfill({ status: x.status, contentType: "application/json", body: JSON.stringify(x.body) }); }
  if (u.includes("/sporty/event?")) { seen.event++; const q = new URL(u); const x = await evBody(q.searchParams.get("id")); return r.fulfill({ status: x.status, contentType: "application/json", body: JSON.stringify(x.body) }); }
  if (u.includes("/lock/v1/")) return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, configured: true, valid: true }) });
  return r.abort(); });
await page.goto("file://" + path.join(__dirname, "..", "index.html"));
await page.waitForTimeout(6000);
const st0 = await page.evaluate(async () => { await window.bbDayLeagues.apply(); return window.bbDayLeagues.state(); });
const shown = async () => page.evaluate(() => Array.from(document.getElementById("leagueSelect").options).filter((o) => o.value && !o.hidden).map((o) => o.value));
const s0 = await shown();
ok("main page shows the full league registry on Today", s0.length > 250 && s0.includes("acb") && s0.includes("ncaa") && s0.includes("ncaaw") && s0.includes("wnba"), JSON.stringify({ count: s0.length, state: st0 }));
await page.evaluate(async () => { window.__bbFixtureDay = 1; await window.bbDayLeagues.apply(); });
const s1 = await shown();
ok("changing Today/Tomorrow does not hide main-page leagues", s1.length > 250 && JSON.stringify(s0) === JSON.stringify(s1), JSON.stringify({ before: s0.length, after: s1.length }));
/* Auto Parlay's own list holds only the leagues with games on its own day */
await page.evaluate(() => { window.__bbFixtureDay = 0; BBAutoParlay.open(); });
const own = async (d) => { await page.evaluate((d) => { document.querySelector('#apDayMenu [data-d="' + d + '"]').click(); if (!document.getElementById("apLeagueModal").classList.contains("open")) document.getElementById("apLeaguesBtn").click(); }, d); await page.waitForFunction((want) => { const l = [...document.querySelectorAll("#apLeagueList input[value]")].map((i) => i.value); return l.includes(want); }, d ? "italy" : "acb", { timeout: 8000 }).catch(() => {}); return page.evaluate(() => [...document.querySelectorAll("#apLeagueList input[value]")].map((i) => i.value)); };
const own0 = todayT ? await own(0) : ["acb"], own1 = await own(1);
ok("Auto Parlay shows today's league today and tomorrow's league tomorrow, the main page keeps all", own0.join() === "acb" && own1.length === 1 && own1[0] !== "acb" && JSON.stringify(await shown()) === JSON.stringify(s0), JSON.stringify([own0, own1]));
await page.evaluate(() => { const m = document.getElementById("apLeagueModal"); if (m) m.classList.remove("open"); });
/* lines from the snapshot, 25 min old, still fill */
const fill = await page.evaluate(async (id) => {
  const r = await bbSportyFetchEvent({ eventId: id, homeTeamName: "", awayTeamName: "", estimateStartTime: null }, "test|" + id, {});
  const d = r && r.data; return { ok: !!d, provider: d && d._bbProvider, age: d && d._cloudbetQuoteAgeMs, n: d && d.markets && d.markets.length };
}, "sr:match:2");
ok("event read from the snapshot (provider, age known, markets)", fill.ok && fill.provider === "sportybet-snapshot" && fill.age >= 24 * 60e3 && fill.n === 2, JSON.stringify(fill));
const gate = await page.evaluate(async (id) => { const r = await bbSportyFetchEvent({ eventId: id, homeTeamName: "", awayTeamName: "", estimateStartTime: null }, "test2|" + id, {}); const ap = bbAutoApplyEvent({ data: r.data, stale: r.stale === true, eventId: id, swapped: false }, "lba", "Olimpia Milano", "Virtus Bologna"); return { skipped: ap.skipped, age: ap.snapAgeMin, filled: ap.filled, ft: (document.getElementById("ftMarket") || {}).value, hcp: (document.getElementById("hcpMarket") || {}).value }; }, "sr:match:2");
ok("a 25-min-old snapshot is not refused; lines fill (FT 160.5, handicap -4.5)", gate.skipped.indexOf("STALE_OR_EXPIRED_CLOUDBET_QUOTE") < 0 && gate.age >= 24 && gate.ft === "160.5" && /-4\.5/.test(gate.hcp), JSON.stringify(gate));
/* BB-AP-BOOK-ID-V1: an Auto Parlay pick on a filled SportyBet line gets its booking identity (Over 12 / Under 13);
   a pick on a different line gets none */
const bk = await page.evaluate(() => {
  const AP = window.BBAutoParlay; if (!AP || !AP.attachSportyBook) return { missing: true };
  const ps = [{ marketKey: "ft", pick: "OVER 160.5", line: 160.5 }, { marketKey: "ft", pick: "UNDER 160.5", line: 160.5 }, { marketKey: "ft", pick: "OVER 158.5", line: 158.5 }, { marketKey: "handicap", pick: "Olimpia Milano -4.5", line: -4.5 }];
  const n = AP.attachSportyBook(ps, { eventId: "sr:match:2" }, {});
  return { n, b: ps.map((p) => p.sportyBook || null), priced: ps.some((p) => /price|odds/i.test(JSON.stringify(p))) };
});
ok("Auto Parlay picks get the SportyBet identity from the filled lines (Book on SportyBet shows)", bk.n === 2 && bk.b[0] && bk.b[0].eventId === "sr:match:2" && bk.b[0].marketId === "225" && bk.b[0].specifier === "total=160.5" && bk.b[0].outcomeId === "12" && bk.b[1].outcomeId === "13" && bk.priced === false && !bk.b[2] && !bk.b[3], JSON.stringify(bk));
ok("the page never called SportyBet or Cloudbet itself", seen.sb === 0, JSON.stringify(seen));
ok("no page errors", errors.length === 0, errors.slice(0, 3).join(" | "));
await browser.close();
console.log(`bb page snapshot tests: ${pass} passed, ${fail} failed`); if (fail) process.exit(1);
