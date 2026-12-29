import "./no-pin-open.mjs";
/* LOCKED NOTES of the second round: LOCKED #1490 (issue 787), LOCKED #1491 (issue 788), LOCKED #2331 (issue 774) */
/* Audit point 229: features that other tests only looked up by their words are really run here, on the real page and
   against the real server code with a storage in memory. Also: settling by hand, and a PIN asked for again. */
import { createRequire } from "module"; const require = createRequire(import.meta.url); const { chromium } = require("playwright");
import path from "path"; import { fileURLToPath } from "url";
import worker from "../new-worker.js";
const __dirname = path.dirname(fileURLToPath(import.meta.url));
let pass = 0, fail = 0; const ok = (name, c, extra) => { if (c) pass++; else { fail++; console.log("  FAIL " + name + (extra !== undefined ? " — " + JSON.stringify(extra) : "")); } };
const store = new Map(), version = new Map(), mark = (k) => (store.has(k) ? "e" + version.get(k) : null);
const obj = (k) => { const v = store.get(k); return { key: k, etag: mark(k), size: v.length, text: async () => v, json: async () => JSON.parse(v), cancel: async () => {} }; };
const env = { BRAIN_BUCKET: {
  get: async (k) => (store.has(k) ? obj(k) : null), head: async (k) => (store.has(k) ? obj(k) : null), delete: async (k) => { [].concat(k).forEach((x) => store.delete(x)); },
  put: async (k, v, o) => { const c = o && o.onlyIf || {}, now = mark(k); if ((c.etagMatches && c.etagMatches !== now) || (c.etagDoesNotMatch && now && (c.etagDoesNotMatch === "*" || c.etagDoesNotMatch === now))) return null; store.set(k, typeof v === "string" ? v : new TextDecoder().decode(v)); version.set(k, (version.get(k) || 0) + 1); return { etag: mark(k) }; },
  list: async (a) => ({ objects: [...store.keys()].filter((k) => k.startsWith(a.prefix || "")).sort().map(obj), truncated: false }) } };
{ const B = env.BRAIN_BUCKET, a = await B.put("t", "1"), b = await B.put("t", "2", { onlyIf: { etagMatches: a.etag } }), old = await B.put("t", "3", { onlyIf: { etagMatches: a.etag } }), there = await B.put("t", "4", { onlyIf: { etagDoesNotMatch: "*" } }); ok("the stand-in for the storage refuses only an old mark", b && b.etag !== a.etag && old === null && there === null && store.get("t") === "2"); store.clear(); version.clear(); }
let askPin = false, dropOneRead = 0; const asked = { chunks: [] };
const browser = await chromium.launch(); const page = await browser.newPage();
const errors = []; page.on("pageerror", (e) => errors.push(String(e)));
/* the page's own log: this test cuts the way to every other site and gives broken answers on purpose; those lines are named here, any other one fails the test */
const known = /Failed to load resource|net::ERR_|Failed to fetch|blocked by CORS|refused_for_now/; page.on("console", (m) => { if (m.type() === "error" && !known.test(m.text())) errors.push("log: " + m.text().slice(0, 200)); });
await page.addInitScript(() => { try { localStorage.setItem("BB_LOCK_TOKEN_V2", JSON.stringify({ token: "t".repeat(64), exp: Date.now() + 3600e3 })); } catch (_e) {} });
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*", "Access-Control-Allow-Methods": "*" };
await page.route("**/*", async (r) => {
  const q = r.request(), u = q.url();
  if (u.startsWith("file:")) return r.continue();
  if (q.method() === "OPTIONS") return r.fulfill({ status: 204, headers: cors });
  if (u.includes("/lock/v1/")) return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, configured: true, valid: true }) });
  if (u.includes("/chunks?ids=")) {
    const ids = new URL(u).searchParams.get("ids").split(","); asked.chunks.push(ids.length);
    const c = {}; ids.forEach((id) => { if (id !== "lost") c[id] = [{ id }]; });
    return r.fulfill({ status: 200, headers: cors, contentType: "application/json", body: JSON.stringify({ ok: true, chunks: c }) });
  }
  if (!u.includes("/hist-sync/v1/")) return r.abort();
  if (askPin) return r.fulfill({ status: 401, headers: cors, contentType: "application/json", body: JSON.stringify({ ok: false, error: "refused_for_now", locked: true }) });
  if (q.method() === "GET" && u.includes("/records/pick/") && dropOneRead-- > 0) return r.fulfill({ status: 200, headers: cors, contentType: "application/json", body: "{\"ok\":tr" });
  const h = await q.allHeaders(), res = await worker.fetch(new Request(u, { method: q.method(), headers: Object.fromEntries(Object.entries(h).filter(([k]) => !k.startsWith(":"))), body: q.method() === "POST" ? q.postDataBuffer() : undefined }), env, { waitUntil() {} });
  return r.fulfill({ status: res.status, headers: { ...cors, "content-type": "application/json" }, body: await res.text() });
});
await page.goto("file://" + path.join(__dirname, "..", "index.html"));
await page.waitForFunction(() => window.BBAutoParlay && window.bbALCapturePredictionBatch && typeof applyManualSettlementToTrackedPick === "function", null, { timeout: 60000 });
await page.waitForTimeout(1500);

/* 1. the archive: a pick is stored, read back, compared and only then taken from the queue */
await page.evaluate(async () => {
  AppState.tracker.state = AppState.tracker.state || {}; try { localStorage.setItem("BB_TRACKER_USER_KEY", "testuser-12345678"); } catch (_e) {}
  window.__mk = (n, x) => Object.assign({ signature: "sig-" + n, pickId: "sig-" + n, eventId: "70" + n, league: "nba", homeTeam: "Synth Home " + n, awayTeam: "Synth Away " + n, marketKey: "ft", marketName: "FT Total", side: "OVER", line: 160.5, lineAtPick: 160.5, pick: "OVER 160.5", predictionText: "OVER 160.5", resultStatus: "pending", eventDate: new Date(Date.now() - 3 * 36e5).toISOString(), createdAt: new Date(Date.now() - 5 * 36e5).toISOString(), snapshot: { v: 1 } }, x || {});
  window.__put = async (...p) => { await bbArchiveEnsureQueueReady(); const q = bbArchiveLoadQueue(); p.forEach((x) => bbArchiveQueueInsert(q, bbArchiveBuildPickRecord(x))); await bbArchiveSaveQueue(q); };
  window.__waiting = () => Object.keys(bbArchiveLoadQueue().records).filter((s) => /^sig-/.test(s));
});
const files = (part) => [...store.keys()].filter((k) => k.includes(part)).length;
/* LOCKED NOTE #230: fixed for good, do not review or change. See LOCKED-NOTES.md. */
const a1 = await page.evaluate(async () => { await __put(__mk(1), __mk(2)); const n = __waiting().length, r = await bbArchiveFlushSamples(); return { n, r, left: __waiting() }; });
ok("two picks are stored and checked", a1.n === 2 && a1.r.ok === true && a1.r.verified === 2 && a1.left.length === 0, a1);
ok("the storage holds both picks and their two index entries", files("/records/pick/") === 2 && files("/records-index/pick/") === 2, [...store.keys()]);
dropOneRead = 1;
const a2 = await page.evaluate(async () => { await __put(__mk(3)); const r = await bbArchiveFlushSamples(); return { r, left: __waiting() }; });
ok("a broken answer is read again", a2.r.ok === true && a2.left.length === 0, a2);
askPin = true;
const a3 = await page.evaluate(async () => { await __put(__mk(4)); const r = await bbArchiveFlushSamples(); return { r, left: __waiting() }; });
ok("a pick waits when the server wants the PIN first", a3.r.ok === false && a3.left.join() === "sig-4", a3);
askPin = false;
const a4 = await page.evaluate(async () => { const r = await bbArchiveFlushSamples(); return { r, left: __waiting() }; });
ok("and it is stored as soon as the server lets it in", a4.r.ok === true && a4.left.length === 0 && files("/records/pick/") === 4, a4);

/* 2. the tracker's parts */
const c = await page.evaluate(async () => {
  const ids = Array.from({ length: 40 }, (_, i) => "c" + i), man = (l) => ({ chunks: Object.fromEntries(l.map((x) => [x, { b: 60000 }])) });
  const got = await bbTk3FetchChunks(ids, man(ids)); let lost = "";
  try { await bbTk3FetchChunks(["c1", "lost"], man(["c1", "lost"])); } catch (e) { lost = String(e.message); }
  return { n: ids.filter((x) => got[x] && got[x][0].id === x).length, lost };
});
ok("all parts of the tracker arrive", c.n === 40 && asked.chunks.length > 1, { c, asked });
ok("a missing part refuses the whole download", /lost/.test(c.lost), c);

/* 3. the watchdog of a run (its 20 seconds are shortened for the test) */
const w = await page.evaluate(async () => {
  const real = window.setTimeout, go = async (feed) => {
    window.setTimeout = (f, ms, ...x) => real(f, ms === 20000 ? 250 : ms, ...x);
    const id = window.__bbRunSeq = (window.__bbRunSeq || 0) + 1; window.__engineRunInProgress = true; document.getElementById("runBtn").disabled = true;
    bbRunArmWatchdog(id, "Test stage");
    for (let i = 0; i < 5; i++) { await new Promise((r) => real(r, 100)); if (feed) bbRunArmWatchdog(id, "Test stage"); }
    const out = { running: window.__engineRunInProgress, off: document.getElementById("runBtn").disabled, text: document.getElementById("results").textContent };
    bbRunClearWatchdog(); window.__engineRunInProgress = false; document.getElementById("runBtn").disabled = false; window.setTimeout = real; return out;
  };
  const fed = await go(true), stuck = await go(false); return { fed, stuck };
});
ok("a run that makes progress is left alone", w.fed.running === true && w.fed.off === true, w.fed);
ok("a run without progress is ended, the button works again and the stage is named", w.stuck.running === false && w.stuck.off === false && /Test stage/.test(w.stuck.text), w.stuck);

/* 4. games only Cloudbet lists are added to the chosen league */
const f = await page.evaluate(async () => {
  const at = Date.now() + 3 * 36e5, key = getLocalDateKeyFromISO(new Date(at).toISOString()), real = window.bbSportyGetList;
  const ev = (n, h, a, tn, cat, x) => Object.assign({ eventId: "cb" + n, cloudbetEventId: "cb" + n, homeTeamName: h, awayTeamName: a, estimateStartTime: at, provider: "cloudbet", __tid: "", __tn: tn, __tcat: cat }, x || {});
  const list = { partial: true, failedPages: [3], events: [ev(1, "Real Madrid", "FC Barcelona", "Liga ACB", "Spain", { sbEventId: "sr:match:555" }), ev(2, "Baskonia", "Valencia", "Liga ACB", "Spain"), ev(3, "Synth One", "Synth Two", "Some Other Cup", "Nowhere"), ev(4, "Unicaja", "Joventut", "Liga ACB", "Spain", { estimateStartTime: Date.now() - 6e5 })] };
  bbSportyGetList = async () => list;
  const sel = document.createElement("select"); sel.innerHTML = "<option value=''>none</option>";
  const o = document.createElement("option"); o.value = "555"; Object.assign(o.dataset, { home: "Real Madrid", away: "Barcelona", eventDate: new Date(at).toISOString(), srMatchId: "sr:match:555", competitionId: "264" }); sel.appendChild(o);
  const r = await bbAppendCloudbetFixtures("acb", key, _fixtureLoadToken, sel), old = await bbAppendCloudbetFixtures("acb", key, _fixtureLoadToken - 1, sel);
  bbSportyGetList = real;
  return { r, old, opts: [...sel.options].slice(1).map((x) => ({ v: x.value, h: x.dataset.home, sporty: x.dataset.sbEventId || null, c: x.dataset.cloudbetEventId, comp: x.dataset.competitionId })) };
});
ok("the game both sides know gets Cloudbet's number, the new game is added once, others stay out", f.r.added === 1 && f.r.available === 2 && f.opts.length === 2 && f.opts.find((o) => o.v === "555").c === "cb1" && f.opts.find((o) => o.h === "Baskonia").comp === "264", f);
/* LOCKED NOTE #2331: fixed for good, do not review or change. See LOCKED-NOTES.md. */
ok("a partial list says so, and only a game with a number of SportyBet carries one", f.r.partial === true && f.opts.find((o) => o.v === "555").sporty === "sr:match:555" && !f.opts.find((o) => o.h === "Baskonia").sporty, f);
ok("the answer for a league that is no longer chosen adds nothing", f.old.added === 0, f.old);

/* 5. ready predictions fill the table without any request */
const s = await page.evaluate(async () => {
  const ts = Date.now() + 3 * 36e5, date = new Date(ts).toISOString(), AP = window.BBAutoParlay;
  const fm = { eventId: "sr:match:987654321", eventDate: date, homeTeam: "Synth Home", awayTeam: "Synth Away", competitionId: "132", homeId: "h1", awayId: "a1" };
  document.getElementById("teamAName").value = fm.homeTeam; document.getElementById("teamBName").value = fm.awayTeam;
  const b = window.bbALCapturePredictionBatch({ league: "nba", fixtureMeta: fm, finalLines: { ft: 160.5 }, finalPicks: [{ marketKey: "ft", name: "FT Total", marketName: "FT Total", pick: "OVER 160.5", displayPick: "OVER 160.5", line: 160.5, displayLineUsed: 160.5, proj: 175.5, projection: 175.5, edge: 15, winProbability: 0.7, pushProbability: 0, confidence: "A" }], diagnostics: {} });
  if (!b) return { why: "nothing captured" };
  b.shadowSlate = true; const g = { value: "987654321", league: "nba", home: "Synth Home", away: "Synth Away", eventDate: date, eventDateMs: ts, estimateStartTime: ts }, hit = AP.shadowSlatePicksFor(g);
  return { pick: hit && hit.picks[0] && hit.picks[0].pick };
});
ok("a ready prediction is used for its game", s.pick === "OVER 160.5", s);

/* settling by hand keeps the list of picks on the screen */
const m = await page.evaluate(async () => {
  AppState.tracker.state = Object.assign({ archivedPicks: [], lifetimeLedger: {}, deletedSignatures: {}, stats: {} }, AppState.tracker.state, { activePicks: [__mk(9)] });
  setTrackerModalView("picks"); renderTrackedPicks();
  let opened = 0; const real = window.renderConfigsPanel; window.renderConfigsPanel = function () { opened++; return real.apply(this, arguments); };
  const sig = AppState.tracker.state.activePicks[0].signature, done = await applyManualSettlementToTrackedPick(sig, "win", { actualScore: "90-80" });
  await new Promise((r) => setTimeout(r, 3500)); window.renderConfigsPanel = real;
  const p = document.getElementById("trackerAnalyticsPanel");
  return { opened, done, view: AppState.ui.modalView, shown: p.style.display !== "none" && !p.classList.contains("tracker-hidden"), html: p.innerHTML.length, res: AppState.tracker.state.activePicks[0].resultStatus };
});
ok("settling a pick by hand does not open the learner page", m.opened === 0 && m.done === true && m.res === "win" && m.view === "picks" && m.shown === false && m.html === 0, m);
ok("no errors on the page", errors.length === 0, errors.slice(0, 3));
await browser.close();
console.log("features really run: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
