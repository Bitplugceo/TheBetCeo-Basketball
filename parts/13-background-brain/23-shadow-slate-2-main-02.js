/* PART of index.html. Inside bbShadowSlateInstall, piece 2 of 2. */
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
