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
     BB_SHADOW_HORIZON_H  predict games starting within this many hours (default 36)
     BB_SHADOW_LEAGUES    optional comma list of league keys
     BB_SHADOW_DRY        "1" = list due games only, predict nothing
     BB_SHADOW_TIMEOUT_MIN overall budget (default 50)
     BB_SHADOW_OUT        optional path for the run status JSON */
"use strict";
const fs = require("fs");
const path = require("path");
const http = require("http");

const ROOT = path.join(__dirname, "..");
const { workerLockToken } = require(path.join(__dirname, "worker-lock.js"));
function workerBaseUrl() {
  const m = fs.readFileSync(path.join(ROOT, "index.html"), "utf8").match(/var BB_WORKER_BASE_URL = "([^"]+)"/);
  return m ? m[1].replace(/\/+$/, "") : "";
}
/* BB-PIN-LOCK-V3: each headless page gets the job's PIN token before any app script runs */
let LOCK = null;
/* APP-SETTINGS-V1: the prediction mode the app saved on the Worker (normal / hard / strong); the slate predicts in it */
let SHADOW_MODE = "hard";
async function withLock(ctx) {
  if (LOCK) await ctx.addInitScript(t => { try { localStorage.setItem("BB_LOCK_TOKEN_V2", JSON.stringify(t)); } catch (_e) {} }, LOCK);
  await ctx.addInitScript(m => { try { localStorage.setItem("BB_STRONG_MODE_V1", m === "strong" ? "1" : "0"); localStorage.setItem("BB_DISABLE_STRICT_710_H2H_V1", m === "normal" ? "1" : "0"); } catch (_e) {} }, SHADOW_MODE);
}
async function loadShadowMode() {
  try {
    const r = await fetch(workerBaseUrl() + "/app-settings-v1", { headers: LOCK && LOCK.token ? { "X-Engine-Proxy-Token": LOCK.token } : {} });
    const j = await r.json().catch(() => null);
    if (j && j.ok && /^(normal|hard|strong)$/.test(String(j.mode))) SHADOW_MODE = String(j.mode);
    console.log("Prediction mode saved by the app: " + SHADOW_MODE + (j && j.ok ? "" : " (default; " + (j && j.error || "HTTP " + r.status) + ")"));
  } catch (e) { console.log("Prediction mode: default Hard (" + String(e && e.message || e) + ")"); }
}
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
  const max = Math.max(1, Math.min(200, Number(process.env.BB_SHADOW_MAX) || 200));
  const horizon = Number(process.env.BB_SHADOW_HORIZON_H) || 36;
  const budgetMs = (Number(process.env.BB_SHADOW_TIMEOUT_MIN) || 50) * 60000;
  const qs = new URLSearchParams({ bbShadowSlate: "1", max: String(max), horizonH: String(horizon) });
  if (process.env.BB_SHADOW_LEAGUES) qs.set("leagues", process.env.BB_SHADOW_LEAGUES);
  if (process.env.BB_SHADOW_DRY === "1") qs.set("dryRun", "1");
  if (process.env.BB_SHADOW_RECONSTRUCT === "1") qs.set("reconstruct", "1");

  /* BB-WORKER-BUDGET-V1: the Workers free plan allows 100,000 requests a day for the whole
     account, and the owner's live app needs most of them. Every request this run sends to the
     Worker is counted (by the browser, so nothing is missed) and the run stops at
     BB_WORKER_RUN_CAP (default 5000). */
  let runCap = Math.max(200, Number(process.env.BB_WORKER_RUN_CAP) || 5000);
  const wk = { sent: 0, byRoute: {} };
  function wkRoute(u) {
    const m = String(u || "").match(/^https?:\/\/[^\/]*\.workers\.dev(\/[^?#]*)?(\?[^#]*)?/i);
    if (!m) return null;
    const path = m[1] || "/", q = m[2] || "";
    if ((path === "/" || path === "/bb/c") && /[?&]url=/.test(q)) {
      let t = ""; try { t = decodeURIComponent((q.match(/[?&]url=([^&]*)/) || [])[1] || ""); } catch (_d) {}
      return (path === "/" ? "proxy " : "cache ") + ((t.match(/^https?:\/\/([^\/?#]+)/i) || [])[1] || "?");
    }
    return path.split("/").slice(0, 3).join("/") || "/";
  }
  if (process.env.BB_SHADOW_DRY !== "1" || process.env.BB_ENGINE_PIN) {
    LOCK = await workerLockToken(workerBaseUrl());
    await loadShadowMode();
  }
  /* BB-DAILY-BUDGET-V1: every background job shares one daily allowance kept by the Worker. A job only runs
     what is left of it today; when the allowance is used up (or cannot be read) it stops without an error. */
  const jobName = process.env.BB_SHADOW_RECONSTRUCT === "1" ? "rebuild" : "slate";
  const budgetFetch = async (method, body) => {
    const h = Object.assign({ Accept: "application/json" }, method === "POST" ? { "Content-Type": "application/json" } : {}, LOCK && LOCK.token ? { "X-Engine-Proxy-Token": LOCK.token } : {});
    const r = await fetch(workerBaseUrl() + "/budget/v1/automation", { method, headers: h, body: body ? JSON.stringify(body) : undefined });
    const j = await r.json().catch(() => null); if (!r.ok || !j || !j.ok) throw new Error("budget route HTTP " + r.status); return j;
  };
  /* BB-CF-GUARD-V2 (owner order 21 Dec 2026: background jobs may use the account up to 95,000 a day, leaving 5,000 for app use). The workflow
     reads the account's REAL count for today from Cloudflare's analytics and passes what is left below 95,000
     (BB_CF_LEFT). A page request can cost the account two requests (/bb/* goes on to the bb-engine worker), so a
     run gets at most half of it. Without that reading (no token, analytics down) the old blind allowance applies:
     40,000 counted requests a day for all background jobs together. */
  const BLIND_DAILY = 40000;
  const cfLeftRaw = String(process.env.BB_CF_LEFT || "").trim();
  const cfLeft = /^\d+$/.test(cfLeftRaw) ? Number(cfLeftRaw) : null;
  let budgetLeft = 0;
  try {
    const b = await budgetFetch("GET");
    if (cfLeft != null) {
      /* BB-CF-PACE-V1 (18 Dec 2026): spread what is left over the hours left in the UTC day (at most twice the even
         pace, never under 1,000 page requests while that much is left), so an early heavy hour cannot use the whole
         95,000 and stop the slate for the rest of the day. */
      const half = Math.floor(cfLeft / 2), hoursLeft = Math.max(1, 24 - new Date().getUTCHours());
      const paced = Math.min(half, Math.max(1000, Math.floor(2 * half / hoursLeft)));
      budgetLeft = Math.min(b.left, paced);
      console.log("Cloudflare (whole account, today): " + cfLeft + " requests left before 95,000; " + hoursLeft + " h left in the UTC day; this run's share: " + budgetLeft + " page requests.");
    } else {
      budgetLeft = Math.max(0, Math.min(b.left, BLIND_DAILY - (Number(b.used) || 0)));
      console.log("Cloudflare usage not read - blind allowance: " + budgetLeft + " of " + BLIND_DAILY + " left today.");
    }
  } catch (e) { console.log("Daily budget: could not be read (" + String(e && e.message || e).slice(0, 80) + ") - nothing is run, to stay under the limit."); }
  if (budgetLeft < 300) {
    console.log("Daily budget: " + budgetLeft + " Worker requests left for background jobs today - this run stops here (the budget resets at 00:00 UTC).");
    try { require("fs").writeFileSync(process.env.BB_SHADOW_OUT || "shadow-slate-status.json", JSON.stringify({ skipped: "daily budget used", left: budgetLeft })); } catch (_w) {}
    return;
  }
  runCap = Math.min(runCap, budgetLeft - 10);
  console.log("Daily budget: " + budgetLeft + " requests left for background jobs today; this run may use " + runCap + ".");
  const reportUsed = async () => { if (reportUsed.done) return; reportUsed.done = true; try { const j = await budgetFetch("POST", { add: wk.sent + 2, job: jobName }); console.log("Daily budget: this run used " + (wk.sent + 2) + "; " + j.left + " left today."); } catch (e) { console.log("Daily budget: could not report usage (" + String(e && e.message || e).slice(0, 80) + ")"); } };
  globalThis.__bbReportUsed = reportUsed;
  const srv = await serve();
  const port = srv.address().port;
  const pageErrors = [];
  /* BB-FAST-REPREDICT-V1: a slate run saves each game's inputs; before they are uploaded, a
     separate clean page (no fetched data, no uploads) rebuilds every prediction from its
     snapshot alone. Only identical results make a snapshot usable by the app. */
  const FAST = process.env.BB_SHADOW_RECONSTRUCT !== "1" && process.env.BB_FAST_VERIFY !== "0";
  const VERIFY_MS = 22 * 60000;
  async function verifySnapshots(browser, snaps, deadlineMs) {
    const verdicts = {};
    if (!snaps.length) return verdicts;
    const ctx = await browser.newContext({ serviceWorkers: "block", viewport: { width: 1280, height: 900 } });
    try {
      await withLock(ctx);
      await ctx.addInitScript(list => { window.__bbFastVerifyInput = list; }, snaps);
      const vp = await ctx.newPage();
      vp.on("request", r => { const rt = wkRoute(r.url()); if (rt && r.method() !== "OPTIONS") { wk.sent++; wk.byRoute[rt] = (wk.byRoute[rt] || 0) + 1; } });
      const q3 = new URLSearchParams({ bbShadowSlate: "1", verifyFast: "1", budgetMin: String(Math.max(2, Math.round((deadlineMs - Date.now()) / 60000))), workerCap: String(Math.max(50, runCap - wk.sent)) });
      await vp.goto("http://127.0.0.1:" + port + "/index.html?" + q3.toString(), { waitUntil: "load", timeout: 180000 });
      while (Date.now() < deadlineMs) {
        await vp.waitForTimeout(3000);
        const r = await vp.evaluate(() => window.__bbFastVerifyResult || null).catch(() => null);
        if (r && r.done) { Object.assign(verdicts, r.verdicts || {}); break; }
      }
      if (!Object.keys(verdicts).length) {
        const partial = await vp.evaluate(() => (window.__bbShadowSlateStatus && window.__bbShadowSlateStatus.fastPartial) || null).catch(() => null);
        if (partial) Object.assign(verdicts, partial);
      }
    } catch (e) {
      console.log("Snapshot check page ended early: " + String(e && e.message || e).slice(0, 160));
    } finally { await ctx.close().catch(() => {}); }
    return verdicts;
  }
  /* One page session. A crashed page (out of memory on long runs) returns its last status. */
  async function runOnce(params, sessionBudgetMs, skipKeys) {
    const browser = await chromium.launch(process.env.BB_CHROMIUM_PATH ? { executablePath: process.env.BB_CHROMIUM_PATH } : {});
    let st = null;
    try {
      /* BB-SHADOW-SLATE-V2: slate runs use Nigerian time (Africa/Lagos), so "today" and the
         end-of-day window match the owner's day, which starts at 12:00 AM WAT */
      const ctx = await browser.newContext(Object.assign({ serviceWorkers: "block", viewport: { width: 1280, height: 900 } }, params.reconstruct === "1" ? {} : { timezoneId: process.env.BB_SHADOW_TZ || "Africa/Lagos" }));
      await withLock(ctx);
      if (skipKeys && skipKeys.length) await ctx.addInitScript(list => { window.__bbReconSkip = list; }, skipKeys);
      const page = await ctx.newPage();
      page.on("request", r => { const rt = wkRoute(r.url()); if (rt && r.method() !== "OPTIONS") { wk.sent++; wk.byRoute[rt] = (wk.byRoute[rt] || 0) + 1; } });
      page.on("pageerror", e => { if (pageErrors.length < 50) pageErrors.push(String(e && e.message || e).slice(0, 300)); });
      page.on("console", m => { const t = m.text(); if (/^\[shadow-slate\]/.test(t)) console.log(t); });
      const q2 = new URLSearchParams(params);
      /* a slate run keeps time for the snapshot check and the upload after it */
      q2.set("budgetMin", String(Math.max(2, Math.round(sessionBudgetMs / 60000) - (FAST ? 30 : 6))));
      q2.set("workerCap", String(Math.max(50, runCap - wk.sent)));
      console.log("Shadow slate: opening the app headless (" + q2.toString() + ")");
      await page.goto("http://127.0.0.1:" + port + "/index.html?" + q2.toString(), { waitUntil: "load", timeout: 180000 });
      const t0 = Date.now();
      let lastPrint = 0, verifyStarted = false;
      /* after the snapshot check, the page still needs a few minutes to upload */
      while (Date.now() - t0 < sessionBudgetMs || (verifyStarted && st && !st.done && Date.now() - t0 < sessionBudgetMs + 6 * 60000)) {
        await page.waitForTimeout(5000);
        const cur = await page.evaluate(() => window.__bbShadowSlateStatus || null).catch(() => null);
        if (cur) st = cur;
        if (FAST && st && st.phase === "awaiting-verify" && !verifyStarted) {
          verifyStarted = true;
          const snaps = await page.evaluate(rid => (window.__bbALState && window.__bbALState.batches || []).filter(b => b && b.shadowSlate === true && String(b.shadowSlateRunId || "") === rid && b.fastInputs).map(b => ({ eventId: String(b.eventId || ""), snap: b.fastInputs })), st.runId).catch(() => []);
          console.log("Fast re-predict: checking " + snaps.length + " saved input snapshots on a clean page");
          const verdicts = await verifySnapshots(browser, snaps, Math.min(Date.now() + VERIFY_MS, t0 + sessionBudgetMs + 60000));
          const vals = Object.values(verdicts);
          console.log("Fast re-predict: identical " + vals.filter(v => v && v.ok).length + " · different or not checked " + (snaps.length - vals.filter(v => v && v.ok).length));
          const reasons = {};
          vals.forEach(v => { if (v && !v.ok) reasons[v.reason || "?"] = (reasons[v.reason || "?"] || 0) + 1; });
          if (Object.keys(reasons).length) console.log("  not usable, by reason: " + JSON.stringify(reasons));
          const diffs = vals.filter(v => v && v.diff).slice(0, 3);
          diffs.forEach(v => console.log("  first difference (market, pick, line, projection, edge, grade): expected " + JSON.stringify(v.diff.expected) + " got " + JSON.stringify(v.diff.got)));
          await page.evaluate(v => { window.__bbFastVerdicts = v; }, verdicts).catch(() => {});
        }
        if (st && Date.now() - lastPrint > 60000) {
          lastPrint = Date.now();
          console.log("progress: predicted " + st.predicted + ", captured " + st.captured + ", no stats " + st.noStats + ", errors " + st.errors.length + (st.reconstruct ? ", rebuilt " + st.reconstruct.uploaded + "/" + st.reconstruct.attempted : ""));
        }
        if (st && st.done) break;
      }
    } catch (e) {
      console.log("Page session ended early: " + String(e && e.message || e).slice(0, 160) + " (the next session continues; uploaded games are kept)");
      if (st) st.crashed = true;
    } finally {
      await browser.close().catch(() => {});
    }
    return st;
  }

  let status = null;
  if (process.env.BB_SHADOW_RECONSTRUCT === "1") {
    /* Rebuild in chunks, each in a fresh browser, so memory never accumulates across hundreds
       of games (a single page crashed on 2026-12-14). Every chunk restores the vault first, so
       games already rebuilt are skipped. */
    const chunk = Math.max(5, Number(process.env.BB_SHADOW_CHUNK) || 40);
    const tAll = Date.now();
    const sum = { legacyGames: 0, alreadyDone: 0, attempted: 0, uploaded: 0, stored: 0, refused: {} };
    /* unique games refused in this run: later chunks skip them (the next scheduled run retries) */
    const refusedKeys = {}, refusedDiag = {};
    const add = ["complete10", "partial", "complete10_h1", "complete10_q1", "complete10_q4", "venueFull", "venuePartial", "venueSeasonPadded", "competitionStrict", "competitionByLeagueOnly", "currentSeasonFull", "currentSeasonIncomplete", "actualsFilled", "actualsConflicts", "actualsUnsupported"];
    let chunks = 0, emptyChunks = 0;
    while (sum.attempted < max && Date.now() - tAll < budgetMs - 10 * 60000) {
      if (runCap - wk.sent < 300) { console.log("Worker request budget for this run used (" + wk.sent + " of " + runCap + "); stopping. The next run continues."); break; }
      const remaining = budgetMs - (Date.now() - tAll);
      const params = Object.fromEntries(qs.entries());
      params.max = String(Math.min(chunk, max - sum.attempted));
      const st = await runOnce(params, Math.min(remaining - 5 * 60000, 45 * 60000), Object.keys(refusedKeys));
      chunks++;
      if (!st || !st.reconstruct) { emptyChunks++; if (emptyChunks >= 2) break; continue; }
      status = st;
      const R = st.reconstruct;
      if (chunks === 1 || !sum.legacyGames) { sum.legacyGames = R.legacyGames; sum.alreadyDone = R.alreadyDone; }
      sum.attempted += R.attempted; sum.uploaded += R.uploaded; sum.stored += R.stored || 0;
      Object.keys(R.refused || {}).forEach(k => { sum.refused[k] = (sum.refused[k] || 0) + R.refused[k]; });
      Object.keys(R.refusedKeys || {}).forEach(k => { refusedKeys[k] = R.refusedKeys[k]; });
      Object.keys(R.refusedDiag || {}).forEach(k => { refusedDiag[k] = R.refusedDiag[k]; });
      add.forEach(k => { sum[k] = (sum[k] || 0) + (R[k] || 0); });
      console.log("chunk " + chunks + ": attempted " + R.attempted + ", rebuilt " + R.uploaded + ", stored " + (R.stored || 0) + (st.crashed ? " (page crashed; continuing)" : ""));
      if (R.attempted === 0 || st.stoppedByWorkerBudget) break;
    }
    /* refused by league (league name only; no pick details) */
    const byLeague = {};
    Object.keys(refusedKeys).forEach(k => {
      const lg = k.split("|")[0] || "?", why = refusedKeys[k];
      byLeague[lg] = byLeague[lg] || {}; byLeague[lg][why] = (byLeague[lg][why] || 0) + 1;
    });
    sum.refusedUniqueGames = Object.keys(refusedKeys).length;
    sum.refusedByLeague = byLeague;
    /* one diagnostic sample per league and reason (league tags and counts only) */
    const diagSample = {};
    Object.keys(refusedDiag).forEach(k => { const lg = k.split("|")[0] || "?", id = lg + " " + refusedKeys[k]; if (!diagSample[id]) diagSample[id] = refusedDiag[k]; });
    sum.refusedDiagSample = diagSample;
    if (status) status.reconstruct = sum;
  } else {
    status = await runOnce(Object.fromEntries(qs.entries()), budgetMs);
  }
  srv.close();
  console.log("Worker requests this run: " + wk.sent + " (cap " + runCap + ")" + (status && status.stoppedByWorkerBudget ? " · stopped by the cap" : ""));
  Object.keys(wk.byRoute).sort((a, b) => wk.byRoute[b] - wk.byRoute[a]).slice(0, 20).forEach(k => console.log("  " + k + ": " + wk.byRoute[k]));
  if (status && status.reconstruct && status.reconstruct.uploaded) console.log("Worker requests per rebuilt game (all requests / rebuilt): " + Math.round(wk.sent / status.reconstruct.uploaded));
  if (status && !status.reconstruct && status.predicted) console.log("Worker requests per predicted game (all requests / predicted): " + Math.round(wk.sent / status.predicted));

  if (!status) { console.log("Shadow slate: the app never reported a status (boot failure). Page errors: " + JSON.stringify(pageErrors.slice(0, 5))); return 1; }
  if (status.reconstruct) {
    const R = status.reconstruct;
    console.log("Last-10 reconstruction: legacy games " + R.legacyGames + " · already rebuilt (V4) before this run " + R.alreadyDone + " · attempted this run " + R.attempted + " · rebuilt " + R.uploaded + " · stored in R2 " + (R.stored || 0));
    console.log("Refused (never uploaded, reason): " + JSON.stringify(R.refused) + (R.refusedUniqueGames != null ? " · unique games " + R.refusedUniqueGames : ""));
    Object.keys(R.refusedByLeague || {}).sort().forEach(lg => console.log("  refused in " + lg + ": " + JSON.stringify(R.refusedByLeague[lg])));
    Object.keys(R.refusedDiagSample || {}).sort().forEach(id => console.log("  diagnostic " + id + ": " + JSON.stringify(R.refusedDiagSample[id])));
    console.log("Strict overall window: current season full 10 " + (R.currentSeasonFull || 0) + " · current season incomplete (live would give NO PLAY) " + (R.currentSeasonIncomplete || 0) + " · exact competition " + (R.competitionStrict || 0) + " · competition by league only (no competition id) " + (R.competitionByLeagueOnly || 0));
    console.log("Venue windows (side each team played in the game, cut at the prediction): both full 10 " + (R.venueFull || 0) + " · partial " + (R.venuePartial || 0) + " · games using previous-season padding (#180 rule) " + (R.venueSeasonPadded || 0));
    console.log("Final values filled from the stored final (only where the saved result agrees): " + (R.actualsFilled || 0) + " · disagreed (left unfilled, flagged) " + (R.actualsConflicts || 0) + " · not derivable (overtime full-time totals, missing periods) " + (R.actualsUnsupported || 0));
    console.log("Window completeness: full Last-10 (FT) " + (R.complete10 || 0) + " · partial (fewer games existed before the prediction) " + (R.partial || 0) + " · full 1H " + (R.complete10_h1 || 0) + " · full Q1 " + (R.complete10_q1 || 0) + " · full Q4 " + (R.complete10_q4 || 0));
  }
  const leagues = Object.keys(status.leagues || {});
  console.log("Leagues with a fixture provider: " + (status.leagueCount || "?") + " · scanned this run: " + leagues.length + (status.stoppedByTimeBudget || status.stoppedCollectingByTime || status.stoppedCollectingByWorkerShare ? " (" + (status.stoppedCollectingByWorkerShare ? "fixture share of the worker cap reached" : "time budget reached") + "; " + (status.leaguesNotReached || 0) + " leagues left for the next runs)" : ""));
  leagues.forEach(k => { const L = status.leagues[k]; if (L.inWindow || L.errors) console.log("  " + k + " [" + L.provider + "]: fixtures " + L.fixtures + ", due " + L.inWindow + ", captured " + L.captured + ", no stats " + L.noStats + ", errors " + L.errors); });
  if (status.settle && !status.reconstruct) {
    const S = status.settle, cu = S.catchUp || {};
    console.log("Settle pass (headless, before predicting): records settled or updated " + (S.changed || 0) + " · uploaded " + (S.upload ? S.upload.uploaded : 0) + " · finished-game records still open " + (S.waitingAfter == null ? "?" : S.waitingAfter) + (S.waitingWhy ? " (waiting for a result " + S.waitingWhy.awaitingResult + " · legacy imports with no kickoff time, cannot be matched " + S.waitingWhy.legacyNoKickoff + " · final found, market needs quarter data the feed lacks " + S.waitingWhy.needsPeriodData + ")" : "") + (cu.requests != null ? " · result lookups " + cu.requests + " (answered " + cu.responses + ")" : "") + (S.pullError ? " · pull error: " + S.pullError : "") + (S.catchUpError ? " · settle error: " + S.catchUpError : ""));
  }
  if (status.fast && !status.reconstruct) console.log("Fast re-predict snapshots: saved " + status.fast.captured + " · usable (identical on the clean page) " + status.fast.verified + " · removed " + status.fast.rejected + (status.fast.verifyTimedOut ? " (check timed out)" : "") + (status.fast.noSnapshot ? " · no snapshot " + status.fast.noSnapshot : ""));
  console.log("Games predicted: " + status.predicted + " · captured for the learner: " + status.captured + " · already captured earlier: " + status.skippedAlreadyCaptured + " · no stats: " + status.noStats);
  console.log("Learner upload: " + JSON.stringify(status.vault));
  console.log("Writes blocked by the shadow guard (expected, protects the tracker): " + status.blockedWrites);
  (status.blockedSample || []).forEach(b => console.log("  blocked: " + b.method + " " + String(b.url).replace(/^https?:\/\/[^/]+/, "").split("?")[0]));
  if (status.errors.length) console.log("Errors (" + status.errors.length + "): " + status.errors.slice(0, 15).join(" | "));
  if (pageErrors.length) console.log("Page errors (" + pageErrors.length + "): " + pageErrors.slice(0, 5).join(" | "));
  if (!status.done) console.log("Run budget reached before the slate finished; the next run continues (captured games are skipped).");
  if (process.env.BB_SHADOW_OUT) fs.writeFileSync(process.env.BB_SHADOW_OUT, JSON.stringify({ status, pageErrors }, null, 2));
  return 0;
}

if (require.main === module) {
  const usedReport = async () => { if (globalThis.__bbReportUsed) await globalThis.__bbReportUsed(); };
  main().then(async code => { await usedReport(); process.exit(code || 0); }).catch(async e => { console.error("Shadow slate failed: " + (e && e.stack || e)); await usedReport(); process.exit(1); });
}
module.exports = { serve };
