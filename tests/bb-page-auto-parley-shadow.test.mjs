/* LOCKED NOTES of the second round: LOCKED #1543 (issue 1063) */
/* Browser regression: fixed Today/Tomorrow menu and matching verified shadow prediction reuse. */
import { createRequire } from "module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
import path from "node:path";
import { fileURLToPath } from "node:url";
const __dirname = path.dirname(fileURLToPath(import.meta.url));
let pass = 0, fail = 0;
const ok = (name, c, extra) => { if (c) pass++; else { fail++; console.log("  FAIL " + name + (extra ? " — " + extra : "")); } };
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
const errors = [];
page.on("pageerror", e => errors.push(String(e)));
await page.addInitScript(() => { try { localStorage.setItem("BB_LOCK_TOKEN_V2", JSON.stringify({ token: "t".repeat(64), exp: Date.now() + 3600e3 })); } catch (_e) {} });
await page.route("**/*", async r => {
  const u = r.request().url();
  if (u.startsWith("file:")) return r.continue();
  if (u.includes("/lock/v1/")) return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, configured: true, valid: true }) });
  if (u.includes("/sporty/list")) return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, provider: "cloudbet", page: 1, pageSize: 100, totalNum: 0, eventCount: 0, hasMore: false, endOfData: true, partial: false, events: [], data: { tournaments: [] } }) });
  return r.abort();
});
await page.goto("file://" + path.join(__dirname, "..", "index.html"));
await page.waitForFunction(() => window.BBAutoParlay && window.bbALCapturePredictionBatch, { timeout: 60000 });
await page.evaluate(() => window.BBAutoParlay.open());
await page.evaluate(() => { const b = document.getElementById("apDayBtn"); b.style.setProperty("display", "inline-block", "important"); b.click(); }); /* the engine's own menu; the page shows Today and Tomorrow as two buttons */
const menu = await page.evaluate(() => {
  const m = document.getElementById("apDayMenu"), r = m.getBoundingClientRect(), b = document.getElementById("apDayBtn").getBoundingClientRect();
  return {
    parentIsBody: m.parentElement === document.body,
    position: getComputedStyle(m).position,
    z: Number(getComputedStyle(m).zIndex),
    visible: getComputedStyle(m).display !== "none" && r.width > 0 && r.height > 0,
    withinViewport: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight,
    belowOrAboveButton: r.top >= b.bottom - 2 || r.bottom <= b.top + 2,
    options: Array.from(m.querySelectorAll("button")).map(x => x.textContent.trim())
  };
});
ok("Today/Tomorrow menu escapes the toolbar and remains visible", menu.parentIsBody && menu.position === "fixed" && menu.z > 1000000 && menu.visible && menu.withinViewport && menu.belowOrAboveButton, JSON.stringify(menu));
ok("both day choices remain visible", menu.options.includes("Today") && menu.options.includes("Tomorrow"), JSON.stringify(menu));
await page.locator('#apDayMenu button[data-d="0"]').click();
const selectedDay = await page.locator("#apDayBtn").textContent();
ok("selecting Today closes the menu and changes the label", /Today/.test(selectedDay) && await page.locator("#apDayMenu").evaluate(e => !e.classList.contains("open")));
await page.evaluate(() => {
  const home = document.getElementById("teamAName"), away = document.getElementById("teamBName");
  if (home) home.value = "Shadow Home Test";
  if (away) away.value = "Shadow Away Test";
});
const cache = await page.evaluate(() => {
  const ts = Date.now() + 3 * 3600000, date = new Date(ts).toISOString();
  const batch = window.bbALCapturePredictionBatch({
    league: "nba",
    fixtureMeta: { eventId: "sr:match:987654321", eventDate: date, homeTeam: "Shadow Home Test", awayTeam: "Shadow Away Test", competitionId: "basketball-usa-nba", homeId: "h1", awayId: "a1" },
    finalLines: { ft: 160.5 },
    finalPicks: [{ marketKey: "ft", name: "FT Total", marketName: "FT Total", pick: "OVER 160.5", displayPick: "OVER 160.5", line: 160.5, displayLineUsed: 160.5, proj: 169.5, projection: 169.5, edge: 9, winProbability: 0.66, pushProbability: 0, confidence: "A", marketPrice: 1.9, effectiveThreshold: 5, modelVersion: "test-model" }],
    diagnostics: {}
  });
  if (!batch) return { created: false, why: "capture returned null" };
  batch.shadowSlate = true;
  batch.fastInputs = { verified: true, at: Date.now() };
  const g = { value: "987654321", league: "nba", home: "Shadow Home Test", away: "Shadow Away Test", eventDate: date, eventDateMs: ts, estimateStartTime: ts };
  const found = window.BBAutoParlay.shadowSlatePicksFor(g);
  const wrongTeam = window.BBAutoParlay.shadowSlatePicksFor(Object.assign({}, g, { home: "Different Home" }));
  const wrongLeague = window.BBAutoParlay.shadowSlatePicksFor(Object.assign({}, g, { league: "euroleague" }));
  const all = window.__bbALState.batches, at = all.indexOf(batch), AP = window.BBAutoParlay;
  const full = JSON.parse(JSON.stringify(batch)); delete full.fastInputs; full.fastInputsRejected = { at: Date.now(), reason: "RESULT_DIFFERS" };
  all[at] = full; const unverified = AP.shadowSlatePicksFor(g);
  const small = window.BBCompact.compact(full, null, Date.now()); window.__bbALBridge.sealCompact(small);
  all[at] = small; const fromSmall = AP.shadowSlatePicksFor(g);
  const bare = JSON.parse(JSON.stringify(full)); bare.markets.forEach((m) => { m.line = null; });
  all[at] = bare; const noLine = AP.shadowSlatePicksFor(g);
  all[at] = batch;
  const saved = { unverified: unverified && unverified.picks[0].pick, fromSmall: fromSmall && fromSmall.picks[0].pick, fromSmallLine: fromSmall && fromSmall.picks[0].line, noLine: !!noLine };
  return {
    saved, created: true, hash: batch.originalPredictionIntegrity, verified: batch.fastInputs.verified,
    found: !!found, pick: found && found.picks[0] && found.picks[0].pick, line: found && found.picks[0] && found.picks[0].line,
    wrongTeamRejected: !wrongTeam, wrongLeagueRejected: !wrongLeague,
    debug: {
      shadow: batch.shadowSlate, batchLeague: batch.league, targetLeague: g.league,
      batchLeagueNorm: typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(batch.league) : batch.league,
      targetLeagueNorm: typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(g.league) : g.league,
      roleA: batch.roleA, eventDateVerified: batch.eventDateVerified, eventIdentityVerified: batch.eventIdentityVerified,
      reversed: batch.homeAwayReversedWarning, eventId: batch.eventId, capturedAtMs: batch.capturedAtMs,
      eventDateMs: batch.eventDateMs, targetTime: ts, homeTeam: batch.homeTeam, awayTeam: batch.awayTeam,
      teamAName: batch.teamAName, teamBName: batch.teamBName,
      startMs: window.BBAutoParlay.shadowSlatePicksFor ? window.BBAutoParlay._t.dayKeyOf ? "available" : typeof batch.eventDateMs : "missing",
      snapshotValid: window.__bbALBridge && window.__bbALBridge.snapshotHashValid ? window.__bbALBridge.snapshotHashValid(batch.originalPredictionSnapshot) : "not exported"
    }
  };
});
ok("a matching verified shadow prediction is reused with its saved pick and line", cache.created && cache.hash === "VERIFIED" && cache.verified && cache.found && cache.pick === "OVER 160.5" && cache.line === 160.5, JSON.stringify(cache));
ok("a saved pick is reused even when a later recalculation differed", cache.saved && cache.saved.unverified === "OVER 160.5", JSON.stringify(cache.saved));
ok("the small downloaded copy gives the same pick and line", cache.saved && cache.saved.fromSmall === "OVER 160.5" && cache.saved.fromSmallLine === 160.5, JSON.stringify(cache.saved));
ok("a prediction made before any line existed is not reused", cache.saved && cache.saved.noLine === false);
ok("another team or league cannot consume that shadow prediction", cache.wrongTeamRejected && cache.wrongLeagueRejected, JSON.stringify(cache));
ok("unmapped-competition paragraph is absent", !await page.evaluate(() => [...document.querySelectorAll("p,div,span")].some(e => e.children.length === 0 && /Cloudbet competitions (are )?not mapped/.test(e.textContent))));
ok("page emitted no browser errors", errors.length === 0, errors.slice(0, 4).join(" | "));
await browser.close();
console.log("Auto Parley shadow-cache browser tests: " + pass + " passed, " + fail + " failed");
if (fail) process.exit(1);
