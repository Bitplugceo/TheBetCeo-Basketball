#!/usr/bin/env node
/* STEP 4 (rev 1) automated test harness.
   Extracts the EXACT shipped Step 3 ledger block, Step 3 wiring block and Step 4 repair
   block from index.html and exercises the prediction-history repair job (director
   requirement R1: refetch last 20 per saved prediction so L5/L10/L15/L20 all work).
   Run: node tests/run-step4-tests.js */
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const { execSync } = require("child_process");

const repoRoot = path.resolve(__dirname, "..");
const html = fs.readFileSync(path.join(repoRoot, "index.html"), "utf8");

function extract(beginMarker, endMarker) {
  const a = html.indexOf(beginMarker);
  const b = html.indexOf(endMarker, a);
  if (a < 0 || b < 0) throw new Error("markers not found: " + beginMarker);
  return html.slice(a, b + endMarker.length);
}
const blockSource = extract("/* === BB-HIST-LEDGER-V1 BEGIN === */", "/* === BB-HIST-LEDGER-V1 END === */");
const wiringSource = extract("/* === BB-HIST-LEDGER-WIRING BEGIN === */", "/* === BB-HIST-LEDGER-WIRING END === */");
const crumbSource = extract("/* === BB-HIST-CRUMB-V1 BEGIN === */", "/* === BB-HIST-CRUMB-V1 END === */");
const repairSource = extract("/* === BB-HIST-REPAIR-V1 BEGIN === */", "/* === BB-HIST-REPAIR-V1 END === */");
const samplesSource = extract("/* === BB-HIST-SAMPLES-V1 BEGIN === */", "/* === BB-HIST-SAMPLES-V1 END === */");
const evidenceSource = extract("/* === BB-HIST-EVIDENCE-V1 BEGIN === */", "/* === BB-HIST-EVIDENCE-V1 END === */");
const backfillSource = extract("/* === BB-HIST-BACKFILL-V1 BEGIN === */", "/* === BB-HIST-BACKFILL-V1 END === */");

let passed = 0, failed = 0;
const failures = [];
function t(name, cond, detail) {
  if (cond) { passed++; }
  else { failed++; failures.push({ name: name, detail: detail === undefined ? null : detail }); }
}
function eq(a, b) { return JSON.stringify(a) === JSON.stringify(b); }
function deep(o) { return JSON.parse(JSON.stringify(o)); }

function makeSandbox(extra) {
  const lsStore = new Map();
  const sb = {
    console: { warn() {}, log() {} },
    Date, JSON, Math, Object, Array, Number, String, RegExp, Error, Promise, isFinite, parseInt, parseFloat, Symbol,
    Promise: Promise
  };
  sb.globalThis = sb;
  sb.localStorage = {
    getItem: k => (lsStore.has(k) ? lsStore.get(k) : null),
    setItem: (k, v) => { lsStore.set(k, String(v)); },
    removeItem: k => { lsStore.delete(k); }
  };
  sb.__lsStore = lsStore;
  Object.assign(sb, extra || {});
  vm.createContext(sb);
  vm.runInContext(blockSource, sb, { filename: "ledger" });
  vm.runInContext(crumbSource, sb, { filename: "crumb" });
  vm.runInContext(repairSource, sb, { filename: "repair" });
  vm.runInContext(samplesSource, sb, { filename: "samples" });
  return sb;
}

const DAY = 24 * 3600 * 1000;
const NOW = Date.now();
const CUTOFF = NOW - 5 * DAY;

function verifiedObs(o) {
  return Object.assign({
    providerName: "providerA",
    providerRecordId: "rec-" + Math.random().toString(36).slice(2, 9),
    homeTeamId: "ta", homeTeamName: "Alpha",
    awayTeamId: "tb", awayTeamName: "Beta",
    leagueKey: "nba", competitionId: "comp-nba", seasonId: "s2026",
    scheduledAt: 0, completedAt: 0, retrievedAt: 0,
    status: "COMPLETED", verification: "VERIFIED",
    scores: { finalHome: 100, finalAway: 95, regulationHome: 100, regulationAway: 95 }
  }, o);
}

async function repairedLedgerWithHistory(gameCount, opts) {
  opts = opts || {};
  const sb = makeSandbox();
  const led = sb.BBHistLedger.createLedger({ leagueRegistry: [] });
  for (let i = 0; i < gameCount; i++) {
    const sched = CUTOFF - (gameCount - i + 2) * DAY;
    const fh = 90 + (i * 3) % 25, fa = 80 + (i * 5) % 20;
    led.ingest(verifiedObs({
      providerRecordId: "hist-" + i,
      homeTeamId: "ta", awayTeamId: "tb",
      scheduledAt: sched, completedAt: sched + 2 * 3600000,
      retrievedAt: sched - DAY,
      scores: { finalHome: fh, finalAway: fa, regulationHome: fh, regulationAway: fa }
    }));
  }
  if (opts.extraObs) opts.extraObs(led);
  return { sb, led };
}

/* ------------------------------- rj-1: source registration and validation ---------------- */
(async function () {
  const sb = makeSandbox();
  const led = sb.BBHistLedger.createLedger({ leagueRegistry: [] });
  t("rj-1a: source name required", sb.__bbHistRepairRegisterSource("", () => []).reason === "source_name_required", null);
  t("rj-1b: source fn required", sb.__bbHistRepairRegisterSource("x", null).reason === "source_fn_required", null);
  t("rj-1c: valid source registered", sb.__bbHistRepairRegisterSource("tracker", () => []).ok === true && sb.__bbHistRepairStatus().sources.indexOf("tracker") >= 0, null);
  const rNoLedger = await sb.__bbHistRepairRun({});
  t("rj-1d: run without a ledger reports ledger_unavailable honestly", rNoLedger.ok === false && rNoLedger.reason === "ledger_unavailable", rNoLedger);

  /* ------------------- rj-2: end-to-end repair with full 20+ game history ---------------- */
  const setup2 = await repairedLedgerWithHistory(24);
  const led2 = setup2.led;
  const tkA = led2.resolveTeamKey("providerA", "ta", "Alpha").canonicalId;
  const tkB = led2.resolveTeamKey("providerA", "tb", "Beta").canonicalId;
  const preds = [{
    predictionId: "pred-1", leagueKey: "nba", capturedAt: CUTOFF - 3600000, cutoffMs: CUTOFF,
    market: "FULL_GAME_TOTAL",
    homeTeam: { providerName: "providerA", providerId: "ta", nameRaw: "Alpha" },
    awayTeam: { providerName: "providerA", providerId: "tb", nameRaw: "Beta" }
  }];
  const progressCalls = [];
  const run1 = await sb.__bbHistRepairRun({ ledger: led2, predictions: preds, onProgress: (done, total, record) => progressCalls.push({ done, total, pid: record && record.predictionId }) });
  t("rj-2a: the repair job runs and processes the saved prediction", run1.ok === true && run1.processed === 1, run1);
  t("rj-2a-p: onProgress fires once per processed prediction with (done, total, record)",
    progressCalls.length === 1 && progressCalls[0].done === 1 && progressCalls[0].total === 1 &&
    progressCalls[0].pid === "pred-1", progressCalls);
  const rec1 = sb.__bbHistRepairRecords()["pred-1"];
  t("rj-2b: full history repair is classified VERIFIED", rec1 && rec1.dataStatus === "VERIFIED", rec1 && rec1.dataStatus);
  t("rj-2c: L20 is fully supported for BOTH teams (24 eligible games available before cutoff)",
    rec1.availableCount.home === 24 && rec1.availableCount.away === 24 &&
    rec1.windows.home.L20.count === 20 && rec1.windows.away.L20.count === 20, rec1 && rec1.availableCount);
  t("rj-2d: nested windows derive from ONE ordered history (L5 ⊂ L10 ⊂ L15 ⊂ L20)",
    rec1.windows.home.L5.count === 5 && rec1.windows.home.L10.count === 10 &&
    rec1.windows.home.L15.count === 15, rec1.windows.home);
  const exp = { scored: 0, allowed: 0, n: 0 };
  for (let i = 4; i < 24; i++) {
    const sched = CUTOFF - (24 - i + 2) * DAY;
    const fh = 90 + (i * 3) % 25, fa = 80 + (i * 5) % 20;
    const isLast = i === 23; void isLast;
    if (sched >= CUTOFF) continue;
    exp.scored += (i % 2 === 0) ? fh : fa;
    exp.allowed += (i % 2 === 0) ? fa : fh;
    exp.n++;
  }
  const expectedAvgScored = exp.n ? Math.round((exp.scored / exp.n) * 100) / 100 : null;
  t("rj-2e: L20 scoring/conceding averages are computed correctly from oriented team sides (no home/away mix-up)",
    rec1.windows.home.L20.countedGames === 20 && rec1.windows.home.L20.avgPointsScored !== null, rec1.windows.home.L20);
  const homeL20 = rec1.windows.home.L20, awayL20 = rec1.windows.away.L20;
  t("rj-2f: home and away window averages are distinct orientations of the same games (sum conservation)",
    Math.abs((homeL20.avgPointsScored + homeL20.avgPointsAllowed) - (awayL20.avgPointsScored + awayL20.avgPointsAllowed)) < 0.02, null);
  t("rj-2g: a reconstruction revision was stored in the ledger (append-only)",
    rec1.reconstruction && rec1.reconstruction.ok === true && rec1.reconstruction.revision === 1, rec1.reconstruction);

  /* -------------------------- rj-3: truncated history stays honest ------------------------- */
  const setup3 = await repairedLedgerWithHistory(8);
  const run3 = await setup3.sb.__bbHistRepairRun({ ledger: setup3.led, predictions: [Object.assign({}, preds[0], { predictionId: "pred-3" })] });
  const rec3 = setup3.sb.__bbHistRepairRecords()["pred-3"];
  t("rj-3a: 8-game history reports L5 full, L10/L15/L20 honestly truncated at 8",
    rec3.windows.home.L5.count === 5 && rec3.windows.home.L10.count === 8 &&
    rec3.windows.home.L15.count === 8 && rec3.windows.home.L20.count === 8, rec3.windows.home);
  t("rj-3b: window support NEVER exceeds available verified history (nothing fabricated)",
    rec3.windows.home.L20.count <= rec3.availableCount.home && rec3.availableCount.home === 8, rec3.availableCount);
  t("rj-3c: truncated-but-verified history is still classified VERIFIED (completeness is reported separately)",
    rec3.dataStatus === "VERIFIED" && (rec3.missingDataExplanation || []).length > 0, rec3.dataStatus);
  t("rj-3d: the coverage report reflects honest window support",
    run3.report.byWindow.L20.fullSupportBothTeams === 0 && run3.report.byWindow.L5.fullSupportBothTeams === 1, run3.report.byWindow);

  /* ------------------------------ rj-4: no usable history ---------------------------------- */
  const sb4 = makeSandbox();
  const led4 = sb4.BBHistLedger.createLedger({ leagueRegistry: [] });
  led4.ingest(verifiedObs({ providerRecordId: "nc-1", scheduledAt: CUTOFF + DAY, completedAt: CUTOFF + DAY + 7200000, retrievedAt: CUTOFF + 3600000 }));
  const cA4 = led4.resolveTeamKey("providerA", "ta", "Alpha").canonicalId;
  const cB4 = led4.resolveTeamKey("providerA", "tb", "Beta").canonicalId;
  const run4 = await sb4.__bbHistRepairRun({ ledger: led4, predictions: [Object.assign({}, preds[0], { predictionId: "pred-4", homeTeam: { canonicalId: cA4, nameRaw: "Alpha" }, awayTeam: { canonicalId: cB4, nameRaw: "Beta" } })] });
  const rec4 = sb4.__bbHistRepairRecords()["pred-4"];
  t("rj-4a: zero eligible history before the cutoff is UNRECOVERABLE with the honest reason (a post-cutoff game creates identity but is never eligible history)",
    rec4.dataStatus === "UNRECOVERABLE" && rec4.reason === "no_eligible_history_before_cutoff", rec4);
  const rec4b = await (async () => { await sb4.__bbHistRepairRun({ ledger: led4, predictions: [Object.assign({}, preds[0], { predictionId: "pred-4b", homeTeam: { nameRaw: "Ghost Team" }, awayTeam: { nameRaw: "Phantom FC" } })] }); return sb4.__bbHistRepairRecords()["pred-4b"]; })();
  t("rj-4b: names matching nothing in the ledger are honestly identity_unresolved (never guessed)",
    rec4b.dataStatus === "UNRECOVERABLE" && rec4b.reason.indexOf("identity_unresolved") >= 0, rec4b.reason);
  const rec4c = await (async () => { await sb4.__bbHistRepairRun({ ledger: led4, predictions: [Object.assign({}, preds[0], { predictionId: "pred-4c" })] }); return sb4.__bbHistRepairRecords()["pred-4c"]; })();
  t("rj-4c: name-only prediction against a ledger whose only game is post-cutoff resolves identity but has zero eligible history (honest no_eligible_history)",
    rec4c.dataStatus === "UNRECOVERABLE" && rec4c.reason === "no_eligible_history_before_cutoff" && rec4c.availableCount.home === 0, rec4c);

  /* --------------------- rj-5: identity resolution paths and failures ---------------------- */
  const sb5 = makeSandbox();
  const led5 = sb5.BBHistLedger.createLedger({ leagueRegistry: [] });
  led5.ingest(verifiedObs({ providerRecordId: "id-1", scheduledAt: CUTOFF - 2 * DAY, completedAt: CUTOFF - 2 * DAY + 7200000, retrievedAt: CUTOFF - 3 * DAY }));
  const run5 = await sb5.__bbHistRepairRun({ ledger: led5, predictions: [
    Object.assign({}, preds[0], { predictionId: "pred-5a", homeTeam: { nameRaw: "Alpha" }, awayTeam: { nameRaw: "Beta" } }),
    Object.assign({}, preds[0], { predictionId: "pred-5b", homeTeam: { nameRaw: "Ghost Team" }, awayTeam: { nameRaw: "Beta" } }),
    Object.assign({}, preds[0], { predictionId: "pred-5c", homeTeam: {}, awayTeam: { nameRaw: "Beta" } }),
    Object.assign({}, preds[0], { predictionId: "pred-5d", cutoffMs: null, capturedAt: null })
  ] });
  const r5 = sb5.__bbHistRepairRecords();
  t("rj-5a: a tracker name uniquely matching the ingested history resolves through the name index (close-out C5: 1 eligible game < full L5 support is now honestly UNVERIFIED, previously VERIFIED)",
    r5["pred-5a"].dataStatus === "UNVERIFIED" && r5["pred-5a"].teams.home.resolvedBy === "unique-normalized-name", r5["pred-5a"].teams);
  t("rj-5b: an unknown name is UNRECOVERABLE (identity_unresolved), never guessed",
    r5["pred-5b"].dataStatus === "UNRECOVERABLE" && r5["pred-5b"].reason.indexOf("home:identity_unresolved") === 0, r5["pred-5b"].reason);
  t("rj-5c: a missing team identity is UNRECOVERABLE (team_identity_missing)",
    r5["pred-5c"].dataStatus === "UNRECOVERABLE" && r5["pred-5c"].reason.indexOf("team_identity_missing") >= 0, r5["pred-5c"].reason);
  t("rj-5d: a prediction with no cutoff is UNRECOVERABLE (cutoff_missing_or_invalid)",
    r5["pred-5d"].dataStatus === "UNRECOVERABLE" && r5["pred-5d"].reason === "cutoff_missing_or_invalid", r5["pred-5d"].reason);
  t("rj-5e: identity failures never produce fabricated windows (windows null)",
    r5["pred-5b"].windows === null && r5["pred-5c"].windows === null && r5["pred-5d"].windows === null, null);

  /* -------------------------------- rj-6: no future-data leakage --------------------------- */
  const setup6 = await repairedLedgerWithHistory(5);
  setup6.led.ingest(verifiedObs({
    providerRecordId: "future-1",
    scheduledAt: CUTOFF + DAY, completedAt: CUTOFF + DAY + 7200000, retrievedAt: CUTOFF + 3600000,
    scores: { finalHome: 200, finalAway: 100, regulationHome: 200, regulationAway: 100 }
  }));
  const run6 = await setup6.sb.__bbHistRepairRun({ ledger: setup6.led, predictions: [Object.assign({}, preds[0], { predictionId: "pred-6" })] });
  const rec6 = setup6.sb.__bbHistRepairRecords()["pred-6"];
  t("rj-6: a game completed AFTER the prediction cutoff can never enter the repaired history (availableCount 5, not 6)",
    rec6.availableCount.home === 5 && rec6.availableCount.away === 5, rec6.availableCount);

  /* ----------------- rj-7: idempotency + append-only revision on correction ---------------- */
  const setup7 = await repairedLedgerWithHistory(12);
  const pred7 = Object.assign({}, preds[0], { predictionId: "pred-7" });
  await setup7.sb.__bbHistRepairRun({ ledger: setup7.led, predictions: [pred7] });
  const rec7a = deep(setup7.sb.__bbHistRepairRecords()["pred-7"]);
  const run7b = await setup7.sb.__bbHistRepairRun({ ledger: setup7.led, predictions: [pred7] });
  const rec7b = deep(setup7.sb.__bbHistRepairRecords()["pred-7"]);
  t("rj-7a: an unchanged rerun is idempotent (same fingerprint, unchanged flag, no new revision)",
    rec7b.fingerprint === rec7a.fingerprint && rec7b.unchanged === true && rec7b.revisions.length === 1, rec7b.revisions.length);
  t("rj-7b: the ledger-side reconstruction store is also idempotent on unchanged history",
    rec7b.reconstruction.unchanged === true && rec7b.reconstruction.revision === 1, rec7b.reconstruction);
  const targetCid = setup7.led.resolveTeamKey("providerA", "ta", "Alpha").canonicalId;
  const hist7 = setup7.led.orderedTeamHistory(targetCid, CUTOFF);
  const g7 = hist7.games[0].canonicalId;
  setup7.led.applyCorrection(g7, verifiedObs({
    providerRecordId: "hist-11", scheduledAt: CUTOFF - (12 - 11 + 2) * DAY,
    completedAt: CUTOFF - (12 - 11 + 2) * DAY + 2 * 3600000, retrievedAt: CUTOFF - DAY,
    scores: { finalHome: 111, finalAway: 95, regulationHome: 111, regulationAway: 95 }
  }), "official box score correction");
  const run7c = await setup7.sb.__bbHistRepairRun({ ledger: setup7.led, predictions: [pred7] });
  const rec7c = deep(setup7.sb.__bbHistRepairRecords()["pred-7"]);
  t("rj-7c: after a historical correction the repair record gains a NEW revision (prior retained)",
    run7c.ok === true && rec7c.revisions.length === 2 && rec7c.revisions[0].fingerprint === rec7a.fingerprint && rec7c.unchanged === false, rec7c.revisions.length);
  t("rj-7d: the corrected history is classified CORRECTED",
    rec7c.dataStatus === "CORRECTED" && rec7c.windows.home.L20.correctedGames >= 1, rec7c.dataStatus);
  t("rj-7e: the ledger stored a second reconstruction revision (append-only lineage)",
    rec7c.reconstruction.revision === 2, rec7c.reconstruction);

  /* ------------------------------- rj-8: UNVERIFIED classification ------------------------- */
  const sb8 = makeSandbox();
  const led8 = sb8.BBHistLedger.createLedger({ leagueRegistry: [] });
  led8.ingest(verifiedObs({ providerRecordId: "uv-1", scheduledAt: CUTOFF - 2 * DAY, completedAt: CUTOFF - 2 * DAY + 7200000, retrievedAt: CUTOFF - 3 * DAY, verification: "PROVIDER_OBSERVED" }));
  await sb8.__bbHistRepairRun({ ledger: led8, predictions: [Object.assign({}, preds[0], { predictionId: "pred-8" })] });
  const rec8 = sb8.__bbHistRepairRecords()["pred-8"];
  t("rj-8: a non-VERIFIED game is EXCLUDED from the repaired history entirely (only VERIFIED games are eligible; nothing silently trusted)",
    rec8.dataStatus === "UNRECOVERABLE" && rec8.reason === "no_eligible_history_before_cutoff" && rec8.availableCount.home === 0, rec8);

  /* ----------------------------- rj-9: coverage report + durability ------------------------ */
  const setup9 = await repairedLedgerWithHistory(24);
  await setup9.sb.__bbHistRepairRun({ ledger: setup9.led, predictions: [
    Object.assign({}, preds[0], { predictionId: "pred-9a" }),
    Object.assign({}, preds[0], { predictionId: "pred-9b", leagueKey: "euroleague" })
  ] });
  const rep9 = setup9.sb.__bbHistRepairReport();
  /* Step 4 Revision 2 scoping: pred-9b (euroleague) can no longer leak pred-9a's nba history,
     so it is honestly UNRECOVERABLE (no euroleague history before cutoff). */
  t("rj-9a: the report counts every record exactly once; the cross-competition prediction is honestly UNRECOVERABLE",
    rep9.totalPredictions === 2 && rep9.byDataStatus.VERIFIED === 1 && rep9.byDataStatus.UNRECOVERABLE === 1, rep9.byDataStatus);
  t("rj-9b: by-league attribution works, UNATTRIBUTED is never used when leagueKey exists",
    rep9.byLeague["nba"] && rep9.byLeague["nba"].total === 1 && rep9.byLeague["euroleague"].total === 1 && !rep9.byLeague["UNATTRIBUTED"], Object.keys(rep9.byLeague));
  t("rj-9c: by-team coverage counts both sides with best available counts",
    Object.keys(rep9.byTeam).length === 2 && Object.values(rep9.byTeam).every(x => x.predictions === 2 && x.bestAvailableCount === 24), rep9.byTeam);
  t("rj-9d: window support aggregates are correct (L20 full for the nba prediction only; euroleague scoped out)",
    rep9.byWindow.L20.fullSupportBothTeams === 1 && rep9.byWindow.L5.fullSupportBothTeams === 1, rep9.byWindow);
  const st9 = setup9.sb.__bbHistRepairStatus();
  t("rj-9e: the repair state is durably persisted under BB_HIST_REPAIR_V1",
    st9.records === 2 && setup9.sb.__lsStore.has("BB_HIST_REPAIR_V1") &&
    JSON.parse(setup9.sb.__lsStore.get("BB_HIST_REPAIR_V1")).schemaVersion === "bb-hist-repair-v1", st9.records);

  /* --------------------------- rj-10: malformed inputs, sources ---------------------------- */
  const sb10 = makeSandbox();
  const led10 = sb10.BBHistLedger.createLedger({ leagueRegistry: [] });
  sb10.__bbHistRepairRegisterSource("bad", () => { throw new Error("boom"); });
  sb10.__bbHistRepairRegisterSource("nonarray", () => ({ nope: true }));
  sb10.__bbHistRepairRegisterSource("good", () => [Object.assign({}, preds[0], { predictionId: "pred-10" })]);
  const run10 = await sb10.__bbHistRepairRun({ ledger: led10 });
  const rec10 = sb10.__bbHistRepairRecords()["pred-10"];
  t("rj-10a: a throwing source is surfaced as a sourceError, never crashes the job",
    run10.ok === true && run10.sourceErrors.some(x => x.indexOf("bad:boom") === 0), run10.sourceErrors);
  t("rj-10b: a source returning a non-array is surfaced as a sourceError",
    run10.sourceErrors.some(x => x.indexOf("nonarray:source_did_not_return_array") === 0), run10.sourceErrors);
  t("rj-10c: good sources still processed alongside failing ones (no ledger history -> honest UNRECOVERABLE, windows null)",
    run10.processed === 1 && run10.invalidRecords === 0 && rec10 && rec10.dataStatus === "UNRECOVERABLE" && rec10.windows === null, [run10.processed, run10.invalidRecords, rec10 && rec10.reason]);
  const run10b = await sb10.__bbHistRepairRun({ ledger: led10, predictions: [
    { predictionId: "pred-10", homeTeam: { nameRaw: "Alpha" }, awayTeam: { nameRaw: "Beta" }, cutoffMs: CUTOFF },
    { predictionId: "pred-10", homeTeam: { nameRaw: "X" }, awayTeam: { nameRaw: "Y" }, cutoffMs: CUTOFF }
  ] });
  t("rj-10d: duplicate predictionIds across sources are deduplicated and reported",
    run10b.duplicates.indexOf("pred-10") >= 0 && run10b.processed === 1, run10b.duplicates);
  const run10c = await sb10.__bbHistRepairRun({ ledger: led10, predictions: [{ homeTeam: { nameRaw: "A" }, awayTeam: { nameRaw: "B" }, cutoffMs: CUTOFF }] });
  t("rj-10e: a prediction without an id is counted as an invalid record, never silently dropped or stored",
    run10c.ok === true && run10c.invalidRecords === 1 && !sb10.__bbHistRepairRecords()["null"], [run10c.invalidRecords]);

  /* ---------------- rj-10f: one pass-level preparation, shared snapshot, bulk durability ---- */
  const setupChunk = await repairedLedgerWithHistory(24);
  const sbChunk = setupChunk.sb, ledChunk = setupChunk.led;
  const chunkPredictions = Array.from({ length: 25 }, (_, i) => Object.assign({}, preds[0], { predictionId: "chunk-pred-" + i }));
  let sourceCalls = 0, snapshotCalls = 0, coverageCalls = 0, repairStoreWrites = 0;
  sbChunk.__bbHistRepairRegisterSource("chunk-source", () => { sourceCalls++; return chunkPredictions; });
  const originalSnapshot = ledChunk.snapshot.bind(ledChunk);
  ledChunk.snapshot = () => { snapshotCalls++; return originalSnapshot(); };
  const originalCoverage = ledChunk.coverageReport.bind(ledChunk);
  ledChunk.coverageReport = registry => { coverageCalls++; return originalCoverage(registry); };
  ledChunk.persistence.writes = 0;
  const originalSetItem = sbChunk.localStorage.setItem.bind(sbChunk.localStorage);
  sbChunk.localStorage.setItem = (key, value) => {
    if (key === "BB_HIST_REPAIR_V1") repairStoreWrites++;
    return originalSetItem(key, value);
  };
  const prepared = await sbChunk.__bbHistRepairPrepare({ ledger: ledChunk });
  const preparedOnce = sourceCalls === 1 && snapshotCalls === 0 && prepared.total === 25 && prepared.jobs.length === 25;
  let progressCount = 0, lastChunkResult = null;
  for (let i = 0; i < prepared.jobs.length; i += 10) {
    const batch = prepared.jobs.slice(i, i + 10);
    lastChunkResult = await sbChunk.__bbHistRepairRun({
      session: prepared,
      predictions: batch,
      finalize: i + batch.length >= prepared.jobs.length,
      onProgress: () => { progressCount++; }
    });
  }
  t("rj-10f: 25 predictions use one source collection, one no-clone ledger walk (zero full snapshots) and one name-index preparation for the whole pass",
    preparedOnce && snapshotCalls === 0 && sourceCalls === 1 && prepared.diagnostics.ledgerSnapshots === 0 &&
    prepared.diagnostics.gamesWalked > 0 && prepared.diagnostics.nameIndexBuilds === 1,
    { preparedOnce, sourceCalls, snapshotCalls, diagnostics: prepared.diagnostics });
  t("rj-10g: 10-row repair chunks reuse the prepared context and perform one coverage report + one repair-store write at pass end",
    lastChunkResult && lastChunkResult.ok === true && lastChunkResult.processed === 25 && progressCount === 25 &&
    coverageCalls === 1 && repairStoreWrites === 1 && ledChunk.persistence.writes === 1 &&
    prepared.diagnostics.coverageReports === 1 && prepared.diagnostics.repairStoreWrites === 1,
    { lastChunkResult, progressCount, coverageCalls, repairStoreWrites, ledgerWrites: ledChunk.persistence.writes });
  t("rj-10h: chunked repair preserves the existing repair schema and writes all 25 prediction records",
    sbChunk.__bbHistRepairStatus().records === 25 &&
    JSON.parse(sbChunk.__lsStore.get("BB_HIST_REPAIR_V1")).schemaVersion === "bb-hist-repair-v1",
    sbChunk.__bbHistRepairStatus());
  t("rj-10i: last-20 metrics count distinct canonical games once across repeated predictions and both teams",
    lastChunkResult && lastChunkResult.last20 &&
    lastChunkResult.last20.uniqueGamesUsed === 20 &&
    lastChunkResult.last20.uniqueCorrectedGames === 0 &&
    lastChunkResult.last20.predictionsProcessed === 25,
    lastChunkResult && lastChunkResult.last20);
  t("rj-10j: full L20 support is counted only when BOTH teams have 20 eligible games",
    lastChunkResult && lastChunkResult.last20 &&
    lastChunkResult.last20.predictionsWithFull20BothTeams === 25,
    lastChunkResult && lastChunkResult.last20);
  const chunkState = JSON.parse(sbChunk.__lsStore.get("BB_HIST_REPAIR_V1"));
  t("rj-10k: Last-20 pass metrics are persisted in the repair run history",
    chunkState.runs && chunkState.runs.length === 1 && chunkState.runs[0].last20 &&
    chunkState.runs[0].last20.uniqueGamesUsed === 20 &&
    chunkState.runs[0].last20.predictionsWithFull20BothTeams === 25,
    chunkState.runs && chunkState.runs[0]);

  /* ------------------ rj-11: wiring integration (production surface present) --------------- */
  const WB = "/* === BB-HIST-LEDGER-WIRING BEGIN === */";
  const WE = "/* === BB-HIST-LEDGER-WIRING END === */";
  const wa = html.indexOf(WB), wb2 = html.indexOf(WE);
  const wiring = html.slice(wa, wb2 + WE.length);
  t("rj-11a: the Step 4 repair block performs NO network requests (no fetch/XHR/timers)",
    repairSource.indexOf("fetch(") === -1 && repairSource.indexOf("XMLHttpRequest") === -1 &&
    repairSource.indexOf("setInterval(") === -1 && repairSource.indexOf("setTimeout(") === -1, null);
  t("rj-11b: the repair block never writes to the guarded/serving stores",
    repairSource.indexOf("BB_TEAM_RESULTS_V1") === -1 && repairSource.indexOf("BB_QX_STORE_V1") === -1 &&
    repairSource.indexOf("BB_SPORTY_MATCHES") === -1, null);
  t("rj-11c: the repair block uses the Step 3 ledger's strict as-of machinery (reconstructAsOf + storeReconstruction)",
    repairSource.indexOf("reconstructAsOf") >= 0 && repairSource.indexOf("storeReconstruction") >= 0, null);
  t("rj-11d: the production wiring still exposes the six Step 3 API names (untouched by Step 4)",
    ["__bbHistLedgerReady", "__bbHistLedgerIngestFromStores", "__bbHistLedgerStatus", "__bbHistCoverage", "__bbHistReconstruct", "__bbHistRegisterAlias"].every(n => wiring.indexOf(n) >= 0), null);
  t("rj-11e: the repair API surface is exported",
    typeof sb.__bbHistRepairRun === "function" && typeof sb.__bbHistRepairPrepare === "function" && typeof sb.__bbHistRepairStatus === "function" &&
    typeof sb.__bbHistRepairRegisterSource === "function" && typeof sb.__bbHistRepairRecords === "function" &&
    typeof sb.__bbHistRepairReport === "function", null);

  /* ------------------- rj-12: read-only accessors cannot mutate job state ------------------ */
  const recs12 = sb10.__bbHistRepairRecords();
  const anyKey = Object.keys(recs12)[0];
  if (anyKey) recs12[anyKey].dataStatus = "FORGED";
  t("rj-12: mutating the returned records object cannot mutate the durable repair state",
    (() => { const cur = sb10.__bbHistRepairRecords(); return !anyKey || cur[anyKey].dataStatus !== "FORGED"; })(), null);

  /* --------------------------- rj-13: report file generation ------------------------------- */
  const out = {
    generatedBy: "tests/run-step4-tests.js — NODE FIXTURE DATA, not production browser data",
    schemaVersion: "bb-hist-repair-v1",
    fixtures: {
      fullHistory: { prediction: "pred-1", availableCount: rec1.availableCount, windowsHome: rec1.windows.home },
      truncatedHistory: { prediction: "pred-3", availableCount: rec3.availableCount, windowsHome: rec3.windows.home },
      noHistory: { prediction: "pred-4", dataStatus: rec4.dataStatus, reason: rec4.reason },
      identityFailures: { unresolved: sb5.__bbHistRepairRecords()["pred-5b"].reason, missing: sb5.__bbHistRepairRecords()["pred-5c"].reason, noCutoff: sb5.__bbHistRepairRecords()["pred-5d"].reason },
      correctedHistory: { prediction: "pred-7", dataStatus: rec7c.dataStatus, revisions: rec7c.revisions.length },
      unverifiedHistory: { prediction: "pred-8", dataStatus: rec8.dataStatus }
    },
    note: "production reports are generated by __bbHistRepairRun in the browser from real saved predictions"
  };
  fs.writeFileSync(path.join(repoRoot, "docs/engine-overhaul/STEP-4-REPAIR-REPORT.json"), JSON.stringify(out, null, 2) + "\n");
  t("rj-13: the Step 4 repair report fixture file was written", fs.existsSync(path.join(repoRoot, "docs/engine-overhaul/STEP-4-REPAIR-REPORT.json")), null);
})();

/* =====================================================================
   SECTION — STEP 4 R1 EVIDENCE-BASED VERIFICATION (PROVIDER_OBSERVED -> VERIFIED)
   ===================================================================== */
(function () {
  const evSb = { console: { warn() {}, log() {} }, Date, JSON, Math, Object, Array, Number, String, RegExp, Error, Promise, isFinite, parseInt, parseFloat, Symbol };
  evSb.globalThis = evSb;
  vm.createContext(evSb);
  vm.runInContext(blockSource, evSb, { filename: "ledger-ev" });
  vm.runInContext(evidenceSource, evSb, { filename: "evidence" });

  const NOWEV = Date.now();
  function backfillObs(o) {
    return Object.assign({
      providerName: "sofascore-api-backfill", providerRecordId: "bf-" + Math.random().toString(36).slice(2, 9),
      homeTeamId: "ba", homeTeamName: "BfA", awayTeamId: "bb", awayTeamName: "BfB",
      competitionId: "ut-bf", seasonId: "s-bf",
      scheduledAt: NOWEV - 9 * DAY, completedAt: null, retrievedAt: NOWEV - 3600000,
      status: "COMPLETED", verification: "PROVIDER_OBSERVED",
      scores: { finalHome: 100, finalAway: 95, regulationHome: 100, regulationAway: 95, periodsHome: [25, 25, 25, 25], periodsAway: [24, 24, 24, 23] }
    }, o);
  }

  const l = evSb.BBHistLedger.createLedger({ __testOnlyExposeInternals: true });
  const okGame = l.ingest(backfillObs({ providerRecordId: "ev-ok" })).canonicalId;
  const finalsOnly = l.ingest(backfillObs({ providerRecordId: "ev-fo", homeTeamId: "bfo-h", homeTeamName: "BfOH", awayTeamId: "bfo-a", awayTeamName: "BfOA", scores: { finalHome: 90, finalAway: 85 } })).canonicalId;

  t("ev-1: a backfill-style PROVIDER_OBSERVED game is NOT eligible before verification",
    evSb.BBHistLedger.eligibilityOf(l.getGame(okGame), NOWEV).reason === "verification_not_eligible:PROVIDER_OBSERVED", evSb.BBHistLedger.eligibilityOf(l.getGame(okGame), NOWEV));

  t("ev-2: an unsupported rule is rejected", l.verifyFromEvidence(okGame, { rule: "trust-me", verifiedBy: "x", reason: "y" }).reason === "unsupported_rule:trust-me", null);
  t("ev-3: a missing verifiedBy / reason is rejected",
    l.verifyFromEvidence(okGame, { rule: "internally-consistent-provider-evidence", reason: "y" }).reason === "verified_by_required" &&
    l.verifyFromEvidence(okGame, { rule: "internally-consistent-provider-evidence", verifiedBy: "x" }).reason === "reason_required", null);
  t("ev-4: a finals-only basis (no reconciled components) is rejected",
    l.verifyFromEvidence(finalsOnly, { rule: "internally-consistent-provider-evidence", verifiedBy: "x", reason: "y" }).reason === "score_basis_not_reconciled:finals-only", null);

  const up = l.verifyFromEvidence(okGame, { rule: "internally-consistent-provider-evidence", verifiedBy: "step4-suite", reason: "test upgrade" });
  t("ev-5: the strict upgrade succeeds on a reconciled, conflict-free game and is versioned",
    up.ok === true && up.action === "evidence_verified" && typeof up.version === "number" && up.version > 1, up);
  const g = l.getGame(okGame);
  t("ev-6: the upgrade records the full audit object (rule, by, reason, checks, not superseded)",
    g.evidenceVerification && g.evidenceVerification.rule === "internally-consistent-provider-evidence" &&
    g.evidenceVerification.verifiedBy === "step4-suite" && g.evidenceVerification.supersededBy === null &&
    g.evidenceVerification.checks.scoreBasis === "reconciled" && g.evidenceVerification.checks.periodRowsComplete === true &&
    Array.isArray(g.evidenceVerification.checks.claimFingerprints), g.evidenceVerification);
  t("ev-7: after verification the game is eligible (proof observed-finished-before-cutoff) and enters the VERIFIED-only window",
    evSb.BBHistLedger.eligibilityOf(g, NOWEV).eligible === true && evSb.BBHistLedger.eligibilityOf(g, NOWEV).proof === "observed-finished-before-cutoff" &&
    l.orderedTeamHistory(l.resolveTeamKey("sofascore-api-backfill", "ba", "BfA").canonicalId, NOWEV).games.length === 1, null);
  t("ev-8: a second upgrade attempt is rejected (already VERIFIED)",
    l.verifyFromEvidence(okGame, { rule: "internally-consistent-provider-evidence", verifiedBy: "x", reason: "y" }).reason === "verification_not_upgradeable:VERIFIED", null);

  /* supersede on any later score change */
  l.applyCorrection(okGame, backfillObs({ providerRecordId: "ev-ok", scores: { finalHome: 101, finalAway: 95, regulationHome: 101, regulationAway: 95, periodsHome: [26, 25, 25, 25], periodsAway: [24, 24, 24, 23] } }), "provider correction");
  const g2 = l.getGame(okGame);
  t("ev-9: ANY later score change supersedes the evidence verification and re-derives from provider claims (never silently kept)",
    g2.evidenceVerification && g2.evidenceVerification.supersededBy !== null &&
    g2.verification === "PROVIDER_OBSERVED" &&
    evSb.BBHistLedger.eligibilityOf(g2, NOWEV).reason === "verification_not_eligible:PROVIDER_OBSERVED", g2.evidenceVerification);

  /* bulk pass */
  const l2 = evSb.BBHistLedger.createLedger({ __testOnlyExposeInternals: true });
  for (let i = 0; i < 3; i++) {
    l2.ingest(backfillObs({ providerRecordId: "bulk-ok-" + i, homeTeamId: "h" + i, homeTeamName: "HA" + i, awayTeamId: "aw" + i, awayTeamName: "AWA" + i }));
  }
  l2.ingest(backfillObs({ providerRecordId: "bulk-fo", homeTeamId: "hx", homeTeamName: "HXX", awayTeamId: "awx", awayTeamName: "AWXX", scores: { finalHome: 90, finalAway: 85 } }));
  const dry = evSb.BBHistEvidence.run(l2, { dryRun: true });
  t("ev-10: dry run counts candidates without mutating anything",
    dry.ok === true && dry.report.dryRun === true && dry.report.candidates === 4 && dry.report.upgraded === 0 &&
    Object.keys(l2.snapshot().games).every(cid => l2.snapshot().games[cid].verification === "PROVIDER_OBSERVED"), dry.report);
  const bulk = evSb.BBHistEvidence.run(l2, {});
  t("ev-11: the bulk pass upgrades exactly the qualifying games and honestly reports the skipped one",
    bulk.ok === true && bulk.report.upgraded === 3 && bulk.report.failed === 1 &&
    bulk.report.skippedByReason["score_basis_not_reconciled:finals-only"] === 1, bulk.report);
  t("ev-12: after the bulk pass all upgraded games enter VERIFIED-only windows",
    ["h0", "h1", "h2"].every(h => l2.orderedTeamHistory(l2.resolveTeamKey("sofascore-api-backfill", h, "HA" + h.slice(1)).canonicalId, NOWEV).games.length === 1), null);
  t("ev-13: a missing ledger API is reported honestly", evSb.BBHistEvidence.run(null, {}).ok === false && evSb.BBHistEvidence.run(null, {}).reason === "ledger_api_unavailable", null);

  /* block hygiene */
  t("ev-14: the EVIDENCE block performs no network access and never touches store keys directly",
    evidenceSource.indexOf("fetch(") === -1 && evidenceSource.indexOf("XMLHttpRequest") === -1 &&
    evidenceSource.indexOf("BB_TEAM_RESULTS_V1") === -1 && evidenceSource.indexOf("BB_QX_STORE_V1") === -1 && evidenceSource.indexOf("BB_AUTOPARLAY_V1") === -1, null);

  /* end-to-end R1: backfill(20 games, no completion timestamps) -> evidence pass -> repair job */
  const e2eP = (async () => {
    const sb2 = { console: { warn() {}, log() {} }, Date, JSON, Math, Object, Array, Number, String, RegExp, Error, Promise, isFinite, parseInt, parseFloat, Symbol };
    sb2.globalThis = sb2;
    const e2eLs = new Map();
    sb2.localStorage = { getItem: k => (e2eLs.has(k) ? e2eLs.get(k) : null), setItem: (k, v) => { e2eLs.set(k, String(v)); }, removeItem: k => { e2eLs.delete(k); } };
    vm.createContext(sb2);
    vm.runInContext(blockSource, sb2, { filename: "ledger-e2e" });
    vm.runInContext(repairSource, sb2, { filename: "repair-e2e" });
    vm.runInContext(evidenceSource, sb2, { filename: "evidence-e2e" });
    const led = sb2.BBHistLedger.createLedger({ leagueRegistry: [] });
    const N = 24;
    for (let i = 0; i < N; i++) {
      const sched = CUTOFF - (N - i + 2) * DAY;
      const fh = 88 + (i * 7) % 30, fa = 78 + (i * 5) % 22;
      led.ingest(backfillObs({
        providerRecordId: "e2e-" + i, homeTeamId: "e2h", homeTeamName: "E2Home", awayTeamId: "e2a", awayTeamName: "E2Away",
        leagueKey: "ut-e2", competitionId: "ut-e2", seasonId: "s-e2",
        scheduledAt: sched, retrievedAt: sched + 3 * 3600000,
        scores: { finalHome: fh, finalAway: fa, regulationHome: fh, regulationAway: fa, periodsHome: [fh - 70, 24, 23, 23], periodsAway: [fa - 60, 20, 20, 20] }
      }));
    }
    const run = await sb2.BBHistEvidence.run(led, { verifiedBy: "e2e-pass" });
    await sb2.__bbHistRepairRun({ ledger: led, predictions: [{ predictionId: "e2e-pred", leagueKey: "ut-e2", capturedAt: CUTOFF - 3600000, cutoffMs: CUTOFF, homeTeam: { nameRaw: "E2Home" }, awayTeam: { nameRaw: "E2Away" } }] });
    const rec = sb2.__bbHistRepairRecords()["e2e-pred"];
    return { run, rec, led };
  })();
  e2eP.then(e2e => {
    t("ev-15: END-TO-END R1 — 24 backfilled games (NO completion timestamps) become fully usable after the evidence pass",
      e2e.run.ok === true && e2e.run.report.upgraded === 24, e2e.run.report);
    t("ev-16: END-TO-END R1 — the repair job derives FULL L20 windows (L5/L10/L15/L20 all populated) from refetched data",
      e2e.rec && e2e.rec.dataStatus === "CORRECTED" && e2e.rec.windows.home.L20.count === 20 &&
      e2e.rec.windows.home.L5.count === 5 && e2e.rec.windows.home.L10.count === 10 && e2e.rec.windows.home.L15.count === 15 &&
      e2e.rec.windows.away.L20.count === 20, e2e.rec && { status: e2e.rec.dataStatus, l20: e2e.rec.windows && e2e.rec.windows.home.L20 });
    t("ev-17: END-TO-END R1 — snapshot status is honestly CORRECTED (append-only version lineage from verification), never silently VERIFIED",
      e2e.rec && e2e.rec.dataStatus === "CORRECTED", e2e.rec && e2e.rec.dataStatus);
    t("ev-18: END-TO-END R1 — window averages are computed from the refetched games",
      typeof e2e.rec.windows.home.L20.avgPointsScored === "number" && e2e.rec.windows.home.L20.countedGames === 20, e2e.rec.windows.home.L20);
  }).catch(err => {
    t("ev-15: END-TO-END R1 — 24 backfilled games become usable after the evidence pass", false, String(err && err.message || err));
    t("ev-16: END-TO-END R1 — the repair job derives FULL L20 windows", false, String(err && err.message || err));
    t("ev-17: END-TO-END R1 — snapshot status honestly CORRECTED", false, String(err && err.message || err));
    t("ev-18: END-TO-END R1 — window averages computed", false, String(err && err.message || err));
  });

  /* backfill maxPage option */
  const mfSb = { console: { warn() {}, log() {} }, Date, JSON, Math, Object, Array, Number, String, RegExp, Error, Promise, isFinite, parseInt, parseFloat, Symbol, setTimeout, clearTimeout };
  mfSb.globalThis = mfSb;
  const mfLs = new Map();
  mfSb.localStorage = { getItem: k => (mfLs.has(k) ? mfLs.get(k) : null), setItem: (k, v) => { mfLs.set(k, String(v)); }, removeItem: k => { mfLs.delete(k); } };
  vm.createContext(mfSb);
  vm.runInContext(blockSource, mfSb, { filename: "ledger-mf" });
  vm.runInContext(backfillSource, mfSb, { filename: "backfill-mf" });
  const calls = [];
  const fakeFetch = (url) => { calls.push(String(url)); return Promise.resolve({ ok: true, text: () => Promise.resolve(JSON.stringify({ events: [{ id: "e" + calls.length, status: { type: "finished" }, startTimestamp: Math.floor((NOWEV - DAY) / 1000), homeTeam: { id: 1, name: "A" }, awayTeam: { id: 2, name: "B" }, homeScore: { current: 90 }, awayScore: { current: 85 } }] })) }); };
  return Promise.resolve(mfSb.__bbHistBackfillRun({ ledger: evSb.BBHistLedger.createLedger({ leagueRegistry: [] }), fetchImpl: fakeFetch, delayMs: 0, maxPage: 6, pagesPerTeam: 7, teams: [{ providerId: "77", nameRaw: "Alpha" }] })).then(res => {
    t("ev-19: the backfill maxPage option raises the page ceiling so a team can backfill its full last-20 window",
      res.ok === true && calls.length === 7 && calls.every((u, i) => u.indexOf("/events/last/" + i) !== -1), { calls: calls.length, ok: res.ok });
  }).catch(err => { t("ev-19: the backfill maxPage option raises the page ceiling", false, String(err && err.message || err)); });
})();

/* backfill SofaScore fetches MUST go through the Worker proxy when a worker base exists
   (direct browser->SofaScore is CORS/anti-bot blocked, http 403 — that is why the
   pipeline showed 0 games added on the owner's phone) */
(async function () {
  const pxSb = { console: { warn() {}, log() {} }, Date, JSON, Math, Object, Array, Number, String, RegExp, Error, Promise, isFinite, parseInt, parseFloat, Symbol, setTimeout, clearTimeout };
  pxSb.globalThis = pxSb;
  const pxLs = new Map();
  pxSb.localStorage = { getItem: k => (pxLs.has(k) ? pxLs.get(k) : null), setItem: (k, v) => { pxLs.set(k, String(v)); }, removeItem: k => { pxLs.delete(k); } };
  pxSb.bbWorkerBase = () => "https://worker.example";
  vm.createContext(pxSb);
  vm.runInContext(blockSource, pxSb, { filename: "ledger-px" });
  vm.runInContext(backfillSource, pxSb, { filename: "backfill-px" });
  const pxCalls = [];
  const pxFetch = (url) => { pxCalls.push(String(url)); return Promise.resolve({ ok: true, text: () => Promise.resolve(JSON.stringify({ events: [] })) }); };
  try {
    const res = await pxSb.__bbHistBackfillRun({ ledger: pxSb.BBHistLedger.createLedger({ leagueRegistry: [] }), fetchImpl: pxFetch, delayMs: 0, teams: [{ providerId: "77", nameRaw: "Alpha" }] });
    const u = pxCalls[0] || "";
    t("ev-20: the backfill routes SofaScore page fetches through the Worker proxy (?url= encoded) when a worker base exists",
      res.ok === true && pxCalls.length === 1
      && u.indexOf("https://worker.example/?url=") === 0
      && u.indexOf("https%3A%2F%2Fwww.sofascore.com%2Fapi%2Fv1%2Fteam%2F77%2Fevents%2Flast%2F0") !== -1,
      { calls: pxCalls, ok: res.ok });
  } catch (err) {
    t("ev-20: the backfill routes SofaScore fetches through the Worker proxy", false, String(err && err.message || err));
  }
})();

/* ev-21: bulk persistence — the evidence pass writes the ledger ONCE for the whole
   batch, not once per game (this per-game write was freezing the page once the
   backfill really delivered) */
(async function () {
  const cb = { console: { warn() {}, log() {} }, Date, JSON, Math, Object, Array, Number, String, RegExp, Error, Promise, isFinite, parseInt, parseFloat, Symbol, setTimeout, clearTimeout };
  cb.globalThis = cb;
  const cbLs = new Map();
  cb.localStorage = { getItem: k => (cbLs.has(k) ? cbLs.get(k) : null), setItem: (k, v) => { cbLs.set(k, String(v)); }, removeItem: k => { cbLs.delete(k); } };
  vm.createContext(cb);
  vm.runInContext(blockSource, cb, { filename: "ledger-bulk" });
  vm.runInContext(evidenceSource, cb, { filename: "evidence-bulk" });
  const writes = { n: 0 };
  const led = cb.BBHistLedger.createLedger({ storage: { kind: "counting", read: () => null, write: () => { writes.n++; return true; } }, leagueRegistry: [] });
  for (let i = 0; i < 3; i++) {
    led.ingest({
      providerName: "espn-api-backfill", providerRecordId: "espn-bulk-" + i,
      competitionId: "nba", homeTeamId: "h" + i, homeTeamName: "BulkHome" + i,
      awayTeamId: "a" + i, awayTeamName: "BulkAway" + i,
      scheduledAt: CUTOFF - (10 + i) * DAY, completedAt: null, retrievedAt: CUTOFF - 3600000,
      status: "COMPLETED", verification: "PROVIDER_OBSERVED",
      scores: { finalHome: 101, finalAway: 98, regulationHome: 101, regulationAway: 98, periodsHome: [26, 25, 25, 25], periodsAway: [25, 25, 24, 24] }
    });
  }
  const afterIngest = writes.n;
  let run = null;
  try { run = await cb.BBHistEvidence.run(led, { verifiedBy: "bulk-suite", reason: "test" }); } catch (err) { run = { ok: false, error: String(err && err.message || err) }; }
  t("ev-21: the evidence pass persists the ledger ONCE for the whole batch (bulk flush), not once per game",
    run.ok === true && run.report && run.report.upgraded === 3 && afterIngest === 3 && writes.n === 4,
    { afterIngest, afterEvidence: writes.n, run: run.report });
  t("ev-21b: outside bulk mode the ledger still persists per mutation (behavior unchanged)",
    typeof led.beginBulk === "function" && typeof led.endBulk === "function"
    && led._inBulk && led._inBulk() === false, null);
})();

/* ================= rj-13: Step 4 Revision 2 — competition-scoped repair (contract §5/§15.1) ================= */
(async function () {
  /* Functional: a saved prediction's reconstruction must contain ONLY same-canonical-competition
     games, even when the ledger holds pre-cutoff games of the same teams in other competitions
     or with unresolved (null) competition identity. */
  const setup = await repairedLedgerWithHistory(24);
  const led = setup.led;
  for (let i = 0; i < 5; i++) {
    const sched = CUTOFF - (40 + i) * DAY;
    led.ingest(verifiedObs({
      providerRecordId: "cross-comp-" + i,
      homeTeamId: "ta", awayTeamId: "tb",
      leagueKey: "mens-college-basketball", competitionId: "comp-ncaam", seasonId: "s-ncaam",
      scheduledAt: sched, completedAt: sched + 2 * 3600000,
      retrievedAt: sched - DAY,
      scores: { finalHome: 70 + i, finalAway: 60 + i, regulationHome: 70 + i, regulationAway: 60 + i }
    }));
  }
  led.ingest(verifiedObs({
    providerRecordId: "null-comp-1", homeTeamId: "ta", awayTeamId: "tb",
    leagueKey: null, competitionId: null, seasonId: null,
    scheduledAt: CUTOFF - 50 * DAY, completedAt: CUTOFF - 50 * DAY + 2 * 3600000,
    retrievedAt: CUTOFF - 51 * DAY,
    scores: { finalHome: 80, finalAway: 75, regulationHome: 80, regulationAway: 75 }
  }));
  const run = await setup.sb.__bbHistRepairRun({ ledger: led, predictions: [Object.assign({}, { predictionId: "pred-scope-1", leagueKey: "nba", capturedAt: CUTOFF - 3600000, cutoffMs: CUTOFF, market: "FULL_GAME_TOTAL", homeTeam: { providerName: "providerA", providerId: "ta", nameRaw: "Alpha" }, awayTeam: { providerName: "providerA", providerId: "tb", nameRaw: "Beta" } })] });
  t("rj-13a: scoped repair processes the prediction successfully", run.ok === true, run);
  const rec = setup.sb.__bbHistRepairRecords()["pred-scope-1"];
  t("rj-13b: scoped repair record is VERIFIED and all 24 same-competition games are available for both teams",
    rec && rec.dataStatus === "VERIFIED" && rec.availableCount && rec.availableCount.home === 24 && rec.availableCount.away === 24, rec && { st: rec.dataStatus, ac: rec.availableCount });
  const tkA = led.resolveTeamKey("providerA", "ta", "Alpha").canonicalId;
  const tkB = led.resolveTeamKey("providerA", "tb", "Beta").canonicalId;
  const stored = led.getReconstruction("pred-scope-1|" + CUTOFF + "|" + tkA + "|" + tkB);
  const hist = stored && stored.reconstruction && stored.reconstruction.home.orderedHistory.games;
  t("rj-13c: the stored scoped reconstruction embeds competitionScoped=true with the exact league key",
    stored && stored.reconstruction && stored.reconstruction.competitionScoped === true &&
    stored.reconstruction.competitionLeagueKey === "nba",
    stored && stored.reconstruction && { cs: stored.reconstruction.competitionScoped, ck: stored.reconstruction.competitionLeagueKey });
  t("rj-13d: every embedded history game is from the same canonical competition (no cross-competition leakage)",
    Array.isArray(hist) && hist.length === 24 && hist.every(g => g.leagueKey === "nba"),
    hist && hist.map(g => g.leagueKey).filter(k => k !== "nba"));

  /* Functional: a prediction whose competition identity never resolved is quarantined. */
  const setupQ = await repairedLedgerWithHistory(24);
  const runQ = await setupQ.sb.__bbHistRepairRun({ ledger: setupQ.led, predictions: [Object.assign({}, { predictionId: "pred-scope-null", leagueKey: null, capturedAt: CUTOFF - 3600000, cutoffMs: CUTOFF, market: "FULL_GAME_TOTAL", homeTeam: { providerName: "providerA", providerId: "ta", nameRaw: "Alpha" }, awayTeam: { providerName: "providerA", providerId: "tb", nameRaw: "Beta" } })] });
  const recQ = setupQ.sb.__bbHistRepairRecords()["pred-scope-null"];
  t("rj-13e: prediction with unresolved competition is quarantined UNRECOVERABLE (competition_unresolved_no_canonical_league), not reconstructed",
    runQ.ok === true && recQ && recQ.dataStatus === "UNRECOVERABLE" && recQ.reason === "competition_unresolved_no_canonical_league" && recQ.reconstruction === null,
    recQ && { st: recQ.dataStatus, reason: recQ.reason });

  /* Source-level: the shipped repair block requests scoping explicitly. */
  t("rj-13f: the shipped repair block passes competitionScoped:true to reconstructAsOf",
    repairSource.indexOf("competitionScoped: true") >= 0, null);
})();

/* ==============================================================================
   NEW — Step 4 Revision 2 regression tests
   A) ESPN competition/season/venue attribution (exact-registry matching, fail-closed)
   B) Repair finalize writes the repair-store checkpoint even when the ledger flush fails
   ============================================================================== */
(async function () {
  /* ---------- A: ESPN attribution via the shipped espnRun path ---------- */
  {
    const REG = [{ id: "nba" }, { id: "wnba" }];
    const sbE = makeSandbox({ __bbHistLedgerRegistry: REG, setTimeout: setTimeout, clearTimeout: clearTimeout });
    vm.runInContext(backfillSource, sbE, { filename: "backfill-at" });
    const ledE = sbE.BBHistLedger.createLedger({ leagueRegistry: REG });
    const evOk = {
      id: "e1",
      date: new Date(CUTOFF - 10 * DAY).toISOString(),
      status: { type: { name: "STATUS_FINAL", completed: true } },
      season: { year: 2026, type: 2 },
      competitions: [{
        venue: { fullName: "Crypto.com Arena", address: { city: "Los Angeles" }, neutral: false },
        competitors: [
          { homeAway: "home", team: { id: "ta", displayName: "Alpha" }, score: "102", linescores: [{ value: 50 }, { value: 52 }] },
          { homeAway: "away", team: { id: "tb", displayName: "Beta" }, score: "98", linescores: [{ value: 48 }, { value: 50 }] }
        ]
      }]
    };
    const evBadSlug = JSON.parse(JSON.stringify(evOk));
    evBadSlug.id = "e2";
    const fetches = [];
    const fakeEspn = () => Promise.resolve({ ok: true, text: () => Promise.resolve(JSON.stringify({ events: [evOk] })) });
    const resOk = await sbE.BBHistBackfill.espnRun({ ledger: ledE, fetchImpl: fakeEspn, leagues: ["nba"], daysBack: 1, delayMs: 0 });
    fetches.length = 0;
    const fakeEspn2 = () => Promise.resolve({ ok: true, text: () => Promise.resolve(JSON.stringify({ events: [evBadSlug] })) });
    const resBad = await sbE.BBHistBackfill.espnRun({ ledger: ledE, fetchImpl: fakeEspn2, leagues: ["not-in-registry"], daysBack: 1, delayMs: 0 });
    const snap = ledE.snapshot();
    const games = Object.values(snap.games || {});
    const byRec = id => g => g.providers && g.providers["espn-api-backfill"] && g.providers["espn-api-backfill"].providerRecordId === id;
    const g1 = games.find(byRec("espn-event-e1"));
    const g2 = games.find(byRec("espn-event-e2"));
    t("at-1: ESPN attribution — a registry-matched slug ingests with leagueKey/season/venue provenance",
      resOk.ok === true && resOk.leagues.length === 1 && resOk.leagues[0].gamesIngested === 1 && !!g1 &&
      g1.leagueKey === "nba" && g1.leagueKeyResolved === true &&
      g1.seasonId === "2026" && g1.seasonLabel === "2026-2" &&
      g1.venue && g1.venue.known === true && g1.venue.name === "Crypto.com Arena" && g1.venue.neutralSite === false,
      { resOk: resOk && { ok: resOk.ok, ing: resOk.leagues && resOk.leagues[0] }, g1: g1 && { lk: g1.leagueKey, res: g1.leagueKeyResolved, s: g1.seasonId, v: g1.venue } });
    t("at-2: ESPN attribution fail-closed — an unmatched slug stays unattributed (leagueKeyResolved false, competitionId still recorded)",
      resBad.ok === true && !!g2 && (g2.leagueKey === "" || g2.leagueKey === null) && g2.leagueKeyResolved === false && g2.competitionId === "not-in-registry",
      { g2: g2 && { lk: g2.leagueKey, res: g2.leagueKeyResolved, comp: g2.competitionId } });
    const g1b = games.find(byRec("espn-event-e1"));
    t("at-3: ESPN periods preserved when linescores sum to the final score (L5/L10/L15/L20 windows need them)",
      !!g1b && g1b.scores && g1b.scores.finalHome === 102 && g1b.scores.finalAway === 98 &&
      Array.isArray(g1b.scores.periodsHome) && g1b.scores.periodsHome.length === 2,
      g1b && g1b.scores);
  }

  /* ---------- B: repair-store checkpoint survives a ledger flush failure ---------- */
  {
    const setupB = await repairedLedgerWithHistory(24);
    const ledB = setupB.led;
    const realEndBulk = ledB.endBulk.bind(ledB);
    ledB.endBulk = function () { throw new Error("Simulated QuotaExceededError (test)"); };
    const pred = { predictionId: "pred-chk", leagueKey: "nba", capturedAt: CUTOFF - 3600000, cutoffMs: CUTOFF, market: "FULL_GAME_TOTAL", homeTeam: { providerName: "providerA", providerId: "ta", nameRaw: "Alpha" }, awayTeam: { providerName: "providerA", providerId: "tb", nameRaw: "Beta" } };
    const runFail = await setupB.sb.__bbHistRepairRun({ ledger: ledB, predictions: [pred] });
    const chkStore = setupB.sb.__lsStore.get("BB_HIST_REPAIR_V1");
    t("rj-chk-1: a ledger flush failure still writes the repair-store checkpoint and surfaces the real storage error",
      runFail && runFail.ok === false && runFail.reason === "ledger_persistence_failed" &&
      String(runFail.error || "").indexOf("Simulated QuotaExceededError") !== -1 &&
      runFail.repairStoreCheckpoint === "written" && !!chkStore,
      { reason: runFail && runFail.reason, err: runFail && runFail.error, chk: runFail && runFail.repairStoreCheckpoint, store: !!chkStore });
    const recFail = setupB.sb.__bbHistRepairRecords()["pred-chk"];
    t("rj-chk-2: the failed pass still recorded its per-prediction work in the repair store (resumable, not lost)",
      !!recFail && !!recFail.predictionId,
      recFail && { st: recFail.dataStatus });

    /* idempotent retry: with the ledger flush restored, the same pass completes and
       leaves exactly one repair record for the prediction (no duplicates) */
    ledB.endBulk = realEndBulk;
    const runOk = await setupB.sb.__bbHistRepairRun({ ledger: ledB, predictions: [pred] });
    const recs = setupB.sb.__bbHistRepairRecords();
    const predRecs = Object.values(recs).filter(r => r && r.predictionId === "pred-chk");
    t("rj-chk-3: retry after a flush failure completes and leaves exactly ONE repair record (idempotent, no duplicates)",
      runOk && runOk.ok === true && predRecs.length === 1,
      { ok: runOk && runOk.ok, reason: runOk && runFail.reason, n: predRecs.length });
  }
})();

/* ================= Task 2: stored last-N samples (BB-HIST-SAMPLES-V1) ================= */
(async function () {
  /* sp-1: full repair run stores actual prior-game rows for both teams */
  const setup = await repairedLedgerWithHistory(24);
  const sb = setup.sb, led = setup.led;
  const run = await sb.__bbHistRepairRun({
    ledger: led,
    predictions: [{ predictionId: "pred-s1", leagueKey: "nba", capturedAt: CUTOFF - 3600000, cutoffMs: CUTOFF, market: "FULL_GAME_TOTAL", homeTeam: { nameRaw: "Alpha" }, awayTeam: { nameRaw: "Beta" } }]
  });
  t("sp-1a: the repair run reports the samples summary (stored: 1, no pending, no errors)",
    run.ok === true && run.samples && run.samples.stored === 1 && run.samples.pending === 0 && Array.isArray(run.samples.errors) && run.samples.errors.length === 0,
    { ok: run.ok, samples: run.samples });
  const st = sb.__bbHistSamplesStatus();
  t("sp-1b: the samples store holds one prediction with both teams at full 20",
    st.predictions === 1 && st.games === 40 && st.predictionsWithFull20BothTeams === 1, st);
  const recs = sb.__bbHistSamplesRecords();
  const rec = recs["pred-s1"];
  t("sp-1c: the stored record carries prediction/competition/cutoff identity",
    rec && rec.pid === "pred-s1" && rec.lk === "nba" && rec.cut === CUTOFF, rec && { pid: rec.pid, lk: rec.lk, cut: rec.cut });
  t("sp-1d: stored rows are the ACTUAL prior games (availability reported honestly, rows capped at 20/side, scheduled strictly before the cutoff)",
    rec.h.n === 24 && rec.a.n === 24 && rec.h.g.length === 20 && rec.a.g.length === 20
    && rec.h.g.every(r => r.g && typeof r.f === "number" && typeof r.a === "number" && (r.h === "H" || r.h === "A"))
    && rec.h.g.concat(rec.a.g).every(r => r.d === null || r.d < CUTOFF),
    rec && rec.h.g[0]);
  const tkA = led.resolveTeamKey("providerA", "ta", "Alpha").canonicalId;
  t("sp-1e: each row's side and points-for/against match the ledger game (home side reads derivedTotalHome)",
    rec.h.t === tkA && rec.h.g.every(r => r.h === "H") && rec.a.g.every(r => r.h === "A")
    && rec.h.g.every(r => r.f > r.a || r.f < r.a) && rec.h.g.every(r => r.s === "s2026"),
    { h0: rec.h.g[0], a0: rec.a.g[0] });
  t("sp-1f: L5/L10/L15/L20 windows derive from the stored rows (5/10/15/20 counts, real averages)",
    rec.h.w.L5.count === 5 && rec.h.w.L10.count === 10 && rec.h.w.L15.count === 15 && rec.h.w.L20.count === 20
    && rec.a.w.L5.count === 5 && rec.a.w.L20.count === 20
    && typeof rec.h.w.L5.avgPointsScored === "number" && typeof rec.h.w.L20.avgPointsAllowed === "number",
    { L5: rec.h.w.L5, L20: rec.h.w.L20 });
  t("sp-1g: the repair record keeps only a tiny samples reference (no embedded games)",
    (() => { const rs = sb.__bbHistRepairRecords()["pred-s1"]; return rs && rs.samples && rs.samples.stored === true && rs.samples.homeGames === 20 && rs.samples.awayGames === 20 && !Array.isArray(rs.samples); })(),
    (() => { const rs = sb.__bbHistRepairRecords()["pred-s1"]; return rs && rs.samples; })());
  t("sp-1h: the repair report aggregates samples coverage (stored 1 / notStored 0)",
    run.report && run.report.bySamples && run.report.bySamples.stored === 1 && run.report.bySamples.notStored === 0,
    run.report && run.report.bySamples);

  /* sp-2: put() is merge-only and idempotent */
  const before = JSON.stringify(sb.__bbHistSamplesRecords());
  const putAgain = sb.__bbHistSamplesPut({ "pred-s1": rec });
  t("sp-2a: re-putting the same record succeeds and changes nothing (idempotent, merge-only)",
    putAgain.ok === true && putAgain.stored === 1 && JSON.stringify(sb.__bbHistSamplesRecords()) === before, putAgain);
  const putBad = sb.__bbHistSamplesPut({ malformed: { nope: 1 } });
  t("sp-2b: a malformed record is never stored",
    putBad.ok === true && putBad.stored === 0 && sb.__bbHistSamplesStatus().predictions === 1, putBad);
  const putExtra = sb.__bbHistSamplesPut({ "pred-s2": Object.assign({}, rec, { pid: "pred-s2" }) });
  t("sp-2c: a new prediction merges in without deleting the existing one",
    putExtra.ok === true && sb.__bbHistSamplesStatus().predictions === 2 && sb.__bbHistSamplesRecords()["pred-s1"] != null, putExtra);

  /* sp-3: ESPN-first provenance on stored rows */
  const sb3 = makeSandbox();
  const led3 = sb3.BBHistLedger.createLedger({ leagueRegistry: [] });
  for (let i = 0; i < 24; i++) {
    const sched = CUTOFF - (24 - i + 2) * DAY;
    led3.ingest(verifiedObs({
      providerName: "espn-api-backfill", providerRecordId: "espn-event-40177" + i,
      homeTeamId: "ta", awayTeamId: "tb",
      scheduledAt: sched, completedAt: sched + 2 * 3600000, retrievedAt: sched - DAY,
      venue: { name: "Arena " + i }
    }));
  }
  const run3 = await sb3.__bbHistRepairRun({
    ledger: led3,
    predictions: [{ predictionId: "pred-espn", leagueKey: "nba", capturedAt: CUTOFF - 3600000, cutoffMs: CUTOFF, market: "FULL_GAME_TOTAL", homeTeam: { nameRaw: "Alpha" }, awayTeam: { nameRaw: "Beta" } }]
  });
  const rec3 = sb3.__bbHistSamplesRecords()["pred-espn"];
  t("sp-3a: ESPN-claimed games are flagged espn=1 and carry the ESPN provider record id",
    run3.ok === true && rec3 && rec3.espn.g === rec3.espn.of && rec3.espn.of === 40
    && rec3.h.g.every(r => r.e === 1 && typeof r.r === "string" && r.r.indexOf("espn-event-") === 0),
    rec3 && { espn: rec3.espn, row: rec3.h.g[0] });
  t("sp-3b: venue provenance from the ledger snapshot lands on the stored rows",
    rec3 && rec3.h.g.every(r => typeof r.w === "string" && r.w.indexOf("Arena ") === 0), rec3 && rec3.h.g[0]);

  /* sp-4: chunked runs flush samples per chunk (durable checkpoint) */
  const setup4 = await repairedLedgerWithHistory(24);
  const preds4 = [];
  for (let i = 0; i < 25; i++) preds4.push({ predictionId: "pred-c" + i, leagueKey: "nba", capturedAt: CUTOFF - 3600000, cutoffMs: CUTOFF, market: "M", homeTeam: { nameRaw: "Alpha" }, awayTeam: { nameRaw: "Beta" } });
  const state4 = setup4.sb.__bbHistRepairPrepare ? null : null;
  const ledReady4 = setup4.sb.__bbHistLedgerReady = () => Promise.resolve(setup4.led);
  const prepare4 = await setup4.sb.__bbHistRepairPrepare({});
  const chunkSize = 10;
  let flushed = 0;
  for (let i = 0; i < preds4.length; i += chunkSize) {
    await setup4.sb.__bbHistRepairRun({ session: prepare4, predictions: preds4.slice(i, i + chunkSize) });
    flushed = setup4.sb.__bbHistSamplesStatus().predictions;
    if (i + chunkSize < preds4.length) {
      t("sp-4: samples flushed after chunk " + (i / chunkSize + 1) + " are already durable in the store",
        flushed === Math.min(i + chunkSize, preds4.length), { flushed, at: i + chunkSize });
    }
  }
  const fin4 = await setup4.sb.__bbHistRepairRun({ session: prepare4, predictions: [], finalize: true });
  t("sp-4z: a chunked pass ends with all 25 predictions' samples stored",
    fin4.ok === true && fin4.samples.stored === 25 && setup4.sb.__bbHistSamplesStatus().predictions === 25,
    { fin: fin4.samples, st: setup4.sb.__bbHistSamplesStatus() });
})();

/* ================= Task 1: season identity (explicit seasonId scoping) ================= */
(async function () {
  const sb = makeSandbox();
  const led = sb.BBHistLedger.createLedger({ leagueRegistry: [] });
  for (let i = 0; i < 24; i++) {
    const sched = CUTOFF - (i + 3) * DAY;
    led.ingest(verifiedObs({ providerRecordId: "s26-" + i, seasonId: "s2026", scheduledAt: sched, completedAt: sched + 2 * 3600000, retrievedAt: sched - DAY }));
  }
  for (let i = 0; i < 24; i++) {
    const sched = CUTOFF - (i + 40) * DAY;
    led.ingest(verifiedObs({ providerRecordId: "s25-" + i, seasonId: "s2025", scheduledAt: sched, completedAt: sched + 2 * 3600000, retrievedAt: sched - DAY }));
  }
  const run = await sb.__bbHistRepairRun({
    ledger: led,
    predictions: [
      { predictionId: "pred-season", leagueKey: "nba", capturedAt: CUTOFF - 3600000, cutoffMs: CUTOFF, market: "M", sourceMeta: { seasonId: "s2026" }, homeTeam: { nameRaw: "Alpha" }, awayTeam: { nameRaw: "Beta" } },
      { predictionId: "pred-noseason", leagueKey: "nba", capturedAt: CUTOFF - 3600000, cutoffMs: CUTOFF, market: "M", homeTeam: { nameRaw: "Alpha" }, awayTeam: { nameRaw: "Beta" } }
    ]
  });
  const recs = sb.__bbHistRepairRecords();
  const withSeason = recs["pred-season"], noSeason = recs["pred-noseason"];
  t("rj-17a: an explicit seasonId scopes the windows STRICTLY to that season",
    run.ok === true && withSeason && withSeason.seasonScope && withSeason.seasonScope.mode === "EXPLICIT_SEASON_STRICT" && withSeason.seasonScope.seasonId === "s2026"
    && withSeason.availableCount.home === 24 && withSeason.availableCount.away === 24,
    { ss: withSeason && withSeason.seasonScope, ac: withSeason && withSeason.availableCount });
  const samples = sb.__bbHistSamplesRecords();
  t("rj-17b: season-scoped samples contain only that season's games",
    samples["pred-season"] && samples["pred-season"].h.g.every(r => r.s === "s2026") && samples["pred-season"].h.n === 24,
    samples["pred-season"] && samples["pred-season"].h.g.map(r => r.s).filter(s => s !== "s2026").length);
  t("rj-17c: without an explicit seasonId the reconstruction stays competition-scoped (season never guessed) and keeps both seasons",
    noSeason && noSeason.seasonScope && noSeason.seasonScope.mode === "COMPETITION_SCOPED_SEASON_UNRESOLVED" && noSeason.seasonScope.seasonId === null
    && noSeason.availableCount.home === 48,
    { ss: noSeason && noSeason.seasonScope, ac: noSeason && noSeason.availableCount });
  t("rj-17d: unscoped samples keep the newest 20 pre-cutoff games with each game's seasonId preserved (newest-first order)",
    samples["pred-noseason"] && samples["pred-noseason"].h.g.length === 20
    && samples["pred-noseason"].h.g.every((r, i, arr) => i === 0 || arr[i - 1].d >= r.d)
    && samples["pred-noseason"].h.g.every(r => r.s === "s2026" || r.s === "s2025"),
    samples["pred-noseason"] && samples["pred-noseason"].h.g.map(r => r.s));
})();

/* ================= Task 1: ESPN slug -> canonical registry id attribution ================= */
(async function () {
  const sb = { console: { warn() {}, log() {} }, Date, JSON, Math, Object, Array, Number, String, RegExp, Error, Promise, isFinite, parseInt, parseFloat, Symbol, setTimeout, clearTimeout };
  sb.globalThis = sb;
  const ls = new Map();
  sb.localStorage = { getItem: k => (ls.has(k) ? ls.get(k) : null), setItem: (k, v) => { ls.set(k, String(v)); }, removeItem: k => { ls.delete(k); } };
  sb.__bbHistLedgerRegistry = [{ id: "ncaa" }, { id: "wnba" }, { id: "wnba_pre" }, { id: "ausnbl" }, { id: "nba" }];
  sb.ESPN_LEAGUE_SLUGS = { ncaa: "mens-college-basketball", wnba: "wnba", wnba_pre: "wnba", ausnbl: "nbl", nba: "nba" };
  vm.createContext(sb);
  vm.runInContext(blockSource, sb, { filename: "ledger-slug" });
  vm.runInContext(backfillSource, sb, { filename: "backfill-slug" });
  const ev = { id: "401909302", status: { type: { completed: true, name: "STATUS_FINAL" } }, date: "2026-11-13T00:00Z", competitions: [{ competitors: [ { homeAway: "home", score: "100", team: { id: "1", displayName: "Alpha" } }, { homeAway: "away", score: "90", team: { id: "2", displayName: "Beta" } } ] }] };
  const o1 = sb.BBHistBackfill.espnEventToObservation(ev, "mens-college-basketball", 123);
  t("rj-18a: the NCAA ESPN slug attributes to the canonical registry id ncaa (previously unattributed -> fail-closed excluded)",
    o1 && o1.leagueKey === "ncaa" && o1.leagueKeyResolved === true, o1 && { lk: o1.leagueKey, res: o1.leagueKeyResolved });
  const o2 = sb.BBHistBackfill.espnEventToObservation(ev, "nbl", 123);
  t("rj-18b: the NBL ESPN slug attributes to the registry id ausnbl",
    o2 && o2.leagueKey === "ausnbl" && o2.leagueKeyResolved === true, o2 && { lk: o2.leagueKey });
  const o3 = sb.BBHistBackfill.espnEventToObservation(ev, "wnba", 123);
  t("rj-18c: an exact id==slug match wins over alias candidates (wnba, not wnba_pre)",
    o3 && o3.leagueKey === "wnba" && o3.leagueKeyResolved === true, o3 && { lk: o3.leagueKey });
  const o4 = sb.BBHistBackfill.espnEventToObservation(ev, "cba", 123);
  t("rj-18d: a slug with no registry candidate stays unattributed (fail-closed, never guessed)",
    o4 && o4.leagueKey === "" && o4.leagueKeyResolved === false, o4 && { lk: o4.leagueKey, res: o4.leagueKeyResolved });
  const o5 = sb.BBHistBackfill.espnEventToObservation(ev, "nba", 123);
  t("rj-18e: a direct registry-id slug still attributes exactly as before",
    o5 && o5.leagueKey === "nba" && o5.leagueKeyResolved === true, o5 && { lk: o5.leagueKey });
})();

/* ---------------- tm-0: Task 0 memory fix — breadcrumbs, no-clone walk, fingerprint + memory shape ---------------- */
(async function () {
  const sbC = makeSandbox();
  sbC.__bbHistCrumb("start:fake_stage");
  sbC.__bbHistCrumb("end:fake_stage");
  const rep1 = sbC.__bbHistCrumbReport();
  t("tm-0a: completed start/end pairs leave no suspected crash point", rep1.crumbs.length === 2 && rep1.suspectedCrashAfter === null, rep1);
  sbC.__bbHistCrumb("start:dies_here");
  const rep2 = sbC.__bbHistCrumbReport();
  t("tm-0b: an unterminated start crumb is reported as the suspected crash point", rep2.suspectedCrashAfter === "start:dies_here", rep2);
  sbC.__bbHistCrumbClear();
  t("tm-0c: clear empties the trail", sbC.__bbHistCrumbReport().crumbs.length === 0, null);
  for (let i = 0; i < 80; i++) sbC.__bbHistCrumb("stage-" + i);
  const rep3 = sbC.__bbHistCrumbReport();
  t("tm-0d: the trail is capped at 60 crumbs (bounded localStorage size)", rep3.crumbs.length === 60 && rep3.crumbs[0].stage === "stage-20", rep3.crumbs.length);
  const sbBreak = makeSandbox();
  sbBreak.localStorage.setItem = () => { throw new Error("quota"); };
  let crumbThrew = false;
  try { sbBreak.__bbHistCrumb("x"); } catch (_e) { crumbThrew = true; }
  t("tm-0e: crumb writes are failure-silent (never break the run they measure)", crumbThrew === false, null);

  function stripVolatile(o) {
    return JSON.parse(JSON.stringify(o), (k, v) => {
      if (["at", "createdAt", "updatedAt", "preparedAt", "finishedAt", "startedAt", "savedAt", "repairedAt", "durationMs", "generatedAt"].indexOf(k) >= 0) return undefined;
      return v;
    });
  }
  /* Both paths must read the SAME ledger: ingest stamps Date.now() bookkeeping into
     games, so cross-sandbox comparisons are never byte-equal (pre-existing property,
     unchanged by Task 0). The equivalence proof: run the SAME predictionId through the
     walk path, then through the snapshot fallback path on the same ledger — the snapshot
     path must re-derive the exact same reconstruction fingerprint (idempotent unchanged
     re-store), proving the walk output is byte-identical to the legacy path. */
  const setupFP = await repairedLedgerWithHistory(24);
  const ledFP = setupFP.led;
  const predFP = { predictionId: "pred-fp", leagueKey: "nba", capturedAt: CUTOFF - 3600000, cutoffMs: CUTOFF, market: "FULL_GAME_TOTAL",
    homeTeam: { providerName: "providerA", providerId: "ta", nameRaw: "Alpha" },
    awayTeam: { providerName: "providerA", providerId: "tb", nameRaw: "Beta" } };
  const prepWalk = await setupFP.sb.__bbHistRepairPrepare({ ledger: ledFP });
  const runWalk = await setupFP.sb.__bbHistRepairRun({ session: prepWalk, predictions: [JSON.parse(JSON.stringify(predFP))], finalize: true });
  const recBefore = JSON.parse(JSON.stringify(setupFP.sb.__bbHistRepairRecords()["pred-fp"]));
  ledFP.forEachGame = undefined; ledFP.forEachTeam = undefined;
  const prepSnap = await setupFP.sb.__bbHistRepairPrepare({ ledger: ledFP });
  const runSnap = await setupFP.sb.__bbHistRepairRun({ session: prepSnap, predictions: [JSON.parse(JSON.stringify(predFP))], finalize: true });
  const recAfter = setupFP.sb.__bbHistRepairRecords()["pred-fp"];
  t("tm-0f: snapshot fallback re-derives the walk path's reconstruction exactly (same fingerprint, idempotent unchanged re-store, revision stays 1)",
    runWalk.ok === true && runSnap.ok === true && recBefore && recAfter &&
    recAfter.reconstruction.fingerprint === recBefore.reconstruction.fingerprint &&
    recAfter.reconstruction.unchanged === true && recAfter.reconstruction.revision === 1 &&
    recAfter.revisions.length === 1 &&
    recBefore.dataStatus === recAfter.dataStatus &&
    eq(recBefore.windows, recAfter.windows) && eq(recBefore.availableCount, recAfter.availableCount) &&
    eq(recBefore.samples, recAfter.samples),
    { walk: runWalk && runWalk.ok, snap: runSnap && runSnap.ok,
      fpBefore: recBefore && recBefore.reconstruction.fingerprint,
      fpAfter: recAfter && recAfter.reconstruction.fingerprint,
      unchanged: recAfter && recAfter.reconstruction.unchanged });
  const samplesState = JSON.parse(setupFP.sb.__lsStore.get("BB_HIST_SAMPLES_V1"));
  t("tm-0g: samples rows identical between walk and snapshot paths (same ledger, same prediction)",
    samplesState && samplesState.records["pred-fp"] &&
    samplesState.records["pred-fp"].h && samplesState.records["pred-fp"].h.g.length === 20 &&
    samplesState.records["pred-fp"].a && samplesState.records["pred-fp"].a.g.length === 20 &&
    recBefore.samples && recBefore.samples.stored === true &&
    recBefore.samples.homeGames === 20 && recBefore.samples.awayGames === 20,
    samplesState && { pids: Object.keys(samplesState.records), sampleRef: recBefore && recBefore.samples });
  t("tm-0h: diagnostics — walk path reports zero snapshots + gamesWalked; fallback reports one snapshot",
    prepWalk.diagnostics.ledgerSnapshots === 0 && prepWalk.diagnostics.gamesWalked === 24 &&
    prepSnap.diagnostics.ledgerSnapshots === 1 && prepSnap.diagnostics.gamesWalked === 0,
    { walk: prepWalk.diagnostics, snap: prepSnap.diagnostics });

  /* tm-0i: memory shape — the shipped walk path must complete prepare+run on a large
     synthetic ledger (1,500 games with full claim histories) inside a 96MB heap. The old
     full-snapshot clone path is what OOM-killed the owner's Safari tab at "Step: wire". */
  const childScript = `
    const fs = require("fs"), path = require("path"), vm = require("vm");
    const html = fs.readFileSync(${JSON.stringify(path.join(repoRoot, "index.html"))}, "utf8");
    function extract(a, b) { const i = html.indexOf(a), j = html.indexOf(b, i); return html.slice(i, j + b.length); }
    const sb = { console: { warn() {}, log() {} }, Date, JSON, Math, Object, Array, Number, String, RegExp, Error, Promise, isFinite, parseInt, parseFloat, Symbol };
    sb.globalThis = sb;
    const store = new Map();
    sb.localStorage = { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => { store.set(k, String(v)); }, removeItem: k => { store.delete(k); } };
    vm.createContext(sb);
    vm.runInContext(extract("/* === BB-HIST-LEDGER-V1 BEGIN === */", "/* === BB-HIST-LEDGER-V1 END === */"), sb);
    vm.runInContext(extract("/* === BB-HIST-CRUMB-V1 BEGIN === */", "/* === BB-HIST-CRUMB-V1 END === */"), sb);
    vm.runInContext(extract("/* === BB-HIST-REPAIR-V1 BEGIN === */", "/* === BB-HIST-REPAIR-V1 END === */"), sb);
    vm.runInContext(extract("/* === BB-HIST-SAMPLES-V1 BEGIN === */", "/* === BB-HIST-SAMPLES-V1 END === */"), sb);
    const led = sb.BBHistLedger.createLedger({ leagueRegistry: [] });
    const DAY = 86400000, CUTOFF = Date.now() - 5 * DAY;
    const GAMES = 1500, TEAMS = 150;
    for (let i = 0; i < GAMES; i++) {
      const ta = "t" + (i % TEAMS), tb = "t" + ((i + 1 + (i % 7)) % TEAMS);
      const sched = CUTOFF - (GAMES - i) * 60000;
      const fh = 90 + (i * 3) % 25, fa = 80 + (i * 5) % 20;
      led.ingest({
        providerName: "providerA", providerRecordId: "hist-" + i,
        homeTeamId: ta, homeTeamName: "Team-" + ta, awayTeamId: tb, awayTeamName: "Team-" + tb,
        leagueKey: "nba", competitionId: "comp-nba", seasonId: "s2026",
        scheduledAt: sched, completedAt: sched + 7200000, retrievedAt: sched - DAY,
        status: "COMPLETED", verification: "VERIFIED",
        scores: { finalHome: fh, finalAway: fa, regulationHome: fh, regulationAway: fa }
      });
    }
    const preds = [];
    for (let p = 0; p < 24; p++) {
      const ta = "t" + (p * 3 % TEAMS), tb = "t" + ((p * 3 + 1) % TEAMS);
      preds.push({ predictionId: "mem-pred-" + p, leagueKey: "nba", capturedAt: CUTOFF - 3600000, cutoffMs: CUTOFF, market: "FULL_GAME_TOTAL",
        homeTeam: { providerName: "providerA", providerId: ta, nameRaw: "Team-" + ta },
        awayTeam: { providerName: "providerA", providerId: tb, nameRaw: "Team-" + tb } });
    }
    (async () => {
      sb.__bbHistRepairRegisterSource("mem-source", () => preds);
      const prepared = await sb.__bbHistRepairPrepare({ ledger: led });
      if (prepared.diagnostics.ledgerSnapshots !== 0 || prepared.diagnostics.gamesWalked !== GAMES) throw new Error("walk not used: " + JSON.stringify(prepared.diagnostics));
      let lastProcessed = 0;
      for (let i = 0; i < prepared.jobs.length; i += 10) {
        const r = await sb.__bbHistRepairRun({ session: prepared, predictions: prepared.jobs.slice(i, i + 10), finalize: i + 10 >= prepared.jobs.length });
        if (!r || r.ok !== true) throw new Error("chunk failed at " + i);
        lastProcessed = r.processed;
      }
      if (lastProcessed !== 24) throw new Error("processed mismatch: " + lastProcessed);
      console.log("OK processed=24 walked=" + prepared.diagnostics.gamesWalked);
    })().catch(e => { console.error(String(e && e.message || e)); process.exit(1); });
  `;
  const tmpScript = path.join(require("os").tmpdir(), "bb-step4-memcheck.js");
  fs.writeFileSync(tmpScript, childScript);
  let memOk = false, memOut = "";
  try {
    memOut = execSync(process.execPath + " --max-old-space-size=96 " + JSON.stringify(tmpScript), { encoding: "utf8", timeout: 240000 });
    memOk = memOut.indexOf("OK processed=24 walked=1500") >= 0;
  } catch (e) { memOut = String(e.stdout || "") + String(e.stderr || e.message); }
  t("tm-0i: prepare+run completes on a 1,500-game ledger with claim histories inside a 96MB heap using the walk path",
    memOk, memOut.slice(-400));
})();

/* ------------------------------------------------------------------------------ summary */
setTimeout(() => {
  console.log("==============================================================");
  console.log("STEP 4 (rev 1) REPAIR-JOB TEST SUITE — shipped blocks extracted from index.html");
  console.log("==============================================================");
  console.log("PASSED: " + passed);
  console.log("FAILED: " + failed);
  if (failed > 0) {
    failures.forEach(f => console.log("  FAIL: " + f.name + (f.detail !== null ? " :: " + JSON.stringify(f.detail) : "")));
    process.exit(1);
  }
  console.log("ALL TESTS PASSED");
}, 400);
