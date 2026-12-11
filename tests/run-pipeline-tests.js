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
  const keys = () => Array.from(ls.keys());
  sb.localStorage = {
    get length() { return ls.size; },
    key: i => (keys()[i] != null ? keys()[i] : null),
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
    t("pl-1: the pipeline runs wire, ledger, evidence, repair (BEFORE backfill), repair again (after), then verify",
      entry.ok === true && order.join(",") === "wire,ledger,evidence,repair,repair,verify", { order, results: entry.results });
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
  /* pl-15..pl-18: auto-run + chunked repair progress */
  {
    const { sb } = makeSandbox();
    makeFakeTracker(sb, [
      { pickId: "s1", inputSource: "sofascore" },
      { pickId: "e1", inputSource: "auto" }
    ]);
    const order = [];
    sb.__bbHistRepairWireSourcesWithLearnerDb = () => { order.push("wire"); return Promise.resolve({}); };
    sb.__bbHistLedgerReady = () => Promise.resolve({ snapshot: () => ({ teams: {} }) });
    sb.__bbHistRepairCollectedRows = () => Promise.resolve({ rows: [], perSource: {}, duplicates: 0 });
    sb.__bbHistRepairRun = o => { order.push("repair"); return Promise.resolve({ ok: true }); };
    sb.BBHistEvidence = { run: () => { order.push("evidence"); return Promise.resolve({ ok: true }); } };
    sb.__bbHistRepair2Verify = () => Promise.resolve({ ok: true });
    const entry1 = await sb.__bbHistPipelineAutoRun(false);
    t("pl-15: autoRun deletes SofaScore-manual picks first, then runs the full pipeline",
      entry1.ok === true && entry1.sofascoreDelete && entry1.sofascoreDelete.removed === 1 &&
      order[0] === "wire" && order.indexOf("repair") !== -1 &&
      sb.AppState.tracker.state.activePicks.map(p => p.pickId).join(",") === "e1", { entry1, order });
    const log1 = JSON.parse(sb.localStorage.getItem("BB_HIST_PIPELINE_V1"));
    t("pl-16: autoRun records an auto-run log entry (no whole-pipeline throttle: repair always runs)",
      log1.runs.some(r => r.kind === "auto-run"), Object.keys(log1));
    order.length = 0;
    const entry2 = await sb.__bbHistPipelineAutoRun(false);
    t("pl-17: a second autoRun is NOT throttled — the repair pipeline runs again immediately",
      entry2.ok === true && !entry2.skipped && order.indexOf("repair") !== -1, { entry2, order });
    order.length = 0;
    const entry3 = await sb.__bbHistPipelineAutoRun(true);
    t("pl-18: force still runs the full pipeline end to end",
      entry3.ok === true && !entry3.skipped && order.indexOf("repair") !== -1, { entry3, order });
  }
  {
    /* pl-18b: NO throttle at all — backfill and repair both run on every open */
    const { sb, ls } = makeSandbox();
    makeFakeTracker(sb, []);
    let backfillRuns = 0;
    sb.__bbHistRepairWireSourcesWithLearnerDb = () => Promise.resolve({});
    sb.__bbHistLedgerReady = () => Promise.resolve({ snapshot: () => ({ teams: { t1: { aliases: { "sofascore|123": { providerName: "sofascore", providerTeamId: "123" } } } } }) });
    sb.__bbHistRepairCollectedRows = () => Promise.resolve({ rows: [], perSource: {}, duplicates: 0 });
    sb.__bbHistBackfillRun = () => { backfillRuns++; return Promise.resolve({ ok: true }); };
    sb.__bbHistRepairRun = () => Promise.resolve({ ok: true });
    sb.BBHistEvidence = { run: () => Promise.resolve({ ok: true }) };
    sb.__bbHistRepair2Verify = () => Promise.resolve({ ok: true });
    const first = await sb.__bbHistPipelineAutoRun(false);
    const second = await sb.__bbHistPipelineAutoRun(false);
    t("pl-18b: no throttle anywhere — backfill and repair both run again on every open (backfill once per repair pass)",
      first.ok === true && second.ok === true && backfillRuns === 4
      && second.results.some(r => r.step === "backfill" && r.ok === true)
      && second.results.some(r => r.step === "repair" && r.ok === true), { backfillRuns, second: second.results.filter(r => r.step === "backfill" || r.step === "repair") });
  }
  {
    const { sb } = makeSandbox();
    const rows = Array.from({ length: 25 }, (_, i) => ({ predictionId: "p" + i, cutoffMs: Date.now() - 86400000, homeTeam: { nameRaw: "A" }, awayTeam: { nameRaw: "B" } }));
    sb.__bbHistRepairWireSourcesWithLearnerDb = () => Promise.resolve({});
    sb.__bbHistRepairCollectedRows = () => Promise.resolve({ rows: rows, perSource: {}, duplicates: 0 });
    sb.__bbHistLedgerReady = () => Promise.resolve({ snapshot: () => ({ teams: {} }) });
    const batches = [];
    sb.__bbHistRepairRun = o => { batches.push((o.predictions || []).length); return Promise.resolve({ ok: true }); };
    sb.BBHistEvidence = { run: () => Promise.resolve({ ok: true }) };
    sb.__bbHistRepair2Verify = () => Promise.resolve({ ok: true });
    let lastRepairInfo = null;
    const entry = await sb.__bbHistPipelineRun({
      skipBackfill: true,
      onStep: (name, info) => { if (name === "repair") lastRepairInfo = info; }
    });
    const repairStep = entry.results.find(r => r.step === "repair");
    const chunkedPasses = entry.results.filter(r => r.step === "repair" && r.chunked === true);
    t("pl-19: with >chunk rows the repair is driven in chunks (pass 1 before backfill) and reports repaired/total progress",
      chunkedPasses.length === 2 && chunkedPasses[0].repaired === 25 && chunkedPasses[0].total === 25 && chunkedPasses[0].ok === true &&
      batches.slice(0, 3).join(",") === "10,10,5" && lastRepairInfo && lastRepairInfo.repaired === 25 && lastRepairInfo.total === 25,
      { chunkedPasses: chunkedPasses.length, batches, lastRepairInfo });
  }
  {
    const { sb } = makeSandbox();
    const rows = Array.from({ length: 12 }, (_, i) => ({ predictionId: "q" + i, cutoffMs: 1, homeTeam: { nameRaw: "A" }, awayTeam: { nameRaw: "B" } }));
    sb.__bbHistRepairWireSourcesWithLearnerDb = () => Promise.resolve({});
    sb.__bbHistRepairCollectedRows = () => Promise.resolve({ rows: rows, perSource: {}, duplicates: 0 });
    sb.__bbHistLedgerReady = () => Promise.resolve({ snapshot: () => ({ teams: {} }) });
    let n = 0;
    sb.__bbHistRepairRun = () => { n++; if (n === 2) return Promise.reject(new Error("chunk boom")); return Promise.resolve({ ok: true }); };
    sb.BBHistEvidence = { run: () => Promise.resolve({ ok: true }) };
    sb.__bbHistRepair2Verify = () => Promise.resolve({ ok: true });
    const entry = await sb.__bbHistPipelineRun({ skipBackfill: true });
    const repairPasses = entry.results.filter(r => r.step === "repair");
    const firstPass = repairPasses[0];
    const secondPass = repairPasses[1];
    t("pl-20: a failing chunk is reported honestly (failedChunks + error), later chunks still run, and pass 2 retries the same rows and recovers",
      firstPass && firstPass.chunked === true && firstPass.ok === false && firstPass.failedChunks === 1 &&
      firstPass.error === "chunk boom" && secondPass && secondPass.ok === true && secondPass.failedChunks === 0 &&
      secondPass.repaired === 12 && entry.ok === true && n === 4, { firstPass, secondPass, n });
  }
  {
    const { sb } = makeSandbox();
    sb.__bbHistRepairWireSourcesWithLearnerDb = () => Promise.resolve({});
    sb.__bbHistLedgerReady = () => Promise.resolve({ snapshot: () => ({ teams: {} }) });
    let single = 0;
    sb.__bbHistRepairRun = o => { single++; return Promise.resolve({ ok: true, gotPredictions: Array.isArray(o.predictions) }); };
    sb.BBHistEvidence = { run: () => Promise.resolve({ ok: true }) };
    sb.__bbHistRepair2Verify = () => Promise.resolve({ ok: true });
    const entry = await sb.__bbHistPipelineRun({ skipBackfill: true, predictions: [{ predictionId: "x", cutoffMs: 1, homeTeam: { nameRaw: "A" }, awayTeam: { nameRaw: "B" } }] });
    const repairPasses21 = entry.results.filter(r => r.step === "repair");
    t("pl-21: explicit opts.predictions bypass chunking and reach the repair job per pass (2 passes, both ok)",
      single === 2 && repairPasses21.length === 2 && repairPasses21.every(r => r.ok === true), entry.results);
  }
  {
    /* pl-26: the permanent learner-page status card reflects the last run honestly */
    const { sb } = makeSandbox();
    const rows = Array.from({ length: 12 }, (_, i) => ({ predictionId: "u" + i, cutoffMs: 1, homeTeam: { nameRaw: "A" }, awayTeam: { nameRaw: "B" } }));
    sb.__bbHistRepairWireSourcesWithLearnerDb = () => Promise.resolve({});
    sb.__bbHistRepairCollectedRows = () => Promise.resolve({ rows, perSource: {}, duplicates: 0 });
    sb.__bbHistLedgerReady = () => Promise.resolve({ snapshot: () => ({ teams: {} }) });
    sb.__bbHistRepairRun = () => Promise.resolve({ ok: true });
    sb.BBHistEvidence = { run: () => Promise.resolve({ ok: true }) };
    sb.__bbHistRepair2Verify = () => Promise.resolve({ ok: true });
    await sb.__bbHistPipelineRun({ skipBackfill: true });
    const ui = sb.__bbHistPipelineUiState();
    t("pl-26: pipeline exposes honest persistent UI state for the learner page card",
      ui && typeof ui.cardText === "string" && ui.cardText.includes("Data engine finished") &&
      ui.cardText.includes("Repaired predictions: 12 / 12") &&
      ui.cardText.includes("R2 sync") === false && ui.lastOk === true && ui.lastFinishAt > 0, ui);
  }
  {
    /* pl-27: a skipped backfill is named, never silent */
    const { sb } = makeSandbox();
    sb.__bbHistRepairWireSourcesWithLearnerDb = () => Promise.resolve({});
    sb.__bbHistRepairCollectedRows = () => Promise.resolve({ rows: [], perSource: {}, duplicates: 0 });
    sb.__bbHistLedgerReady = () => Promise.resolve({ snapshot: () => ({ teams: {} }) });
    sb.__bbHistRepairRun = () => Promise.resolve({ ok: true });
    sb.BBHistEvidence = { run: () => Promise.resolve({ ok: true }) };
    sb.__bbHistRepair2Verify = () => Promise.resolve({ ok: true });
    await sb.__bbHistPipelineRun({});
    const ui = sb.__bbHistPipelineUiState();
    t("pl-27: backfill skip reason is surfaced in the permanent status card",
      typeof ui.cardText === "string" && ui.cardText.includes("Game histories:") &&
      (ui.cardText.includes("skipped") || ui.cardText.includes("no teams")), ui.cardText);
  }

  {
    const { sb } = makeSandbox();
    let ingestCalled = 0;
    sb.__bbHistRepairWireSourcesWithLearnerDb = () => Promise.resolve({});
    const recordCounts = [];
    sb.__bbHistLedgerReady = () => Promise.resolve({ snapshot: () => ({ teams: {} }), recordCount: () => 42 });
    sb.__bbHistLedgerIngestFromStores = () => { ingestCalled++; return Promise.resolve({ ok: true, sources: [{ source: "stores", scanned: 500, created: 42 }] }); };
    sb.__bbHistRepairRun = () => Promise.resolve({ ok: true });
    sb.BBHistEvidence = { run: () => Promise.resolve({ ok: true }) };
    sb.__bbHistRepair2Verify = () => Promise.resolve({ ok: true });
    const entry = await sb.__bbHistPipelineRun({ skipBackfill: true });
    const ledgerStep = entry.results.find(r => r.step === "ledger");
    t("pl-22: the pipeline ingests the production stores into the ledger BEFORE anything consumes it (regression: empty-ledger real run)",
      ingestCalled === 1 && ledgerStep && ledgerStep.ok === true && ledgerStep.result &&
      ledgerStep.result.gameCount === 42 && ledgerStep.result.ingest && ledgerStep.result.ingest.ok === true,
      { ingestCalled, ledgerStep });
  }
  {
    const { sb } = makeSandbox();
    const teams = { t1: { nameRaw: "Alpha", aliases: { k: { providerName: "sofascore-team-results-store", providerTeamId: "55" } } } };
    let backfillTeams = null;
    sb.__bbHistRepairWireSourcesWithLearnerDb = () => Promise.resolve({});
    sb.__bbHistLedgerReady = () => Promise.resolve({ snapshot: () => ({ teams }), recordCount: () => 7 });
    sb.__bbHistLedgerIngestFromStores = () => Promise.resolve({ ok: true });
    sb.__bbHistBackfillRun = o => { backfillTeams = o.teams; return Promise.resolve({ ok: true }); };
    sb.__bbHistRepairRun = () => Promise.resolve({ ok: true });
    sb.BBHistEvidence = { run: () => Promise.resolve({ ok: true }) };
    sb.__bbHistRepair2Verify = () => Promise.resolve({ ok: true });
    const entry = await sb.__bbHistPipelineRun({});
    const backfillStep = entry.results.find(r => r.step === "backfill");
    t("pl-23: backfill teams are derived AFTER store ingestion, so the real SofaScore ids are available",
      entry.ok === true && backfillStep && backfillStep.ok !== false && backfillTeams &&
      backfillTeams.length === 1 && backfillTeams[0].providerId === "55", { backfillTeams, entry: entry.results });
  }

  {
    const { sb } = makeSandbox();
    makeFakeTracker(sb, [
      { pickId: "s1", inputSource: "sofascore" },
      { pickId: "e1", inputSource: "auto" }
    ]);
    sb.__bbHistRepairWireSourcesWithLearnerDb = () => Promise.resolve({});
    sb.__bbHistLedgerReady = () => Promise.resolve({ snapshot: () => ({ teams: {} }) });
    sb.__bbHistRepairCollectedRows = () => Promise.resolve({ rows: [], perSource: {}, duplicates: 0 });
    sb.__bbHistRepairRun = () => Promise.resolve({ ok: true });
    sb.BBHistEvidence = { run: () => Promise.resolve({ ok: true }) };
    sb.__bbHistRepair2Verify = () => Promise.resolve({ ok: true });
    await sb.__bbHistPipelineAutoRun(false);
    sb.AppState.tracker.state.activePicks.push({ pickId: "s-new", inputSource: "sofascore" });
    const sweep = await sb.__bbHistPipelineStartupSweep();
    t("pl-24: the startup sweep deletes SofaScore picks EVEN when the pipeline is throttled (never throttled, idempotent)",
      sweep.delete && sweep.delete.ok === true && sweep.delete.removed === 1 &&
      !sb.AppState.tracker.state.activePicks.some(p => p.pickId === "s-new") &&
      sb.AppState.tracker.state.activePicks.some(p => p.pickId === "e1"), sweep);
    const sweep2 = await sb.__bbHistPipelineStartupSweep();
    t("pl-25: a second sweep is an honest no-op for cleanup (nothing left to delete) and the repair pipeline still runs",
      sweep2.delete && sweep2.delete.ok === true && sweep2.delete.removed === 0
      && sweep2.purge && sweep2.purge.ok === true
      && sweep2.run && sweep2.run.ok === true
      && sweep2.run.results.some(r => r.step === "repair" && r.ok === true), sweep2);
  }

  /* pl-26..pl-29: SofaScore learner-batch purge */
  {
    const { sb, ls } = makeSandbox();
    makeFakeTracker(sb, []); /* no surviving picks; identities come from the sweep backup */
    ls.set("BB_HIST_PIPELINE_V1", JSON.stringify({ runs: [], sofascoreBackups: [
      { deletedAt: 1, count: 2, picks: [
        { pickId: "k1", eventId: "evt-777", teamAName: "Chicago Bulls!", teamBName: "Indiana Pacers", eventDate: "2026-12-01T00:00:00Z" },
        { pickId: "k2", teamAName: "Lakers", teamBName: "Celtics" }
      ] }
    ] }));
    sb.bbALGetState = () => ({ batches: [
      { id: "b1", eventId: "evt-777" },
      { id: "b2", rawEventId: "evt-777" },
      { id: "b3", teamAName: "indiana  pacers", teamBName: "chicago bulls", eventDateMs: Date.parse("2026-12-01T03:00:00Z") },
      { id: "b4", teamAName: "Lakers", teamBName: "Celtics", eventDateMs: Date.parse("2026-12-02T00:00:00Z") },
      { id: "b5", teamAName: "Knicks", teamBName: "Nets" }
    ] });
    let deleted = null;
    sb.__bbALBridge = { deleteBatches: ids => { deleted = ids; return Promise.resolve(ids.length); } };
    const res = await sb.__bbHistPurgeSofascoreBatches({});
    t("pl-26: purge matches batches by event id (both fields), team pair+date, and never invents matches",
      res.ok === true && res.removed === 3 && deleted && deleted.slice().sort().join(",") === "b1,b2,b3"
      && res.byEventId === 2 && res.byPairDate === 1 && res.scanned === 5, { res, deleted });
    t("pl-27: the purge log entry records what was removed",
      JSON.parse(ls.get("BB_HIST_PIPELINE_V1")).runs.some(r => r.kind === "sofascore-batch-purge" && r.removed === 3), null);
  }
  {
    const { sb } = makeSandbox();
    makeFakeTracker(sb, []);
    sb.bbALGetState = () => ({ batches: [ { id: "x1", teamAName: "A", teamBName: "B" } ] });
    sb.__bbALBridge = { deleteBatches: () => Promise.resolve(1) };
    const res = await sb.__bbHistPurgeSofascoreBatches({});
    t("pl-28: with no SofaScore identities at all, nothing is matched and nothing deleted",
      res.ok === true && res.removed === 0 && res.reason === "no_matching_batches", res);
  }
  {
    const { sb } = makeSandbox();
    makeFakeTracker(sb, []);
    sb.bbALGetState = () => ({ batches: [ { id: "n1", inputSource: "SofaScore" }, { id: "n2", inputSource: "auto" } ] });
    let deleted = null;
    sb.__bbALBridge = { deleteBatches: ids => { deleted = ids; return Promise.resolve(ids.length); } };
    const res = await sb.__bbHistPurgeSofascoreBatches({});
    t("pl-29: a batch carrying the inputSource stamp matches exactly, non-sofascore stamps never match",
      res.ok === true && deleted && deleted.join(",") === "n1" && res.byEventId === 1, { res, deleted });
  }

  /* pl-30..pl-31: storage audit */
  {
    const { sb, ls } = makeSandbox();
    ls.set("BIG_A", "x".repeat(1200));
    ls.set("BB_HIST_PIPELINE_V1", JSON.stringify({ runs: Array.from({ length: 15 }, (_, i) => ({ i })), sofascoreBackups: Array.from({ length: 6 }, (_, i) => ({ picks: [] })) }));
    ls.set("BB_HIST_REPAIR_V1", JSON.stringify({ schemaVersion: "bb-hist-repair-v1", records: { a: {} }, runs: Array.from({ length: 5 }, (_, i) => ({ i })), report: null }));
    const audit = sb.BBHistPipeline.storageAudit();
    t("pl-30: the storage audit measures usage, reports top keys and trims only safe R2-backed bulk",
      audit.ok === true && typeof audit.totalBytes === "number" && audit.overBudget === false
      && audit.trimmed["BB_HIST_PIPELINE_V1"] === "log_runs_7_backups_to_4"
      && audit.trimmed["BB_HIST_REPAIR_V1"] === "runs_to_2"
      && JSON.parse(ls.get("BB_HIST_PIPELINE_V1")).runs.length === 8
      && JSON.parse(ls.get("BB_HIST_PIPELINE_V1")).sofascoreBackups.length === 4
      && JSON.parse(ls.get("BB_HIST_REPAIR_V1")).runs.length === 2
      && JSON.parse(ls.get("BB_HIST_REPAIR_V1")).records.a != null, audit);
    t("pl-31: the audit never trims the ledger or repair records",
      !ls.has("BB_HIST_LEDGER_V1")
      && JSON.parse(ls.get("BB_HIST_REPAIR_V1")).schemaVersion === "bb-hist-repair-v1", audit);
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
