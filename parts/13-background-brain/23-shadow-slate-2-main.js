/* PART of index.html. Inside bbShadowSlateInstall, piece 2 of 2. */
async function main() {
  log("starting " + runId + " " + JSON.stringify(OPT));
  var ready = await waitFor(function () {
    var ls = document.getElementById("leagueSelect");
    return ls && ls.options.length > 1 && typeof runEngine === "function" && typeof loadFixtures === "function" && typeof onFixtureSelect === "function" && !!window.__bbALState;
  }, 120000, 500);
  if (!ready) { status.errors.push("app did not finish booting"); return; }
  status.vaultRestored = await waitFor(function () { var v = window.__bbALState && window.__bbALState.vault; return !!(v && (v.lastRestoreAt || v.lastTryAt)); }, 240000, 1000);
  status.knownBatchesAtStart = batchCount();
  log("learner vault restored: " + status.vaultRestored + " (" + status.knownBatchesAtStart + " batches known)");
  await learnedSettings();
  await sleep(2000);
  var ls = document.getElementById("leagueSelect");
  var leagues = Array.prototype.map.call(ls.options, function (o) { return String(o.value || ""); }).filter(Boolean);
  var seen = {};
  leagues = leagues.filter(function (v) { var k = lk(v); if (seen[k]) return false; seen[k] = 1; return !OPT.leagues || OPT.leagues.indexOf(k) >= 0 || OPT.leagues.indexOf(v.toLowerCase()) >= 0; });
  leagues = leagues.filter(function (v) { return !!providerFor(v); });
  var SLATE_STRIDE = 41;
  var rot = leagues.length ? (Math.floor(Date.now() / 3600000) * SLATE_STRIDE) % leagues.length : 0;
  leagues = leagues.slice(rot).concat(leagues.slice(0, rot));
  status.leagueCount = leagues.length;
  var now = Date.now(), budget = OPT.max, deadline = status.startedAtMs + OPT.budgetMs;
  if (q.settle !== "0") { status.settle = await settleHeadless(); save(); log("settle pass: " + JSON.stringify({ changed: status.settle.changed, waitingAfter: status.settle.waitingAfter, uploaded: status.settle.upload && status.settle.upload.uploaded })); }
  try { if (FAST) fastBase = cleanBase = window.bbFastRepredict.baseline(); } catch (_fb) { fastBase = cleanBase = null; }
  function nearWorkerCap() { var WB = window.__bbWorkerBudget; return !!(WB && (WB.refusedOverCap > 0 || WB.sent >= WB.cap * 0.85)); }
  function collectCapHit() { var WB = window.__bbWorkerBudget; return !!(WB && (WB.refusedOverCap > 0 || WB.sent >= WB.cap * 0.4)); }
  now = Date.now();
    /* Design: The whole-slate run collects every league's games first, then predicts them in start order. */
  /* Design: Today's and tomorrow's games are predicted as soon as they are listed. */
  /* the owner's order: today and tomorrow, not the day after. The end is midnight in Lagos (one hour ahead of UTC, all year); lines of later games would only grow old */
  var horizonEnd = (Math.floor((now + 36e5) / 864e5) + 2) * 864e5 - 36e5;
  status.windowEndMs = horizonEnd;
  var plan = await bookPlan(leagues, now, horizonEnd);
  if (plan) return await predictPlan(plan, deadline, budget, nearWorkerCap);
  var lastDay = 0;
  for (var dOff = 1; dOff <= 2; dOff++) { var dd = new Date(now); dd.setDate(dd.getDate() + dOff); dd.setHours(0, 0, 0, 0); if (dd.getTime() < horizonEnd) lastDay = dOff; }
  var collectDeadline = status.startedAtMs + Math.round(OPT.budgetMs * 0.4);
  var all = [];
  for (var li = 0; li < leagues.length; li++) {
    if (Date.now() > collectDeadline || Date.now() > deadline) { status.stoppedCollectingByTime = true; status.leaguesNotReached = leagues.length - li; break; }
    if (collectCapHit()) { status.stoppedCollectingByWorkerShare = true; status.leaguesNotReached = leagues.length - li; break; }
    var league0 = leagues[li], prov0 = providerFor(league0);
    if (!prov0) continue;
    var L0 = status.leagues[league0] = { provider: prov0, fixtures: 0, inWindow: 0, captured: 0, noStats: 0, errors: 0, ms: 0 };
    var lt0 = Date.now();
    try {
      ls.value = league0;
      ls.dispatchEvent(new Event("change", { bubbles: true }));
      await sleep(800);
      var fx = [];
      for (var off = 0; off <= lastDay; off++) {
        try { fx = fx.concat((await loadDay(league0, off)).map(function (x) { x.fromDay = off; return x; })); } catch (e) { L0.errors++; status.errors.push(league0 + " fixtures +" + off + ": " + e.message); }
      }
      var byId = {};
      fx = fx.filter(function (f) { if (byId[f.id]) return false; byId[f.id] = 1; return true; });
      L0.fixtures = fx.length;
      fx.forEach(function (f) {
        if (!(isFinite(f.startMs) && f.startMs - now >= OPT.minLeadMs && f.startMs <= horizonEnd)) return;
        L0.inWindow++;
        all.push({ league: league0, f: f });
      });
    } catch (e) { L0.errors++; status.errors.push(league0 + ": " + e.message); }
    L0.ms = Date.now() - lt0;
  }
  all.sort(function (x, y) { return x.f.startMs - y.f.startMs || String(x.league).localeCompare(String(y.league)); });
  status.gamesInWindow = all.length;
  log("collected " + all.length + " games from " + Object.keys(status.leagues).length + " leagues (window to " + new Date(horizonEnd).toISOString() + ")");
  save();
  var curLeague = null, curDay = null;
  for (var gi = 0; gi < all.length && budget > 0; gi++) {
    if (Date.now() > deadline) { status.stoppedByTimeBudget = true; status.gamesNotReached = all.length - gi; break; }
    if (nearWorkerCap()) { status.stoppedByWorkerBudget = true; status.gamesNotReached = all.length - gi; break; }
    var league = all[gi].league, f = all[gi].f, L = status.leagues[league];
    if (f.startMs - Date.now() < OPT.minLeadMs) { status.skippedStarted = (status.skippedStarted || 0) + 1; continue; }
        if (alreadyCaptured(f.id)) { status.skippedAlreadyCaptured++; continue; }
    if (OPT.dryRun) { status.games.push({ league: league, id: f.id, home: f.home, away: f.away, startMs: f.startMs, outcome: "DRY_RUN" }); continue; }
    try {
      if (league !== curLeague) {
        ls.value = league;
        ls.dispatchEvent(new Event("change", { bubbles: true }));
        await sleep(800);
        curLeague = league; curDay = null;
      }
      if (f.fromDay !== curDay) { await loadDay(league, f.fromDay); curDay = f.fromDay; }
    } catch (e) { L.errors++; status.errors.push(league + " fixtures: " + e.message); curDay = null; continue; }
    budget--;
    await predictAndUpload(league, f, L);
  }
  await finishSlate();
}
async function finishSlate() {
  log("asked directly, without the server: " + JSON.stringify((window.__bbWorkerBudget || {}).direct || {}));
  var ends = {};
  status.games.forEach(function (x) { var k = x.outcome + (x.why && x.why !== "new" ? " (again: " + x.why + ")" : ""); (ends[k] = ends[k] || []).push(x.league); });
  Object.keys(ends).forEach(function (k) { var by = {}; ends[k].forEach(function (l) { by[l] = (by[l] || 0) + 1; }); log(k + ": " + ends[k].length + " games " + JSON.stringify(by)); });
  if (!OPT.dryRun && FAST) await awaitFastVerdicts();
  if (!OPT.dryRun) status.vault = await uploadShadowBatches();
}
