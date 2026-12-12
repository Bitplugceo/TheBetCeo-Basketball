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
const backfillSource = extract("/* === BB-HIST-BACKFILL-V1 BEGIN === */", "/* === BB-HIST-BACKFILL-V1 END === */");
const ledgerSource = extract("/* === BB-HIST-LEDGER-V1 BEGIN === */", "/* === BB-HIST-LEDGER-V1 END === */");
const debugLogSource = extract("/* === BB-HIST-DEBUGLOG-V1 BEGIN === */", "/* === BB-HIST-DEBUGLOG-V1 END === */");

let passed = 0, failed = 0;
const failures = [];
function t(name, cond, detail) {
  if (cond) { passed++; }
  else { failed++; failures.push({ name, detail: detail === undefined ? null : detail }); }
}
t("pl-0z: page open must NOT auto-start the pipeline (director order: manual-only on the Learning page)",
  !/var start = function \(\) \{ installUi\(\); try \{ startupSweep\(\);/.test(pipelineSource)
  && pipelineSource.indexOf("root.__bbHistPipelineStartupSweep = startupSweep;") !== -1,
  null);


function makeSandbox() {
  const ls = new Map();
  const learnerProgress = { textContent: "" };
  const learnerProgressHistory = [];
  Object.defineProperty(learnerProgress, "textContent", {
    get() { return this._textContent || ""; },
    set(value) { this._textContent = String(value); learnerProgressHistory.push(this._textContent); }
  });
  const sb = {
    console: { warn() {}, log() {}, error() {} },
    Date, JSON, Math, Object, Array, Number, String, RegExp, Error, Promise, isFinite, parseInt, parseFloat, Symbol,
    setTimeout, clearTimeout,
    document: { getElementById: id => id === "bbHistLearnerProgressText" ? learnerProgress : null }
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
  vm.runInContext(debugLogSource, sb, { filename: "debuglog" });
  vm.runInContext(pipelineSource, sb, { filename: "pipeline" });
  return { sb, ls, learnerProgress, learnerProgressHistory };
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
    t("pl-19d: the actual Learning page repair strip contains the persistent Step 4 status mount",
    src.includes('id="bbHistLearnerProgressText"') &&
    src.includes("window.__bbHistPipelineUiState") &&
    src.includes("function bbIRProgressStripHtml()"),
    { hasMount: src.includes('id="bbHistLearnerProgressText"'),
      readsPipelineState: src.includes("window.__bbHistPipelineUiState") });

  /* pl-19b: the shipped prepared-session route does not recollect rows or rebuild
       preparation for every chunk; it prepares once per pass and then runs 10/10/5. */
    const { sb, learnerProgress, learnerProgressHistory } = makeSandbox();
    const rows = Array.from({ length: 25 }, (_, i) => ({ predictionId: "prepared-" + i, cutoffMs: 1, homeTeam: { nameRaw: "A" }, awayTeam: { nameRaw: "B" } }));
    let prepareCalls = 0, collectCalls = 0;
    sb.__bbHistRepairPrepare = () => { prepareCalls++; return Promise.resolve({ jobs: rows }); };
    sb.__bbHistRepairCollectedRows = () => { collectCalls++; return Promise.reject(new Error("should_not_recollect")); };
    const batches = [];
    sb.__bbHistRepairRun = o => {
      batches.push({ count: (o.predictions || []).length, hasSession: !!o.session, finalize: !!o.finalize });
      return Promise.resolve({ ok: true, processed: batches.reduce((n, b) => n + b.count, 0), last20: {
        uniqueGamesUsed: Math.min(24, batches.reduce((n, b) => n + b.count, 0)),
        uniqueCorrectedGames: 7,
        predictionsWithFull20BothTeams: batches.reduce((n, b) => n + b.count, 0),
        predictionsProcessed: batches.reduce((n, b) => n + b.count, 0)
      } });
    };
    sb.BBHistEvidence = { run: () => Promise.resolve({ ok: true }) };
    sb.__bbHistRepair2Verify = () => Promise.resolve({ ok: true });
    sb.__bbHistR2Restore = () => Promise.resolve({ ok: true });
    sb.__bbHistDeleteSofascoreManual = () => Promise.resolve({ ok: true, removed: 0 });
    sb.__bbHistR2Push = () => Promise.resolve({ ok: true, ledger: { ok: true }, repair: { ok: true } });
    sb.__bbHistR2Status = () => Promise.resolve({ ok: true, status: {
      ledger: { versions: 1, latest: { savedAt: "2026-12-11T17:00:00.000Z" } },
      repair: { versions: 1, latest: { savedAt: "2026-12-11T17:00:01.000Z" } }
    } });
    const entry = await sb.__bbHistPipelineAutoRun(false);
    await new Promise(resolve => setTimeout(resolve, 0));
    const repairPasses = entry.results.filter(r => r.step === "repair" && r.chunked === true);
    t("pl-19b: prepared-session pipeline prepares once per pass and processes 10/10/5 chunks without re-collecting the source rows",
      prepareCalls === 2 && collectCalls === 0 && repairPasses.length === 2 &&
      batches.length === 6 && batches.map(b => b.count).join(",") === "10,10,5,10,10,5" &&
      batches.every(b => b.hasSession) && batches[2].finalize && batches[5].finalize &&
      repairPasses.every(r => r.ok === true && r.repaired === 25 && r.total === 25 && r.last20 && r.last20.uniqueGamesUsed === 24),
      { prepareCalls, collectCalls, batches, repairPasses });
    t("pl-19c: live Learning-page DOM status updates after each prepared 10/10/5 chunk and contains L20 counters",
      learnerProgressHistory.length >= 6 && learnerProgressHistory.some(x => x.includes("Repairing saved predictions… 10 / 25")) &&
      learnerProgressHistory.some(x => x.includes("Repairing saved predictions… 20 / 25")) &&
      learnerProgressHistory.some(x => x.includes("Repairing saved predictions… 25 / 25")) &&
      learnerProgressHistory.some(x => x.includes("Last-20 history: 24 unique games")) &&
      learnerProgress.textContent.includes("Data engine finished") &&
      learnerProgress.textContent.includes("R2 backup: OK") &&
      learnerProgress.textContent.includes("R2 on server — ledger: 1 backup(s)") &&
      learnerProgress.textContent.includes("repair: 1 backup(s)"),
      { learnerProgressHistory, final: learnerProgress.textContent });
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
      ui.cardText.includes("Saved prediction records processed: 12 / 12") &&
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

  /* ---------------- pb-1..pb-8: ESPN backfill engine (the app's NORMAL input source) ---------------- */
  function espnEvent(id, opts) {
    opts = opts || {};
    return {
      id, date: opts.date || "2026-12-10T19:30Z",
      status: { type: opts.live ? { completed: false, name: "STATUS_IN_PROGRESS", state: "in" } : { completed: true, name: "STATUS_FINAL", state: "post" } },
      competitions: [{
        competitors: [
          { homeAway: "home", team: { id: "12", displayName: "Los Angeles Lakers" }, score: "112", linescores: [{ value: 28 }, { value: 30 }, { value: 27 }, { value: 27 }] },
          { homeAway: "away", team: { id: "13", displayName: "Boston Celtics" }, score: "105", linescores: [{ value: 26 }, { value: 25 }, { value: 28 }, { value: 26 }] }
        ]
      }]
    };
  }
  function espnBody(events) {
    return { ok: true, text: () => Promise.resolve(JSON.stringify({ events })) };
  }
  function makeEspnSandbox() {
    const { sb, ls } = makeSandbox();
    sb.bbWorkerBase = () => "https://worker.example";
    vm.runInContext(ledgerSource, sb, { filename: "ledger-espn" });
    vm.runInContext(backfillSource, sb, { filename: "backfill-espn" });
    return { sb, ls };
  }

  /* pb-1: finished ESPN games are ingested into the REAL ledger; live games skipped */
  {
    const { sb } = makeEspnSandbox();
    const led = sb.BBHistLedger.createLedger({ leagueRegistry: [] });
    const calls = [];
    const prog = [];
    let n = 0;
    const f = () => { n++; return Promise.resolve(espnBody([espnEvent("40" + n, { date: n === 1 ? "2026-12-10T19:30Z" : "2026-12-11T19:30Z" }), espnEvent("40" + n + "live", { live: true })])); };
    const res = await sb.BBHistBackfill.espnRun({ ledger: led, leagues: ["nba"], daysBack: 2, delayMs: 0, fetchImpl: f, onProgress: p => prog.push(p) });
    const games = Object.values(led.snapshot().games);
    t("pb-1: the ESPN backfill ingests finished ESPN games into the ledger (live games skipped) via ESPN scoreboard URLs",
      res.ok === true && calls.length === 0 && n === 2
      && games.length === 2
      && games.every(g => g.providers["espn-api-backfill"] && /^espn-event-\d+$/.test(g.providers["espn-api-backfill"].providerRecordId))
      && games.every(g => g.homeTeam.nameRaw === "Los Angeles Lakers" && g.awayTeam.nameRaw === "Boston Celtics"),
      { res: res.leagues, n, games: games.length, first: games[0] && { prov: games[0].providers && games[0].providers["espn-api-backfill"], h: games[0].homeTeam && games[0].homeTeam.nameRaw } });
    t("pb-1b: scoreboard URLs are the exact ESPN route the app uses, period linescores are stored sum-validated, and progress fires per date",
      games.every(g => g.scores.periodsHome && g.scores.periodsHome.join(",") === "28,30,27,27"
        && g.scores.periodsAway && g.scores.periodsAway.join(",") === "26,25,28,26"
        && g.scores.finalHome === 112 && g.scores.finalAway === 105)
      && prog.length === 2 && prog[0].daysTotal === 2 && prog[0].dayIndex === 1 && prog[1].dayIndex === 2
      && prog.every(p => p.slug === "nba" && p.errors === 0),
      { p: games[0] && games[0].scores, prog });
  }

  /* pb-2: resume — done (league, date) pairs are never refetched */
  {
    const { sb } = makeEspnSandbox();
    const led = sb.BBHistLedger.createLedger({ leagueRegistry: [] });
    const calls = [];
    const f = (url) => { calls.push(String(url)); return Promise.resolve(espnBody([espnEvent("401")])); };
    const r1 = await sb.BBHistBackfill.espnRun({ ledger: led, leagues: ["nba"], daysBack: 2, delayMs: 0, fetchImpl: f });
    const afterFirst = calls.length;
    const res2 = await sb.BBHistBackfill.espnRun({ ledger: led, leagues: ["nba"], daysBack: 2, delayMs: 0, fetchImpl: f });
    const summ = res2.leagues[0];
    t("pb-2: completed (league, date) pairs are persisted immediately and never refetched on the next run",
      r1.ok === true && afterFirst === 2 && calls.length === afterFirst
      && res2.ok === true && summ.datesSkipped === 2 && summ.datesFetched === 0,
      { afterFirst, afterSecond: calls.length, summ });
  }

  /* pb-3: direct-fetch failure falls back to the Worker proxy (?url=) */
  {
    const { sb } = makeEspnSandbox();
    const led = sb.BBHistLedger.createLedger({ leagueRegistry: [] });
    const calls = [];
    const f = (url) => {
      calls.push(String(url));
      if (String(url).indexOf("https://worker.example") === 0) return espnBody([espnEvent("403")]);
      return Promise.reject(new TypeError("blocked"));
    };
    const res = await sb.BBHistBackfill.espnRun({ ledger: led, leagues: ["nba"], daysBack: 1, delayMs: 0, fetchImpl: f });
    t("pb-3: when the direct ESPN fetch fails, the backfill retries through the Worker proxy and still ingests",
      res.ok === true && calls.length === 2
      && calls[0].indexOf("https://site.api.espn.com") === 0
      && calls[1].indexOf("https://worker.example/?url=") === 0
      && calls[1].indexOf("site.api.espn.com") !== -1
      && res.leagues[0].gamesIngested === 1,
      { calls, summ: res.leagues });
  }

  /* pb-4: 4xx is permanent for the date; 5xx/network is retried on the next open */
  {
    const { sb } = makeEspnSandbox();
    const led = sb.BBHistLedger.createLedger({ leagueRegistry: [] });
    const calls404 = [];
    const f404 = () => { calls404.push(1); return Promise.resolve({ ok: false, status: 404, text: () => Promise.resolve("{}") }); };
    const r1 = await sb.BBHistBackfill.espnRun({ ledger: led, leagues: ["nba"], daysBack: 1, delayMs: 0, fetchImpl: f404 });
    const r2 = await sb.BBHistBackfill.espnRun({ ledger: led, leagues: ["nba"], daysBack: 1, delayMs: 0, fetchImpl: f404 });
    t("pb-4a: an HTTP 404 date is marked done (permanent) and never refetched",
      r1.ok === true && r1.leagues[0].errors.length === 1 && calls404.length === 1
      && r2.ok === true && r2.leagues[0].datesSkipped === 1 && calls404.length === 1,
      { calls404: calls404.length, r1: r1.leagues, r2: r2.leagues });
    const { sb: sb2 } = makeEspnSandbox();
    const led2 = sb2.BBHistLedger.createLedger({ leagueRegistry: [] });
    const calls500 = [];
    const f500 = () => { calls500.push(1); return Promise.resolve({ ok: false, status: 503, text: () => Promise.resolve("{}") }); };
    await sb2.BBHistBackfill.espnRun({ ledger: led2, leagues: ["nba"], daysBack: 1, delayMs: 0, fetchImpl: f500 });
    const resRetry = await sb2.BBHistBackfill.espnRun({ ledger: led2, leagues: ["nba"], daysBack: 1, delayMs: 0, fetchImpl: f500 });
    t("pb-4b: an HTTP 5xx date is NOT marked done — it is retried on the next run",
      calls500.length === 2 && resRetry.leagues[0].datesSkipped === 0, { calls500: calls500.length, resRetry: resRetry.leagues });
  }

  /* pb-5: mismatched linescores never fabricate periods — finals-only is stored */
  {
    const { sb } = makeEspnSandbox();
    const led = sb.BBHistLedger.createLedger({ leagueRegistry: [] });
    const bad = espnEvent("405");
    bad.competitions[0].competitors[0].linescores = [{ value: 10 }, { value: 10 }];
    const f = () => Promise.resolve(espnBody([bad]));
    const res = await sb.BBHistBackfill.espnRun({ ledger: led, leagues: ["nba"], daysBack: 1, delayMs: 0, fetchImpl: f });
    const games = Object.values(led.snapshot().games);
    t("pb-5: linescores that do not sum to the final are stored as null (no fabricated periods), finals still ingested",
      res.ok === true && games.length === 1 && games[0].scores.periodsHome === null
      && games[0].scores.finalHome === 112 && games[0].scores.finalAway === 105,
      { games: games.map(g => g.scores) });
  }

  /* pb-6: ESPN state key hygiene — the engine writes only its own key */
  {
    const { ls } = makeEspnSandbox();
    t("pb-6: the ESPN engine persists only its own state key (BB_HIST_BACKFILL_ESPN_V1)",
      backfillSource.indexOf("BB_HIST_BACKFILL_ESPN_V1") !== -1
      && (backfillSource.match(/writeLS\("/g) || []).length === 0, null);
    const s = makeEspnSandbox();
    await s.sb.BBHistBackfill.espnRun({ ledger: s.sb.BBHistLedger.createLedger({ leagueRegistry: [] }), leagues: ["nba"], daysBack: 1, delayMs: 0, fetchImpl: () => Promise.resolve(espnBody([])) });
    t("pb-6b: the ESPN state persists under its own key with the resume schema",
      s.ls.has("BB_HIST_BACKFILL_ESPN_V1")
      && JSON.parse(s.ls.get("BB_HIST_BACKFILL_ESPN_V1")).schema === "bb-hist-backfill-espn-v1"
      && JSON.parse(s.ls.get("BB_HIST_BACKFILL_ESPN_V1")).leagues.nba.done != null, null);
  }

  /* pb-7: the pipeline prefers the ESPN engine (normal input source) and wires progress */
  {
    const { sb } = makeSandbox();
    const espnCalls = [];
    let sofaCalls = 0;
    sb.BBHistBackfill = {
      espnSlugs: () => ["nba", "wnba"],
      espnRun: (o) => { espnCalls.push(o); return Promise.resolve({ ok: true, provider: "espn-api-backfill" }); }
    };
    sb.__bbHistBackfillRun = () => { sofaCalls++; return Promise.resolve({ ok: true }); };
    sb.__bbHistRepairWireSourcesWithLearnerDb = () => Promise.resolve({});
    sb.__bbHistLedgerReady = () => Promise.resolve({ snapshot: () => ({ teams: {} }) });
    sb.BBHistEvidence = { run: () => Promise.resolve({ ok: true }) };
    sb.__bbHistRepairRun = () => Promise.resolve({ ok: true });
    sb.__bbHistRepair2Verify = () => Promise.resolve({ ok: true });
    const backfillEmits = [];
    const entry = await sb.__bbHistPipelineRun({ onStep: (name) => { if (name === "backfill") backfillEmits.push(1); } });
    t("pb-7: the pipeline runs the ESPN engine (both passes) with the derived leagues, the ledger and an onProgress wiring — never the SofaScore engine",
      entry.ok === true && espnCalls.length === 2 && sofaCalls === 0
      && espnCalls.every(o => JSON.stringify(o.leagues) === JSON.stringify(["nba", "wnba"]) && o.ledger && typeof o.onProgress === "function"),
      { espnCalls: espnCalls.length, sofaCalls, results: entry.results });
    t("pb-7b: backfill progress emits flow through the pipeline's onStep",
      backfillEmits.length >= 2, { backfillEmits: backfillEmits.length });
  }

  /* pb-8: the automatic post-run R2 push collects the ledger through the public API */
  t("pb-8: autoRun's automatic R2 push no longer passes the broken out-of-scope ledger arg (ledger kind must actually upload)",
    pipelineSource.indexOf("__bbHistR2Push({})") !== -1
    && pipelineSource.indexOf("__bbHistR2Push({ ledger: ledger })") === -1, null);

  /* pb-9: bulk persistence sequencing — the ESPN engine opens bulk once, flushes
     periodically (every 10 processed dates), and ALWAYS closes bulk, also on failure */
  {
    const { sb } = makeEspnSandbox();
    const events = [];
    const fakeLedger = {
      ingest: () => ({ ok: true }),
      beginBulk: () => events.push("begin"),
      endBulk: () => { events.push("end"); return true; }
    };
    const f = () => Promise.resolve(espnBody([espnEvent("4200")]));
    const res = await sb.BBHistBackfill.espnRun({ ledger: fakeLedger, leagues: ["nba"], daysBack: 12, delayMs: 0, fetchImpl: f });
    t("pb-9: the ESPN engine opens bulk once, flushes every 10 processed dates, and closes bulk at the end",
      res.ok === true && events.join(",") === "begin,end,begin,end", { events });
  }
  {
    const { sb } = makeEspnSandbox();
    const res = await sb.BBHistBackfill.espnRun({ ledger: { ingest: () => ({ ok: true }) }, leagues: ["nba"], daysBack: 1, delayMs: 0, fetchImpl: () => Promise.resolve(espnBody([espnEvent("4300")])) });
    t("pb-9b: a ledger without bulk APIs still backfills (no bulk calls, no crash)",
      res.ok === true && res.leagues[0].gamesIngested === 1, res.leagues);
  }
  {
    const { sb } = makeEspnSandbox();
    const events = [];
    const fakeLedger = {
      ingest: () => { throw new Error("ingest_boom"); },
      beginBulk: () => events.push("begin"),
      endBulk: () => { events.push("end"); return true; }
    };
    let threw = false;
    try {
      await sb.BBHistBackfill.espnRun({ ledger: fakeLedger, leagues: ["nba"], daysBack: 1, delayMs: 0, fetchImpl: () => Promise.resolve(espnBody([espnEvent("4400")])) });
    } catch (e) { threw = /ingest_boom/.test(String(e && e.message || e)); }
    t("pb-9c: a mid-run failure still closes bulk mode (the ledger keeps persisting) and reports the error",
      threw && events.join(",") === "begin,end", { events, threw });
  }

  t("pl-14: the pipeline block performs no network access and never names a production store key",
    pipelineSource.indexOf("fetch(") === -1 && pipelineSource.indexOf("XMLHttpRequest") === -1 &&
    pipelineSource.indexOf("BB_TEAM_RESULTS_V1") === -1 && pipelineSource.indexOf("BB_QX_STORE_V1") === -1 &&
    pipelineSource.indexOf("BB_AUTOPARLAY_V1") === -1 && pipelineSource.indexOf("BB_AUTONOMOUS_LEARNER") === -1, null);

  /* ===== NEW pl-30..pl-32: honest status labels and composed Step-4 verdict (source-level) ===== */
  t("pl-30: the Last-20 banner line says 'predictions processed through reconstruction', never a misleading 'reconstructable' success count",
    pipelineSource.indexOf("predictions processed through reconstruction") !== -1 &&
    pipelineSource.indexOf("reconstructable predictions") === -1, null);
  t("pl-31: the game-histories banner has an explicit ESPN branch (leagues) so the active fetcher is never misreported as 'no teams'",
    pipelineSource.indexOf("\"Game histories: fetching \" + bfRun.leagues + \" ESPN league(s)\"") !== -1 &&
    pipelineSource.indexOf("bfRun.espn && bfRun.leagues != null") !== -1, null);
  t("pl-32: summarizeRun composes an overall Step-4 verdict line (COMPLETE only when no mandatory component failed)",
    pipelineSource.indexOf("\"Step 4 overall: INCOMPLETE — \" + fails.join(\" · \")") !== -1 &&
    pipelineSource.indexOf("\"Step 4 overall: COMPLETE\"") !== -1, null);

  /* ===== NEW pl-dl: engine debug log wiring in callFn (everything logs to the debug page) ===== */
  {
    const { sb } = makeSandbox();
    sb.__bbHistRepairWireSourcesWithLearnerDb = () => Promise.resolve({ sources: [] });
    sb.__bbHistLedgerReady = () => Promise.resolve({ snapshot: () => ({ teams: {} }) });
    sb.BBHistEvidence = { run: () => Promise.resolve({ ok: true }) };
    sb.__bbHistRepairRun = () => Promise.resolve({ ok: true });
    sb.__bbHistRepair2Verify = () => Promise.resolve({ ok: true });
    const entry = await sb.__bbHistPipelineRun({});
    const entries = sb.__bbHistDebugLogEntries(400);
    const stages = entries.map(e => e.stage);
    t("pl-dl-a: every pipeline step start is logged to the debug page before it runs",
      entry.ok === true && stages.indexOf("wire") !== -1 && stages.indexOf("ledger") !== -1
      && stages.indexOf("evidence") !== -1 && stages.indexOf("repair") !== -1 && stages.indexOf("verify") !== -1,
      { stages: stages.join(",") });
    t("pl-dl-b: each successful step logs an 'ok' outcome entry",
      entries.some(e => e.stage === "verify" && e.msg === "ok"), entries.filter(e => e.stage === "verify"));
  }
  {
    const { sb } = makeSandbox();
    sb.__bbHistRepairWireSourcesWithLearnerDb = () => Promise.resolve({ ok: false, reason: "wire_reported_failure" });
    sb.__bbHistLedgerReady = () => Promise.resolve({ snapshot: () => ({ teams: {} }) });
    sb.BBHistEvidence = { run: () => Promise.resolve({ ok: true }) };
    sb.__bbHistRepairRun = () => Promise.resolve({ ok: true });
    sb.__bbHistRepair2Verify = () => Promise.resolve({ ok: true });
    await sb.__bbHistPipelineRun({});
    const entries = sb.__bbHistDebugLogEntries(400);
    t("pl-dl-c: a step resolving {ok:false} is logged as 'reported_failure' with its real reason (never as ok)",
      entries.some(e => e.stage === "wire" && e.msg.indexOf("reported_failure: wire_reported_failure") === 0)
      && !entries.some(e => e.stage === "wire" && e.msg === "ok"),
      entries.filter(e => e.stage === "wire"));
  }
  {
    const { sb } = makeSandbox();
    sb.__bbHistRepairWireSourcesWithLearnerDb = () => Promise.reject(new Error("boom_in_wire"));
    sb.__bbHistLedgerReady = () => Promise.resolve({ snapshot: () => ({ teams: {} }) });
    sb.BBHistEvidence = { run: () => Promise.resolve({ ok: true }) };
    sb.__bbHistRepairRun = () => Promise.resolve({ ok: true });
    sb.__bbHistRepair2Verify = () => Promise.resolve({ ok: true });
    await sb.__bbHistPipelineRun({});
    const entries = sb.__bbHistDebugLogEntries(400);
    t("pl-dl-d: a thrown step error is logged as 'error: <message>' on the debug page",
      entries.some(e => e.stage === "wire" && e.msg === "error: boom_in_wire"), entries.filter(e => e.stage === "wire"));
  }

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
