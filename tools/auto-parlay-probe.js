#!/usr/bin/env node
/* BB-AP-PROBE-V1: read-only check that the Auto Parlay collects every game of the chosen day.
   Opens the real app headless as a shadow page (no writes) on Lagos time, and prints:
   every league's fixtures, games kept, games dropped by the board filter, and Cloudbet board
   games of that day that no league collected (women's leagues other than WNBA / NCAA women
   are expected to be absent). Env: BB_AP_DAY (0 today, 1 tomorrow; default 1). */
"use strict";
const { serve } = require("./shadow-slate-job.js");
(async () => {
  const { chromium } = require("playwright");
  const day = Number(process.env.BB_AP_DAY || 1);
  const srv = await serve();
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ serviceWorkers: "block", timezoneId: "Africa/Lagos" });
  let workerReq = 0;
  const page = await ctx.newPage();
  page.on("request", r => { if (/workers\.dev/.test(r.url())) workerReq++; });
  await page.goto("http://127.0.0.1:" + srv.address().port + "/index.html?bbShadowSlate=1&dryRun=1&leagues=__none__&settle=0&workerCap=1500", { waitUntil: "load", timeout: 180000 });
  await page.waitForFunction(() => typeof window.__bbApProbe === "function" && document.getElementById("leagueSelect") && document.getElementById("leagueSelect").options.length > 1, null, { timeout: 120000 });
  await page.waitForTimeout(5000);
  const only = String(process.env.BB_AP_ONLY || "").split(",").map(x => x.trim()).filter(Boolean);
  const r = await page.evaluate(a => window.__bbApProbe(a[0], a[1]), [day, only]);
  await browser.close(); srv.close();
  console.log("Day " + r.day + " · Cloudbet board " + r.board.count + " games (complete " + r.board.complete + ") · games on the board that day, not started: " + r.boardDay.length + " · Worker requests " + workerReq);
  let fx = 0, kept = 0;
  console.log("\nLeague | fixtures | kept | dropped by the board filter | error");
  r.leagues.forEach(L => { fx += L.fixtures; kept += L.kept; if (L.fixtures || L.error || only.length) console.log("  " + L.label + " | " + L.fixtures + " | " + L.kept + " | " + (L.dropped.length ? L.dropped.join("; ") : "-") + " | " + (L.error || "") + (only.length ? " | list: " + L.listText + " | status: " + L.status : "")); });
  console.log("\nLeagues scanned " + r.leagues.length + " · fixtures " + fx + " · collected by the Auto Parlay " + kept);
  const women = r.uncollected.filter(g => g.women), other = r.uncollected.filter(g => !g.women);
  console.log("\nBoard games of that day the Auto Parlay did NOT collect: " + r.uncollected.length + " (women's leagues excluded on purpose: " + women.length + ")");
  const byComp = {};
  other.forEach(g => { (byComp[g.comp] = byComp[g.comp] || []).push(g.home + " v " + g.away); });
  Object.keys(byComp).sort().forEach(c => console.log("  " + c + " (" + byComp[c].length + "): " + byComp[c].join("; ")));
})().catch(e => { console.log("probe failed: " + (e && e.stack || e)); process.exit(1); });
