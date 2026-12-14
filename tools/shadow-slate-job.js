#!/usr/bin/env node
/* BB-SHADOW-SLATE-V1 — 24/7 whole-slate shadow predictions (owner order 2026-12-14).

   Runs the real app (index.html) in headless Chromium as a SHADOW instance
   (index.html?bbShadowSlate=1). The instance predicts every upcoming game of every league
   with an automatic fixture provider, exactly as a user would (select match -> fetch stats
   and lines -> Run), and the learner captures each prediction marked shadowSlate:true and
   uploads it to R2 (learn-sync). Nothing reaches the user's tracker: the shadow guard at the
   top of index.html blocks every Worker write except the learner batch upload.

   Environment:
     BB_SHADOW_MAX        games per run (default 60)
     BB_SHADOW_HORIZON_H  predict games starting within this many hours (default 8)
     BB_SHADOW_LEAGUES    optional comma list of league keys
     BB_SHADOW_DRY        "1" = list due games only, predict nothing
     BB_SHADOW_TIMEOUT_MIN overall budget (default 50)
     BB_SHADOW_OUT        optional path for the run status JSON */
"use strict";
const fs = require("fs");
const path = require("path");
const http = require("http");

const ROOT = path.join(__dirname, "..");
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg", ".JPG": "image/jpeg", ".svg": "image/svg+xml", ".webmanifest": "application/manifest+json" };

function serve() {
  return new Promise(resolve => {
    const srv = http.createServer((req, res) => {
      let p = decodeURIComponent(String(req.url || "/").split("?")[0]);
      if (p === "/") p = "/index.html";
      const file = path.join(ROOT, path.normalize(p).replace(/^(\.\.[/\\])+/, ""));
      if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end("not found"); return; }
      res.writeHead(200, { "Content-Type": TYPES[path.extname(file)] || "application/octet-stream", "Cache-Control": "no-store" });
      fs.createReadStream(file).pipe(res);
    });
    srv.listen(0, "127.0.0.1", () => resolve(srv));
  });
}

async function main() {
  let chromium;
  try { ({ chromium } = require("playwright")); } catch (e) {
    console.log("Playwright is not installed; run `npm i --no-save playwright && npx playwright install --with-deps chromium` first.");
    return 1;
  }
  const max = Number(process.env.BB_SHADOW_MAX) || 60;
  const horizon = Number(process.env.BB_SHADOW_HORIZON_H) || 8;
  const budgetMs = (Number(process.env.BB_SHADOW_TIMEOUT_MIN) || 50) * 60000;
  const qs = new URLSearchParams({ bbShadowSlate: "1", max: String(max), horizonH: String(horizon) });
  if (process.env.BB_SHADOW_LEAGUES) qs.set("leagues", process.env.BB_SHADOW_LEAGUES);
  if (process.env.BB_SHADOW_DRY === "1") qs.set("dryRun", "1");
  if (process.env.BB_SHADOW_RECONSTRUCT === "1") qs.set("reconstruct", "1");
  /* the page stops starting new work 8 minutes before the job budget so it can upload */
  qs.set("budgetMin", String(Math.max(2, Math.round(budgetMs / 60000) - 8)));

  const srv = await serve();
  const port = srv.address().port;
  const browser = await chromium.launch(process.env.BB_CHROMIUM_PATH ? { executablePath: process.env.BB_CHROMIUM_PATH } : {});
  const ctx = await browser.newContext({ serviceWorkers: "block", viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  const pageErrors = [];
  page.on("pageerror", e => { if (pageErrors.length < 50) pageErrors.push(String(e && e.message || e).slice(0, 300)); });
  page.on("console", m => { const t = m.text(); if (/^\[shadow-slate\]/.test(t)) console.log(t); });
  const url = "http://127.0.0.1:" + port + "/index.html?" + qs.toString();
  console.log("Shadow slate: opening the app headless (" + qs.toString() + ")");
  await page.goto(url, { waitUntil: "load", timeout: 180000 });

  const t0 = Date.now();
  let status = null, lastPrint = 0;
  while (Date.now() - t0 < budgetMs) {
    await page.waitForTimeout(5000);
    status = await page.evaluate(() => window.__bbShadowSlateStatus || null).catch(() => null);
    if (status && Date.now() - lastPrint > 60000) {
      lastPrint = Date.now();
      console.log("progress: predicted " + status.predicted + ", captured " + status.captured + ", no stats " + status.noStats + ", errors " + status.errors.length);
    }
    if (status && status.done) break;
  }
  await browser.close();
  srv.close();

  if (!status) { console.log("Shadow slate: the app never reported a status (boot failure). Page errors: " + JSON.stringify(pageErrors.slice(0, 5))); return 1; }
  if (status.reconstruct) {
    const R = status.reconstruct;
    console.log("Last-10 reconstruction: legacy games " + R.legacyGames + " · already rebuilt " + R.alreadyDone + " · attempted this run " + R.attempted + " · rebuilt " + R.uploaded + " · stored in R2 " + (R.stored || 0));
    console.log("Refused (never uploaded, reason): " + JSON.stringify(R.refused));
    console.log("Strict overall window: current season full 10 " + (R.currentSeasonFull || 0) + " · current season incomplete (live would give NO PLAY) " + (R.currentSeasonIncomplete || 0) + " · exact competition " + (R.competitionStrict || 0) + " · competition by league only (no competition id) " + (R.competitionByLeagueOnly || 0));
    console.log("Venue windows (side each team played in the game, cut at the prediction): both full 10 " + (R.venueFull || 0) + " · partial " + (R.venuePartial || 0) + " · games using previous-season padding (#180 rule) " + (R.venueSeasonPadded || 0));
    console.log("Window completeness: full Last-10 (FT) " + (R.complete10 || 0) + " · partial (fewer games existed before the prediction) " + (R.partial || 0) + " · full 1H " + (R.complete10_h1 || 0) + " · full Q1 " + (R.complete10_q1 || 0) + " · full Q4 " + (R.complete10_q4 || 0));
  }
  const leagues = Object.keys(status.leagues || {});
  console.log("Leagues with a fixture provider: " + (status.leagueCount || "?") + " · scanned this run: " + leagues.length + (status.stoppedByTimeBudget ? " (time budget reached; " + (status.leaguesNotReached || 0) + " leagues left for the next run)" : ""));
  leagues.forEach(k => { const L = status.leagues[k]; if (L.inWindow || L.errors) console.log("  " + k + " [" + L.provider + "]: fixtures " + L.fixtures + ", due " + L.inWindow + ", captured " + L.captured + ", no stats " + L.noStats + ", errors " + L.errors); });
  console.log("Games predicted: " + status.predicted + " · captured for the learner: " + status.captured + " · already captured earlier: " + status.skippedAlreadyCaptured + " · no stats: " + status.noStats);
  console.log("Learner upload: " + JSON.stringify(status.vault));
  console.log("Writes blocked by the shadow guard (expected, protects the tracker): " + status.blockedWrites);
  (status.blockedSample || []).forEach(b => console.log("  blocked: " + b.method + " " + String(b.url).replace(/^https?:\/\/[^/]+/, "")));
  if (status.errors.length) console.log("Errors (" + status.errors.length + "): " + status.errors.slice(0, 15).join(" | "));
  if (pageErrors.length) console.log("Page errors (" + pageErrors.length + "): " + pageErrors.slice(0, 5).join(" | "));
  if (!status.done) console.log("Run budget reached before the slate finished; the next run continues (captured games are skipped).");
  if (process.env.BB_SHADOW_OUT) fs.writeFileSync(process.env.BB_SHADOW_OUT, JSON.stringify({ status, pageErrors }, null, 2));
  return 0;
}

if (require.main === module) {
  main().then(code => process.exit(code || 0)).catch(e => { console.error("Shadow slate failed: " + (e && e.stack || e)); process.exit(1); });
}
module.exports = { serve };
