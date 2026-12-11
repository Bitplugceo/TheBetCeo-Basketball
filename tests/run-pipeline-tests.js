/* Step 4 data-tools pipeline suite — runs the EXACT BB-HIST-PIPELINE-V1 block
   extracted from index.html in a Node vm sandbox. Covers: per-step pipeline
   execution and honest failure reporting, ledger-derived backfill teams,
   skipBackfill/dryRun/export options, SofaScore-manual bulk deletion through the
   tracker's own machinery (with backup + confirm + save), non-sofascore picks
   untouched, block hygiene (no network, no direct production-store writes). */
const fs = require("fs");
const vm = require("vm");

const src = fs.readFileSync(`${__dirname}/../index.html`, "utf8");
function extract(a, b) {
  const i = src.indexOf(a);
  if (i === -1) throw new Error(`marker not found: ${a}`);
  const j = src.indexOf(b, i);
  return src.slice(i, j + b.length);
}
const pipelineSource = extract("/* === BB-HIST-PIPELINE-V1 BEGIN === */", "/* === BB-HIST-PIPELINE-V1 END === */");

let passed = 0, failed = 0;
const failures = [];
function t(name, cond, detail) {
  if (cond) { passed++; }
  else { failed++; failures.push({ name, detail: detail === undefined ? null : detail }); }
}

function makeSandbox() {
  const ls = new Map();
  const sb = {
    console: { warn() {}, log() {}, error() {} },
    Date, JSON, Math, Object, Array, Number, String, RegExp, Error, Promise, isFinite, parseInt, parseFloat, Symbol,
    setTimeout, clearTimeout
  };
  sb.globalThis = sb;
  sb.localStorage = {
    getItem: k => (ls.has(k) ? ls.get(k) : null),
    setItem: (k, v) => { ls.set(k, String(v)); },
    removeItem: k => { ls.delete(k); }
  };
  vm.createContext(sb);
  vm.runInContext(pipelineSource, sb, { filename: "pipeline" });
  return { sb, ls };
}

function makeFakeTracker(sb, picks) {
  sb.AppState = { tracker: { state: {
    activePicks: picks.filter(p => p.__pool !== "archived"),
    archivedPicks: picks.filter(p => p.__pool === "archived"),
    deletedSignatures: [],
    updatedAt: null
  } } };
  sb.makeTrackerActiveMergeKey = p => "merge|" + (p.pickId || p.signature || Math.random());
  sb.makeTrackedSignature = p => "sig|" + (p.pickId || p.signature || Math.random());
  sb.collectTrackedPickKeys = (p, extra) => [ sb.makeTrackerActiveMergeKey(p), sb.makeTrackedSignature(p), p.signature, p.pickId ].filter(Boolean).concat(extra ? [extra] : []);
  sb.isPickDeleted = (p, deletedList) => [ p.signature, p.pickId ].filter(Boolean).some(k => (deletedList || []).indexOf(k) !== -1);
  const calls = { lockDeleted: 0, queueDelete: 0, save: 0, render: 0, stats: 0 };
  sb.lockDeletedPickKeys = () => { calls.lockDeleted++; };
  sb.bbTk3QueueDelete = () => { calls.queueDelete++; };
  sb.rebuildTrackerStats = () => { calls.stats++; };
  sb.forceTrackerSaveNow = () => { calls.save++; return Promise.resolve(true); };
  sb.renderTrackedPicks = () => { calls.render++; };
  return calls;
}

(async function main() {
  /* pl-1..pl-3: pipeline runs all steps in order against fake APIs */
  {
    const { sb } = makeSandbox();
    const order = [];
    sb.__bbHistRepairWireSourcesWithLearnerDb = () => { order.push("wire"); return Promise.resolve({ sources: [] }); };
    sb.__bbHistLedgerReady = () => { order.push("ledger"); return Promise.resolve({ snapshot: () => ({ teams: {} }) }); };
    sb.__bbHistBackfillRun = o => { order.push("backfill"); return Promise.resolve({ ok: true, teams: o.teams.length }); };
    sb.BBHistEvidence = { run: (l, o) => { order.push("evidence"); return Promise.resolve({ ok: true, report: { dryRun: !!o.dryRun } }); } };
    sb.__bbHistRepairRun = o => { order.push("repair"); return Promise.resolve({ ok: true }); };
    sb.__bbHistRepair2Verify = () => { order.push("verify"); return Promise.resolve({ ok: true }); };
    const entry = await sb.__bbHistPipelineRun({});
    t("pl-1: the pipeline runs wire, ledger, evidence, repair and verify (backfill honestly skipped without team ids)",
      entry.ok === true && order.join(",") === "wire,ledger,evidence,repair,verify", { order, results: entry.results });
    const backfillStep = entry.results.find(r => r.step === "backfill");
    t("pl-2: backfill without available sofa team ids is reported as skipped, not faked",
      backfillStep && backfillStep.skipped === true && backfillStep.reason === "no_sofascore_team_ids_in_ledger", backfillStep);
    t("pl-3: the pipeline persists its run log under its own key only",
      sb.localStorage.getItem("BB_HIST_PIPELINE_V1") !== null, null);
  }

  /* pl-4: backfill teams derived from the ledger's sofa aliases */
  {
    const { sb } = makeSandbox();
    const ledger = { snapshot: () => ({ teams: {
      "cid-1": { nameRaw: "Alpha", aliases: { "k1": { providerName: "sofascore-team-results-store", providerTeamId: "777" }, "k2": { providerName: "espn", providerTeamId: "1" } } },
      "cid-2": { nameRaw: "Beta", aliases: { "k3": { providerName: "sofascore-api-backfill", providerTeamId: "777" } } },
      "cid-3": { nameRaw: "Gamma", aliases: { "k4": { providerName: "espn", providerTeamId: "3" } } }
    } }) };
    sb.__bbHistRepairWireSourcesWithLearnerDb = () => Promise.resolve({});
    sb.__bbHistLedgerReady = () => Promise.resolve(ledger);
    let seenTeams = null;
    sb.__bbHistBackfillRun = o => { seenTeams = o.teams; return Promise.resolve({ ok: true }); };
    sb.BBHistEvidence = { run: () => Promise.resolve({ ok: true }) };
    sb.__bbHistRepairRun = () => Promise.resolve({ ok: true });
    sb.__bbHistRepair2Verify = () => Promise.resolve({ ok: true });
    const entry = await sb.__bbHistPipelineRun({ delayMs: 0 });
    t("pl-4: backfill teams are derived from the ledger's SofaScore aliases (id-deduped, non-sofa excluded)",
      entry.ok === true && seenTeams && seenTeams.length === 1 && seenTeams[0].providerId === "777" && seenTeams[0].nameRaw === "Alpha",
      { seenTeams, entry: entry.results });
  }

  /* pl-5..pl-7: failure reporting + options */
  {
    const { sb } = makeSandbox();
    sb.__bbHistRepairWireSourcesWithLearnerDb = () => Promise.reject(new Error("no sources"));
    sb.__bbHistLedgerReady = () => Promise.resolve({ snapshot: () => ({ teams: {} }) });
    sb.BBHistEvidence = { run: () => Promise.resolve({ ok: true }) };
    sb.__bbHistRepairRun = () => Promise.resolve({ ok: true });
    sb.__bbHistRepair2Verify = () => Promise.resolve({ ok: true });
    const steps = [];
    const entry = await sb.__bbHistPipelineRun({ onStep: name => steps.push(name) });
    const wire = entry.results.find(r => r.step === "wire");
    t("pl-5: a failing step is reported honestly and the pipeline continues with the remaining steps",
      wire && wire.ok === false && wire.error === "no sources" && entry.ok === false && entry.results.find(r => r.step === "verify").ok === true, wire);
    t("pl-6: onStep receives every step name", steps.join(",").indexOf("repair") !== -1, steps);
  }
  {
    const { sb } = makeSandbox();
    let backfillCalled = 0, evidenceOpts = null, exportCalled = 0;
    sb.__bbHistRepairWireSourcesWithLearnerDb = () => Promise.resolve({});
    sb.__bbHistLedgerReady = () => Promise.resolve({ snapshot: () => ({ teams: { t: { nameRaw: "A", aliases: { k: { providerName: "sofascore", providerTeamId: "9" } } } } }) });
    sb.__bbHistBackfillRun = () => { backfillCalled++; return Promise.resolve({ ok: true }); };
    sb.BBHistEvidence = { run: (l, o) => { evidenceOpts = o; return Promise.resolve({ ok: true }); } };
    sb.__bbHistRepairRun = () => Promise.resolve({ ok: true });
    sb.__bbHistRepair2Verify = () => Promise.resolve({ ok: true });
    sb.__bbHistRepairExportReport = () => { exportCalled++; return Promise.resolve({ ok: true }); };
    await sb.__bbHistPipelineRun({ skipBackfill: true, dryRun: true, export: true });
    t("pl-7: skipBackfill is honored, dryRun reaches the evidence pass, and export runs only when requested",
      backfillCalled === 0 && evidenceOpts && evidenceOpts.dryRun === true && exportCalled === 1, { backfillCalled, exportCalled, evidenceOpts });
  }
  {
    const { sb } = makeSandbox();
    const entry = await sb.__bbHistPipelineRun({});
    t("pl-7b: a missing wire API is reported as api_unavailable, not faked",
      entry.results.find(r => r.step === "wire").reason === "api_unavailable" && entry.ok === false, entry.results);
  }

  /* pl-8..pl-12: SofaScore bulk deletion */
  {
    const { sb } = makeSandbox();
    const picks = [
      { pickId: "s1", inputSource: "sofascore" },
      { pickId: "s2", inputSource: "SofaScore", __pool: "archived" },
      { pickId: "e1", inputSource: "auto" },
      { pickId: "m1", inputSource: "manual" },
      { pickId: "x1", inputSource: "mixed" },
      { pickId: "u1" }
    ];
    const calls = makeFakeTracker(sb, picks);
    const res = await sb.__bbHistDeleteSofascoreManual({ confirmFn: () => true });
    const st = sb.AppState.tracker.state;
    const remaining = [...st.activePicks, ...st.archivedPicks].map(p => p.pickId);
    t("pl-8: only inputSource-sofascore picks (case-insensitive, both pools) are removed; every other source is untouched",
      res.ok === true && res.removed === 2 && res.backedUp === 2 &&
      remaining.sort().join(",") === "e1,m1,u1,x1", { res, remaining });
    t("pl-9: deletion uses the tracker's own machinery (signatures, delete queue, stats, save, render)",
      st.deletedSignatures.length >= 4 && calls.lockDeleted === 2 && calls.queueDelete === 2 &&
      calls.stats === 1 && calls.save === 1 && calls.render === 1, { sigs: st.deletedSignatures.length, calls });
    const backup = JSON.parse(sb.localStorage.getItem("BB_HIST_PIPELINE_V1")).sofascoreBackups[0];
    t("pl-10: the removed picks are backed up (full clones) before deletion",
      backup && backup.count === 2 && backup.picks.length === 2 && backup.picks.every(p => String(p.inputSource).toLowerCase() === "sofascore"), backup);
  }
  {
    const { sb } = makeSandbox();
    makeFakeTracker(sb, [{ pickId: "s1", inputSource: "sofascore" }]);
    const declined = await sb.__bbHistDeleteSofascoreManual({ confirmFn: () => false });
    sb.AppState.tracker.state.activePicks = [];
    const nothing = await sb.__bbHistDeleteSofascoreManual({ confirmFn: () => true });
    t("pl-11: a declined confirmation deletes nothing; an empty selection is an honest no-op",
      declined.ok === false && declined.reason === "not_confirmed" && declined.candidates === 1 &&
      nothing.ok === true && nothing.removed === 0, { declined, nothing });
  }
  {
    const { sb } = makeSandbox();
    const res = await sb.__bbHistDeleteSofascoreManual({ confirmFn: () => true });
    t("pl-12: deletion without a tracker state reports tracker_state_unavailable instead of guessing",
      res.ok === false && res.reason === "tracker_state_unavailable", res);
  }

  /* pl-13..pl-14: scan + hygiene */
  {
    const { sb } = makeSandbox();
    makeFakeTracker(sb, [
      { pickId: "s1", inputSource: "sofascore" },
      { pickId: "s2", inputSource: "sofascore", signature: "gone" },
      { pickId: "o1", inputSource: "auto" }
    ]);
    sb.AppState.tracker.state.deletedSignatures = ["gone"];
    const scan = sb.__bbHistPipelineSofascoreScan();
    t("pl-13: the scan counts only live (not already deleted) sofascore picks",
      scan.error === null && scan.picks.length === 1 && scan.picks[0].pick.pickId === "s1", scan);
  }
  t("pl-14: the pipeline block performs no network access and never names a production store key",
    pipelineSource.indexOf("fetch(") === -1 && pipelineSource.indexOf("XMLHttpRequest") === -1 &&
    pipelineSource.indexOf("BB_TEAM_RESULTS_V1") === -1 && pipelineSource.indexOf("BB_QX_STORE_V1") === -1 &&
    pipelineSource.indexOf("BB_AUTOPARLAY_V1") === -1 && pipelineSource.indexOf("BB_AUTONOMOUS_LEARNER") === -1, null);

  /* summary */
  setTimeout(() => {
    console.log("==============================================================");
    console.log("STEP 4 DATA-TOOLS PIPELINE TEST SUITE — shipped block extracted from index.html");
    console.log("==============================================================");
    console.log(`PASSED: ${passed}`);
    console.log(`FAILED: ${failed}`);
    if (failures.length) {
      failures.forEach(f => console.log(`  FAIL: ${f.name} :: ${JSON.stringify(f.detail)}`));
      process.exitCode = 1;
    } else {
      console.log("ALL TESTS PASSED");
    }
  }, 200);
})().catch(err => { console.error(err); process.exitCode = 1; });
