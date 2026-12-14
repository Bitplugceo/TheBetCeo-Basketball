/* BB-FAST-REPREDICT-V1 [AUDIT-LOCKED #207]: a snapshot saved by the shadow page, applied on a
   fresh page (the owner's device) through the normal fixture tap, must skip the stats fetch and
   give identical picks; stale, unchecked or started-game snapshots are never used.
   Needs Playwright + Chromium (skips with a note when absent). */
let chromium;
try { ({ chromium } = require("playwright")); } catch (_e) { console.log("fast re-predict tests: Playwright not installed, skipped"); process.exit(0); }
const http = require("http"), fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..");
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split("?")[0])); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { "Content-Type": f.endsWith(".html") ? "text/html" : "application/javascript" }); r.end(d); } }); }).listen(0);
const vals = { aFTScored: "112,108,115,101,119,110,104,117,109,113", aFTAllowed: "105,110,99,108,112,103,107,101,111,104", bFTScored: "101,99,108,97,104,110,95,103,100,106", bFTAllowed: "110,113,104,117,109,112,108,115,111,107" };
async function boot(b, port) {
  const ctx = await b.newContext({ serviceWorkers: "block" });
  await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
  const p = await ctx.newPage();
  await p.goto("http://127.0.0.1:" + port + "/index.html", { waitUntil: "load" });
  await p.waitForFunction(() => typeof runEngine === "function" && window.bbFastRepredict && window.__bbALState && document.getElementById("leagueSelect").options.length > 1, null, { timeout: 60000 });
  await p.waitForTimeout(3000);
  return p;
}
(async () => {
  const port = srv.address().port, b = await chromium.launch();
  const startMs = Date.now() + 5 * 3600e3;
  /* page 1 = the shadow run's page: inputs, engine, snapshot */
  const p1 = await boot(b, port);
  const snap = await p1.evaluate(async ({ vals, startMs }) => {
    const F = window.bbFastRepredict, ls = document.getElementById("leagueSelect"), sel = document.getElementById("fixtureSelect");
    ls.value = Array.from(ls.options).map(o => o.value).find(v => /nba/i.test(v));
    const o = document.createElement("option"); o.value = "EV-77"; o.textContent = "Alpha vs Beta"; o.dataset.home = "Alpha"; o.dataset.away = "Beta"; o.dataset.eventTimestamp = String(Math.floor(startMs / 1000)); sel.appendChild(o); sel.value = "EV-77";
    const base = F.baseline();
    document.getElementById("teamAName").value = "Alpha"; document.getElementById("teamBName").value = "Beta";
    Object.keys(vals).forEach(id => { document.getElementById(id).value = vals[id]; });
    document.getElementById("ftMarket").value = "221.5";
    await runEngine(); await new Promise(r => setTimeout(r, 1500));
    const s = F.capture(base, {}); s.expect = F.signature(window.__lastRunFinalPicks); s.verified = true;
    return s;
  }, { vals, startMs });
  /* page 2 = the owner's device: a fresh page that only has the learner record */
  const p2 = await boot(b, port);
  const r = await p2.evaluate(async ({ snap, startMs }) => {
    const F = window.bbFastRepredict, ls = document.getElementById("leagueSelect"), sel = document.getElementById("fixtureSelect");
    window.__bbALState.batches.push({ id: "T1", eventId: "EV-77", shadowSlate: true, fastInputs: snap, markets: [] });
    let fetchCalled = false; const realFetch = window.fetchESPN; window.fetchESPN = function () { fetchCalled = true; return realFetch.apply(this, arguments); };
    ls.value = snap.league;
    const o = document.createElement("option"); o.value = "EV-77"; o.textContent = "Alpha vs Beta"; o.dataset.home = "Alpha"; o.dataset.away = "Beta"; o.dataset.eventTimestamp = String(Math.floor(startMs / 1000)); sel.appendChild(o); sel.value = "EV-77";
    onFixtureSelect();
    await new Promise(r => setTimeout(r, 2500));
    try { await window.__bbFixtureFetchP; } catch (_e) {}
    const statusText = (document.getElementById("status") || document.querySelector(".status") || {}).textContent || document.body.innerText.match(/Using the stats saved[^\n]*/)?.[0] || "";
    const applied = !!window.__bbFastApplied;
    document.getElementById("ftMarket").value = "221.5";
    window.__lastRunFinalPicks = null;
    await runEngine(); await new Promise(r => setTimeout(r, 1500));
    const same = JSON.stringify(F.signature(window.__lastRunFinalPicks)) === JSON.stringify(snap.expect);
    /* an old snapshot or a started game is never used */
    const stale = Object.assign({}, snap, { at: Date.now() - 19 * 3600e3 });
    const unverified = Object.assign({}, snap, { verified: false });
    return { fetchCalled, applied, statusShown: /Using the stats saved/.test(document.body.innerHTML), same, staleUsable: F.usable(stale), startedUsable: F.usable(snap, Date.now(), Date.now() - 1000), unverifiedUsable: F.usable(unverified), freshUsable: F.usable(snap, Date.now(), startMs), refreshBtn: !!document.getElementById("bbFastRefreshBtn") };
  }, { snap, startMs });
  await b.close(); srv.close();
  const checks = [
    ["opening the game does not fetch stats", r.fetchCalled === false && r.applied === true],
    ["the app says it used the saved stats and offers Refresh stats", r.statusShown && r.refreshBtn],
    ["picks, lines, projections and edges are identical to the full run", r.same === true],
    ["a snapshot older than 18 h is not used", r.staleUsable === false],
    ["a snapshot is not used once the game has started", r.startedUsable === false],
    ["an unchecked snapshot is not used", r.unverifiedUsable === false],
    ["a checked, fresh snapshot for a future game is used", r.freshUsable === true]
  ];
  let failed = 0;
  checks.forEach(c => { console.log((c[1] ? "  ok  " : "  FAIL ") + c[0]); if (!c[1]) failed++; });
  console.log("fast re-predict tests: " + (checks.length - failed) + " passed, " + failed + " failed");
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
