/* LOCKED NOTES of the second round: LOCKED #1549 (issue 1069), LOCKED #2335 (issue 798), LOCKED #2336 (issue 799) */
/* Browser regression: nothing on the page waits for anything it does not need.
   Lines come from the fixture's own Cloudbet id while the stats are still loading, Run starts by itself when the stats land,
   list pages are asked for together, a refused line request fails at once, and Auto Parley fills a game from its saved
   prediction (no-play included) without fetching or running. Synthetic data only. */
import { createRequire } from "module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
import path from "node:path";
import { fileURLToPath } from "node:url";
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
let pass = 0, fail = 0;
const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log("  FAIL " + n + (x === undefined ? "" : " — " + JSON.stringify(x))); } };
const KO = Date.now() + 5 * 36e5, iso = new Date(KO).toISOString();
const ev = i => ({ eventId: "sr:match:" + (5000 + i), homeTeamName: i ? "Home " + i : "Boston Celtics", awayTeamName: i ? "Away " + i : "Miami Heat", estimateStartTime: KO, status: "TRADING", __tn: "USA - NBA", __tid: "basketball-usa-nba", markets: [] });
const mk = (id, spec, a, b) => ({ id, specifier: spec, status: 0, desc: "", name: "", outcomes: [{ id: a[0], desc: a[1], odds: "1.90", isActive: 1 }, { id: b[0], desc: b[1], odds: "1.90", isActive: 1 }] });
const ou = (id, line) => mk(id, "total=" + line, ["12", "Over " + line], ["13", "Under " + line]);
let inflight = 0, maxInflight = 0, calls = [], refuse = false;
const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 390, height: 844 } });
const errors = []; page.on("pageerror", e => errors.push(String(e)));
await page.addInitScript(() => localStorage.setItem("BB_LOCK_TOKEN_V2", JSON.stringify({ token: "t".repeat(64), exp: Date.now() + 36e5 })));
const json = (r, body, status = 200) => r.fulfill({ status, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(body) });
await page.route("**/*", async r => {
  const u = r.request().url();
  if (u.startsWith("file:")) return r.continue();
  if (u.includes("/lock/v1/")) return json(r, { ok: true, configured: true, valid: true });
  if (u.includes("/sporty/list")) {
    if (refuse) return json(r, { ok: false, error: "rate_limited", retryAfter: 25 }, 429);
    const pg = Number(new URL(u).searchParams.get("page")); inflight++; maxInflight = Math.max(maxInflight, inflight);
    await new Promise(s => setTimeout(s, 250)); inflight--;
    const evs = Array.from({ length: pg < 4 ? 100 : 20 }, (_, i) => ev((pg - 1) * 100 + i));
    calls.push("list" + pg);
    return json(r, { bizCode: 10000, ok: true, provider: "cloudbet", page: pg, pageSize: 100, totalNum: 320, eventCount: evs.length, hasMore: pg < 4, endOfData: pg >= 4, data: { tournaments: [{ id: "basketball-usa-nba", name: "USA - NBA", category: { name: "USA" }, sport: { name: "Basketball" }, events: evs }] } });
  }
  if (u.includes("/sporty/event?")) {
    const id = new URL(u).searchParams.get("id"); calls.push("event " + id + (new URL(u).searchParams.get("fresh") ? " fresh" : ""));
    if (id !== "sr:match:5000") return json(r, { ok: false, error: "event_unavailable" }, 404);
    const e = Object.assign(ev(0), { markets: [ou("225", 220.5), ou("68", 110.5), ou("227", 112.5), ou("228", 108.5)] });
    return json(r, { bizCode: 10000, ok: true, provider: "cloudbet", quoteAgeMs: 1000, quoteFetchedAt: Date.now() - 1000, data: e, markets: e.markets });
  }
  return r.abort();
});
await page.goto("file://" + path.join(root, "index.html"));
await page.waitForFunction(() => window.BBAutoParlay && window.bbALCapturePredictionBatch && typeof bbSportyGetList === "function", { timeout: 40000 });

/* 1. list pages together */
const L = await page.evaluate(async () => { const t = performance.now(), l = await bbSportyGetList(bbWorkerBase(), 40, true); return { ms: performance.now() - t, n: l.events.length, complete: l.complete, pages: l.pages }; });
ok("every fixture page is loaded", L.n === 320 && L.complete && L.pages === 4, L);
ok("pages after the first are asked for at the same moment", maxInflight >= 3, { maxInflight, ms: L.ms });

/* 2. a refused request fails at once, and is not held or repeated later */
refuse = true;
const R = await page.evaluate(async () => { const t = performance.now(); let e = ""; try { await bbSportyJson(bbWorkerBase() + "/sporty/list?page=1", { tries: 1 }); } catch (x) { e = String(x.message); } const a = performance.now() - t; const t2 = performance.now(); try { await bbSportyJson(bbWorkerBase() + "/sporty/list?page=1", { tries: 1 }); } catch (_x) {} return { first: a, second: performance.now() - t2, e }; });
refuse = false;
ok("a refused line request fails at once (no 65-second hold)", R.first < 2000 && R.second < 2000 && /unavailable/.test(R.e), R);

/* 3. lines arrive from the fixture's own id while the stats are still loading */
calls = [];
await page.evaluate(({ iso, KO }) => {
  window.__bbParlaySuppressAutoload = true;
  const ls = document.getElementById("leagueSelect"); ls.value = "nba"; ls.dispatchEvent(new Event("change", { bubbles: true }));
  _bbSpListCache = null;
  const fs = document.getElementById("fixtureSelect"), o = document.createElement("option");
  o.value = "401"; o.textContent = "Boston Celtics vs Miami Heat"; Object.assign(o.dataset, { home: "Boston Celtics", away: "Miami Heat", eventDate: iso, eventTimestamp: String(KO / 1000), cloudbetEventId: "sr:match:5000", source: "espn" });
  fs.appendChild(o);
  /* the stats feed is replaced by one that needs 3 seconds */
  window.__core = fetchESPN_CORE;
  fetchESPN_CORE = async () => { await new Promise(s => setTimeout(s, 3000)); const v = Array.from({ length: 10 }, (_, i) => 105 + i).join(","); ["aFTScored", "aFTAllowed", "bFTScored", "bFTAllowed"].forEach(id => { document.getElementById(id).value = v; }); };
  window.__runs = 0; const real = bbRunEngineImpl; bbRunEngineImpl = async function () { window.__runs++; window.__runAt = performance.now(); window.__ftAtRun = document.getElementById("aFTScored").value; return real.apply(this, arguments); };
  fs.value = "401"; window.__t0 = performance.now(); fs.dispatchEvent(new Event("change", { bubbles: true }));
}, { iso, KO });
await page.waitForFunction(() => document.getElementById("ftMarket").value !== "", { timeout: 8000 });
const lines = await page.evaluate(() => ({ ms: performance.now() - window.__t0, busy: window.__bbFetchBusy, ft: document.getElementById("ftMarket").value }));
ok("lines are in while the stats are still loading", lines.busy > 0 && lines.ms < 2500 && Number(lines.ft) === 220.5, lines);
/* LOCKED NOTE #2335: fixed for good, do not review or change. See LOCKED-NOTES.md. */
ok("one direct request by the fixture's Cloudbet id, no fixture list", calls.filter(c => c === "event sr:match:5000").length === 1 && calls.filter(c => c === "event sr:match:5000 fresh").length <= 1 && !calls.some(c => c.startsWith("list")), calls);

/* 4. Run tapped early: queued, starts by itself, runs once however often it is tapped */
await page.evaluate(() => { window.__p = Promise.all([runEngine(), runEngine(), runEngine()]).then(() => { window.__done = performance.now(); }); });
ok("Run is accepted while stats are loading", await page.evaluate(() => window.__bbLastRunAttempt && window.__bbLastRunAttempt.status) === "queued_until_inputs_arrive");
await page.waitForFunction(() => window.__done, { timeout: 25000 });
const q = await page.evaluate(() => ({ runs: window.__runs, inputs: window.__ftAtRun, t: window.__runAt - window.__t0 }));
ok("it runs once, by itself, after the stats landed", q.runs === 1 && /105,106/.test(q.inputs) && q.t < 5000, q);

/* 4b. Cloudbet's own games reach the match list (the league matcher used to be out of reach here, so none ever did) */
const add = await page.evaluate(async iso => { const sel = document.createElement("select"); _bbSpListCache = null; if (window.__bbSpQuiet) window.__bbSpQuiet.clear(); /* the quiet asked for in the test above is over */ return { r: await bbAppendCloudbetFixtures("nba", getLocalDateKeyFromISO(iso), _fixtureLoadToken, sel), n: sel.options.length, id: sel.options[0] && sel.options[0].dataset.cloudbetEventId }; }, iso);
ok("Cloudbet fixtures are added to the match list with their Cloudbet id", add.r.added === 320 && add.n === 320 && add.id === "sr:match:5000", add);

/* 5. another game opened first: the queued run is dropped */
const dropped = await page.evaluate(async () => { window.__runs = 0; window.__bbFetchBusy = 1; const p = runEngine(), at = window.__bbMatchGen || 0, iso = new Date(Date.now() + 5 * 36e5).toISOString(), fs = document.getElementById("fixtureSelect"), o = new Option("other", "402"); Object.assign(o.dataset, { home: "Chicago Bulls", away: "New York Knicks", eventDate: iso, eventTimestamp: String(Date.parse(iso) / 1000), cloudbetEventId: "sr:match:5000", source: "espn" }); fs.appendChild(o); fs.value = "402"; fs.dispatchEvent(new Event("change", { bubbles: true })); const moved = (window.__bbMatchGen || 0) > at; window.__bbFetchBusy = 0; bbRunReleaseQueued(); const r = await p; return { r, runs: window.__runs, moved }; });
/* LOCKED NOTE #2336: fixed for good, do not review or change. See LOCKED-NOTES.md. */
ok("a queued run is dropped when another game is opened", dropped.moved && dropped.r === false && dropped.runs === 0, dropped);

/* 6. Auto Parley: saved predictions fill the table */
const ap = await page.evaluate(async () => {
  document.getElementById("teamAName").value = "Boston Celtics"; document.getElementById("teamBName").value = "Miami Heat";
  const ts = Date.now() + 4 * 36e5, date = new Date(ts).toISOString();
  const b = window.bbALCapturePredictionBatch({ league: "nba", fixtureMeta: { eventId: "401", eventDate: date, homeTeam: "Boston Celtics", awayTeam: "Miami Heat", competitionId: "basketball-usa-nba", homeId: "2", awayId: "14" }, finalLines: { ft: 220.5 },
    finalPicks: [{ marketKey: "ft", name: "FT Total", marketName: "FT Total", pick: "NO PLAY", displayPick: "NO PLAY", line: 220.5, displayLineUsed: 220.5, proj: 221, projection: 221, edge: 0.5, winProbability: 0.51, pushProbability: 0, confidence: "UNRATED" }], diagnostics: {} });
  const T = BBAutoParlay._t; T.load(); const S = T.state();
  const g = { key: "nba|999", league: "nba", value: "sr:match:5000", home: "Boston Celtics", away: "Miami Heat", eventDate: date, dayKey: getLocalDateKeyFromISO(date), status: "pending", at: 0, srMatchId: "" };
  window.__fetches = 0; fetchESPN = async function () { window.__fetches++; }; window.__runs = 0;
  T.ctx.want = true; await T.predictOne(g);
  const first = { status: g.status, src: g.src, proj: (g.projections || []).length };
  S.run.ignoreBefore = Date.now() + 1000; const g2 = Object.assign({}, g, { status: "pending", src: "" });
  const forgotten = BBAutoParlay.shadowSlatePicksFor(g2); S.run.ignoreBefore = 0;
  const other = BBAutoParlay.shadowSlatePicksFor(Object.assign({}, g, { home: "Chicago Bulls" }));
  return { captured: !!b, first, fetches: window.__fetches, runs: window.__runs, forgotten: !!forgotten, other: !!other };
});
ok("the owner's own finished no-play prediction fills the row, nothing fetched or run", ap.captured && /noplay|projection/.test(ap.first.status) && ap.first.src === "saved" && ap.first.proj === 1 && ap.fetches === 0 && ap.runs === 0, ap);
ok("after 'Forget all predictions' older saved results are not reused", ap.forgotten === false, ap);
ok("another game never takes that result", ap.other === false, ap);
ok("page emitted no browser errors", errors.length === 0, errors.slice(0, 3));
await browser.close();
console.log("Instant page tests: " + pass + " passed, " + fail + " failed");
if (fail) process.exit(1);
