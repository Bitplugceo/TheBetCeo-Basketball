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
  var plan = await cloudbetPlan(leagues, now, horizonEnd);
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
async function predictAndUpload(league, f, L) {
    var outcome, capCut0 = window.__bbWorkerBudget ? window.__bbWorkerBudget.refusedOverCap : 0;
    try { outcome = await predictOne(league, f); } catch (e) { outcome = "ERROR"; L.errors++; status.errors.push(league + " " + f.id + ": " + e.message); }
    if (window.__bbWorkerBudget && window.__bbWorkerBudget.refusedOverCap > capCut0) {
      (window.__bbALState && window.__bbALState.batches || []).forEach(function (b) { if (b && b.shadowSlate === true && String(b.shadowSlateRunId || "") === runId && String(b.eventId || "") === String(f.id)) b.shadowSlateRunId = runId + ":cut-by-worker-budget"; });
      outcome = "WORKER_BUDGET_REACHED";
      status.stoppedByWorkerBudget = true;
    }
    status.predicted++;
    if (outcome === "CAPTURED") { status.captured++; L.captured++; }
    if (outcome === "NO_STATS") { status.noStats++; L.noStats++; }
    status.games.push({ league: league, id: f.id, cloudId: f.cloudId || "", home: f.home, away: f.away, startMs: f.startMs, why: f.why || "", outcome: outcome });
    if (outcome === "CAPTURED") {
      var gameBatches = mine(f.id);
      var up = await uploadRecords(gameBatches, "records of " + f.home + " v " + f.away);
      if (up.uploaded) gameBatches.forEach(function (b) { b.__ssUploadedSig = ssUploadSig(b); });
      status.uploadedImmediately = (status.uploadedImmediately || 0) + up.uploaded;
    }
    save();
    await sleep(500);
}
async function awaitFastVerdicts() {
  var mine = (window.__bbALState && window.__bbALState.batches || []).filter(function (b) { return b && b.shadowSlate === true && String(b.shadowSlateRunId || "") === runId && b.fastInputs; });
  if (!mine.length) return;
  window.__bbFastVerdicts = null;
  status.phase = "awaiting-verify";
  save();
  var got = await waitFor(function () { return !!window.__bbFastVerdicts; }, 25 * 60000, 2000);
  status.phase = "uploading";
  var v = window.__bbFastVerdicts || {};
  if (!got) status.fast.verifyTimedOut = true;
  mine.forEach(function (b) {
    var r = v[String(b.eventId || "")];
    if (r && r.ok === true) { b.fastInputs.verified = true; b.fastInputs.verifiedAt = Date.now(); status.fast.verified++; }
    else if (r) { b.fastInputsRejected = { at: Date.now(), reason: r.reason || "NOT_CHECKED" }; delete b.fastInputs; status.fast.rejected++; }
    else status.fast.unchecked = (status.fast.unchecked || 0) + 1;
  });
  save();
}
/* Design: grades and limits come from the learner's file, which the page asks for 15 seconds after its start. Whoever predicts or checks earlier gets another grade for the same numbers, so both wait for it. */
async function learnedSettings() { try { await withTimeout(window.bbEvPromotions.pull(false), 20000, "learned settings"); } catch (e) { log("learned settings: " + e.message); } }
async function verifyFast() {
  status.mode = "verifyFast";
  var input = Array.isArray(window.__bbFastVerifyInput) ? window.__bbFastVerifyInput : [];
  var out = {};
  var ready = await waitFor(function () { var ls = document.getElementById("leagueSelect"); return ls && ls.options.length > 1 && typeof runEngine === "function" && typeof pickFixture === "function" && !!window.__bbALState; }, 120000, 500);
  if (!ready) { status.errors.push("app did not finish booting"); window.__bbFastVerifyResult = { done: true, verdicts: out }; return; }
  await waitFor(function () { var v = window.__bbALState && window.__bbALState.vault; return !!(v && (v.lastRestoreAt || v.lastTryAt)); }, 240000, 1000);
  await learnedSettings();
  await sleep(2000);
  var ls = document.getElementById("leagueSelect"), sel = document.getElementById("fixtureSelect");
  for (var i = 0; i < input.length; i++) {
    window.bbFastRepredict.undo();
    var it = input[i] || {}, ev = String(it.eventId || ""), snap = await window.bbFastRepredict.unseal(it.snap);
    try {
      if (!snap || !snap.fixture || !Array.isArray(snap.expect)) { out[ev] = { ok: false, reason: "SNAPSHOT_INCOMPLETE" }; continue; }
      if (ls.value !== snap.league) ls.value = snap.league;
      var o = document.createElement("option");
      o.value = snap.fixture.value || ev; o.textContent = snap.fixture.text || "";
      Object.keys(snap.fixture.dataset || {}).forEach(function (k) { o.dataset[k] = snap.fixture.dataset[k]; });
      while (sel.options.length > 1) sel.remove(1);
      sel.appendChild(o); sel.value = o.value;
      window.__bbFixtureFetchP = null;
      window.__bbFastVerifySnap = snap;
      var d = o.dataset;
      pickFixture(d.home || "", d.homeId || "", d.away || "", d.awayId || "", d.eventDate || "");
      await waitFor(function () { return !!window.__bbFixtureFetchP; }, 20000);
      if (window.__bbFixtureFetchP) { try { await withTimeout(window.__bbFixtureFetchP, 60000, "fixture"); } catch (_f) {} }
      await waitFor(function () { return !(window.__bbFetchBusy > 0); }, 30000);
      if (!window.__bbFastApplied || window.__bbFastApplied.snapshotAt !== snap.at) { out[ev] = { ok: false, reason: "NOT_APPLIED" }; continue; }
      Object.keys(snap.lines || {}).forEach(function (id) { var el = document.getElementById(id); if (el) el.value = snap.lines[id]; });
      window.__lastRunFinalPicks = null;
      await withTimeout(runEngine(), OPT.perGameTimeoutMs, "runEngine");
      await waitFor(function () { return Array.isArray(window.__lastRunFinalPicks); }, 15000);
      var got = window.bbFastRepredict.signature(window.__lastRunFinalPicks);
      var same = JSON.stringify(got) === JSON.stringify(snap.expect);
      out[ev] = same ? { ok: true } : { ok: false, reason: "RESULT_DIFFERS", diff: firstDiff(snap.expect, got) };
    } catch (e) { out[ev] = { ok: false, reason: "ERROR " + String(e && e.message || e).slice(0, 80) }; }
    status.fastPartial = out;
    save();
  }
  window.__bbFastVerifyResult = { done: true, verdicts: out };
}
function firstDiff(a, b) {
  for (var i = 0; i < Math.max(a.length, b.length); i++) { if (JSON.stringify(a[i]) !== JSON.stringify(b[i])) return { expected: a[i] || null, got: b[i] || null }; }
  return null;
}
async function uploadShadowBatches() {
  var st = window.__bbALState;
  var mine = (st && Array.isArray(st.batches) ? st.batches : []).filter(function (b) { return b && b.shadowSlate === true && String(b.shadowSlateRunId || "") === runId && b.__ssUploadedSig !== ssUploadSig(b); });
  return uploadRecords(mine, "shadow batches (new or changed since their first upload)");
}
function ssUploadSig(b) {
  try { var c = Object.assign({}, b); delete c.__ssUploadedSig; var all = JSON.stringify(c), h = 2166136261; for (var i = 0; i < all.length; i++) h = Math.imul(h ^ all.charCodeAt(i), 16777619); return (h >>> 0).toString(36) + ":" + all.length + ":" + JSON.stringify([c.fastInputs ? [c.fastInputs.verified === true, c.fastInputs.at] : null, c.fastInputsRejected || null, (c.markets || []).map(function (m) { return m ? [m.result || null, m.actualValue == null ? null : m.actualValue] : null; })]); } catch (_e) { return String(Math.random()); }
}
/* Design: Finished games are settled around the clock, also while the app is closed. */
async function settleHeadless() {
  var out = { changed: 0, pull: null, catchUp: null, upload: null };
  var L = window.__bbALState;
  if (!L || !Array.isArray(L.batches)) return out;
  function sig(b) { try { return JSON.stringify((b.markets || []).map(function (m) { return m ? [m.result || null, m.actualValue == null ? null : m.actualValue, m.settlementNote || null, m.forecastErrorFinalVerified === true] : null; })); } catch (_e) { return ""; } }
  var before = {};
  L.batches.forEach(function (b) { if (b && b.id) before[b.id] = sig(b); });
  var stripped = [];
  L.batches.forEach(function (b) { if (b && b.id && b.fastInputs && Number(b.eventDateMs) > 0 && Date.now() >= Number(b.eventDateMs)) { delete b.fastInputs; stripped.push(b); } });
  out.snapshotsDropped = stripped.length;
  try { if (typeof window.bbSettlePull === "function") out.pull = await withTimeout(window.bbSettlePull(), 180000, "settle pull"); } catch (e) { out.pullError = String(e && e.message || e).slice(0, 120); }
  try { if (window.bbOmega && typeof window.bbOmega.catchUpSettle === "function") out.catchUp = await withTimeout(window.bbOmega.catchUpSettle(true), 900000, "catch-up settle"); } catch (e) { out.catchUpError = String(e && e.message || e).slice(0, 120); }
  var changed = L.batches.filter(function (b) { return b && b.id && (before[b.id] === undefined ? (window.__bbVaultIds || []).indexOf(String(b.id)) < 0 : before[b.id] !== sig(b) || stripped.indexOf(b) >= 0); });
  out.changed = changed.length;
  out.waitingAfter = L.batches.filter(function (b) { return b && Number(b.eventDateMs) < Date.now() - 2 * 3600e3 && (b.markets || []).some(function (m) { return m && !m.result; }); }).length;
  var why = { awaitingResult: 0, legacyNoKickoff: 0, needsPeriodData: 0 };
  L.batches.forEach(function (b) {
    if (!b || !(Number(b.eventDateMs) < Date.now() - 2 * 3600e3)) return;
    var open = (b.markets || []).filter(function (m) { return m && !m.result; });
    if (!open.length) return;
    if (!(Number(b.eventDateMs) > 0) || /kickoff context unavailable/i.test(open.map(function (m) { return m.settlementNote || ""; }).join(" "))) why.legacyNoKickoff++;
    else if (open.every(function (m) { return /unsupported period data|manual market value/i.test(String(m.settlementNote || "")); })) why.needsPeriodData++;
    else why.awaitingResult++;
  });
  out.waitingWhy = why;
  if (changed.length && !OPT.dryRun) out.upload = await uploadRecords(changed, "settled records");
  return out;
}
async function uploadRecords(mine, label) {
  var out = { batches: 0, uploaded: 0, failed: 0, lastError: "" };
  out.batches = mine.length;
  if (!mine.length) return out;
  var base = typeof BB_WORKER_BASE_URL === "string" ? BB_WORKER_BASE_URL.replace(/\/+$/, "") : "";
  var user = "";
  try { user = typeof getTrackerUserKey === "function" ? String(getTrackerUserKey() || "") : ""; } catch (_u) {}
  if (!base || !/^[a-zA-Z0-9_-]{8,120}$/.test(user)) { out.lastError = "no worker base or user key"; out.failed = mine.length; return out; }
  var parts = [], cur = [], bytes = 0;
  mine.forEach(function (b) {
    var n = 0; try { n = JSON.stringify(b).length; } catch (_j) { n = 0; }
    if (!n || n > 1400000) { out.failed++; return; }
    if (cur.length && (cur.length >= 20 || bytes + n > 1400000)) { parts.push(cur); cur = []; bytes = 0; }
    cur.push(b); bytes += n;
  });
  if (cur.length) parts.push(cur);
  for (var i = 0; i < parts.length; i++) {
    var ok = false;
    for (var attempt = 0; attempt < 3 && !ok; attempt++) {
      try {
        var res = await withTimeout(fetch(base + "/learn-sync/v1/batches", { method: "POST", headers: { "X-Engine-User": user, "Content-Type": "application/json", "X-BB-Shadow-Upload": "1" }, body: JSON.stringify({ rows: parts[i] }, function (k, v) { return k === "__ssUploadedSig" ? undefined : v; }) }), 60000, "batch upload");
        var j = await res.json().catch(function () { return null; });
        ok = !!(res.ok && j && j.ok === true);
        if (!ok) out.lastError = "HTTP " + res.status + " " + (j && j.error || "");
      } catch (e) { out.lastError = String(e && e.message || e); }
      if (!ok) await sleep(2000 * (attempt + 1));
    }
    if (ok) out.uploaded += parts[i].length; else out.failed += parts[i].length;
  }
  log("uploaded " + out.uploaded + "/" + out.batches + " " + (label || "records") + (out.failed ? " (" + out.failed + " failed: " + out.lastError + ")" : ""));
  return out;
}
var MODE_VERIFY = q.verifyFast === "1";
setTimeout(function () {
  (MODE_VERIFY ? verifyFast() : main()).catch(function (e) { status.errors.push("fatal: " + (e && e.message || e)); }).then(function () {
    status.done = true;
    status.finishedAtMs = Date.now();
    save();
    log("done: predicted " + status.predicted + ", captured " + status.captured + ", errors " + status.errors.length);
  });
}, 1000);
})();
