/* BB-AUTO-PICKS-V1 [AUDIT-LOCKED #208]: Auto picks from the whole-slate job are imported into
   Tracked Picks on the owner's device (real picks only, never NO PLAY, never replacing the
   owner's own pick for the same game and market, never twice), with an AUTO badge and an
   All / My picks / Auto filter. Needs Playwright + Chromium (skips with a note when absent). */
let chromium;
try { ({ chromium } = require("playwright")); } catch (_e) { console.log("auto picks tests: Playwright not installed, skipped"); process.exit(0); }
const http = require("http"), fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..");
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split("?")[0])); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { "Content-Type": f.endsWith(".html") ? "text/html" : "application/javascript" }); r.end(d); } }); }).listen(0);
(async () => {
  const port = srv.address().port, b = await chromium.launch();
  const ctx = await b.newContext({ serviceWorkers: "block" }); await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
  const p = await ctx.newPage(); const errs = []; p.on("pageerror", e => errs.push(e.message));
  await p.goto("http://127.0.0.1:" + port + "/index.html", { waitUntil: "load" });
  await p.waitForFunction(() => window.bbAutoPicks && window.__bbALState && typeof addTrackedPicks === "function", null, { timeout: 60000 });
  await p.waitForTimeout(4000);
  const r = await p.evaluate(async () => {
    const start = new Date(Date.now() + 4 * 3600e3).toISOString();
    const base = { league: "NBA", homeTeam: "Alpha Hawks", awayTeam: "Beta Bulls", eventDate: start, marketName: "FT Total", confidenceGrade: "A", edgePct: 4.2 };
    const mine = Object.assign({}, base, { eventId: "E2", marketKey: "ft", pick: "UNDER", line: 219.5, lineAtPick: 219.5, projection: 214 });
    await addTrackedPicks([mine]);
    const before = AppState.tracker.state.activePicks.length;
    window.__bbALState.batches.push({ id: "S1", shadowSlate: true, eventId: "E1", capturedAtMs: Date.now(), autoTrackedPicks: [
      Object.assign({}, base, { eventId: "E1", marketKey: "ft", pick: "OVER", line: 221.5, lineAtPick: 221.5, projection: 228 }),
      Object.assign({}, base, { eventId: "E1", marketKey: "h1", marketName: "1H Total", pick: "NO PLAY", line: 110.5 }) ] });
    window.__bbALState.batches.push({ id: "S2", shadowSlate: true, eventId: "E2", capturedAtMs: Date.now(), autoTrackedPicks: [
      Object.assign({}, base, { eventId: "E2", marketKey: "ft", pick: "OVER", line: 221.5, lineAtPick: 221.5, projection: 226 }) ] });
    const n1 = await window.bbAutoPicks.importAuto();
    const n2 = await window.bbAutoPicks.importAuto();
    const act = AppState.tracker.state.activePicks;
    const auto = act.filter(x => x.autoPick === true);
    const e2 = act.filter(x => String(x.eventId) === "E2");
    renderTrackedPicks();
    await new Promise(r => setTimeout(r, 800));
    const html = document.getElementById("trackedPicksBody").innerHTML;
    window.__bbAutoFilter = "mine"; renderTrackedPicks(); await new Promise(r => setTimeout(r, 800));
    const mineHtml = document.getElementById("trackedPicksBody").innerHTML;
    window.__bbAutoFilter = "auto"; renderTrackedPicks(); await new Promise(r => setTimeout(r, 800));
    const autoHtml = document.getElementById("trackedPicksBody").innerHTML;
    window.__bbAutoFilter = "all";
    const rows = h => (h.match(/<tr>/g) || []).length; return { rowsAll: rows(html), rowsMine: rows(mineHtml), rowsAuto: rows(autoHtml), underWhere: (autoHtml.match(/.{60}UNDER.{20}/i) || [""])[0], before, n1, n2, autoCount: auto.length, autoPick: auto[0] && auto[0].pick, noPlayImported: act.some(x => x.pick === "NO PLAY"), e2Count: e2.length, e2Pick: e2[0] && e2[0].pick, e2Auto: !!(e2[0] && e2[0].autoPick), badge: /AUTO<\/span>/.test(html), filterBar: !!document.getElementById("bbAutoFilterBar"), mineHasAuto: /AUTO<\/span>/.test(mineHtml), mineHasMine: /UNDER/i.test(mineHtml), autoHasMine: /UNDER/i.test(autoHtml), autoHasAuto: /AUTO<\/span>/.test(autoHtml), last: window.__bbAutoImportLast };
  });
  await b.close(); srv.close();
  const checks = [
    ["an Auto real pick is imported into Tracked Picks", r.n1 === 1 && r.autoCount === 1 && r.autoPick === "OVER"],
    ["NO PLAY is never imported (learner only)", r.noPlayImported === false],
    ["the owner's own pick for the same game and market is kept, not replaced", r.e2Count === 1 && r.e2Pick === "UNDER" && r.e2Auto === false],
    ["a second import adds nothing (no duplicates)", r.n2 === 0],
    ["Auto picks carry the AUTO badge", r.badge === true],
    ["the All / My picks / Auto filter shows the right rows", r.filterBar && r.rowsAll === 2 && r.rowsMine === 1 && r.rowsAuto === 1 && r.mineHasAuto === false && r.autoHasAuto === true],
    ["no page errors", errs.length === 0]
  ];
  let failed = 0;
  checks.forEach(c => { console.log((c[1] ? "  ok  " : "  FAIL ") + c[0]); if (!c[1]) failed++; });
  console.log("auto picks tests: " + (checks.length - failed) + " passed, " + failed + " failed");
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
