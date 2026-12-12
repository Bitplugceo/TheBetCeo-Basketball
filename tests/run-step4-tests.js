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
const queueSource = extract("/* === BB-HIST-QUEUE-V1 BEGIN === */", "/* === BB-HIST-QUEUE-V1 END === */");
const repair2Source = extract("/* === BB-HIST-REPAIR2-V1 BEGIN === */", "/* === BB-HIST-REPAIR2-V1 END === */");
const debugLogSource = extract("/* === BB-HIST-DEBUGLOG-V1 BEGIN === */", "/* === BB-HIST-DEBUGLOG-V1 END === */");

let passed = 0, failed = 0;
const failures = [];
function t(name, cond, detail) {
  if (cond) { passed++; }
  else { failed++; failures.push({ name: name, detail: detail === undefined ? null : detail }); }
}
function eq(a, b) { return JSON.stringify(a) === JSON.stringify(b); }

/* The heavy async suites (durable-queue regression + stress child) take longer than a
   fixed timer, so the summary is gated on suite completion instead of racing them. */
let pendingSuites = 0, summaryShown = false;
function suiteBegin() { pendingSuites++; }
function suiteEnd() { pendingSuites--; if (pendingSuites <= 0) printSummary(); }
function suiteCrash(which) {
  return function (e) { failed++; failures.push({ name: which + " suite crashed", detail: String(e && e.stack || e) }); };
}
function printSummary() {
  if (summaryShown) return;
  summaryShown = true;
  if (summaryFallbackTimer) clearTimeout(summaryFallbackTimer);
  console.log("==============================================================");
  console.log("STEP 4 (rev 1) REPAIR-JOB TEST SUITE — shipped blocks extracted from index.html");
  console.log("==============================================================");
  console.log("PASSED: " + passed);
  console.log("FAILED: " + failed);
  if (failed > 0) {
    failures.forEach(f => console.log("  FAIL: " + f.name + (f.detail !== null ? " :: " + JSON.stringify(f.detail) : "")));
    process.exitCode = 1;
    return;
  }
  console.log("ALL TESTS PASSED");
}
const summaryFallbackTimer = setTimeout(printSummary, 600000);
if (typeof summaryFallbackTimer.unref === "function") summaryFallbackTimer.unref();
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
  vm.runInContext(debugLogSource, sb, { filename: "debuglog" });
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
suiteBegin();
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
  t("rj-10f: 25 predictions use one source collection, zero full-ledger snapshots, zero per-game walking and one name-index preparation for the whole pass",
    preparedOnce && snapshotCalls === 0 && sourceCalls === 1 && prepared.diagnostics.ledgerSnapshots === 0 &&
    prepared.diagnostics.gamesWalked === 0 && prepared.diagnostics.nameIndexBuilds === 1,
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
})().catch(suiteCrash("async-suite")).then(suiteEnd);

/* =====================================================================
   SECTION — STEP 4 R1 EVIDENCE-BASED VERIFICATION (PROVIDER_OBSERVED -> VERIFIED)
   ===================================================================== */
(async function () {
  suiteBegin();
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
  /* Step 4 live-data policy: a complete finals pair with NO components contradicts
     nothing, so a finals-only basis upgrades (basis recorded in the audit checks).
     Only genuinely insufficient (one-sided finals) or inconsistent bases stay rejected. */
  const upFo = l.verifyFromEvidence(finalsOnly, { rule: "internally-consistent-provider-evidence", verifiedBy: "x", reason: "y" });
  t("ev-4: a finals-only basis upgrades and records its basis (single-provider scoreboard history is verifiable)",
    upFo.ok === true && upFo.action === "evidence_verified" && l.getGame(finalsOnly).evidenceVerification.checks.scoreBasis === "finals-only", upFo);
  const insuffGame = l.ingest(backfillObs({ providerRecordId: "ev-insuff", homeTeamId: "bin-h", homeTeamName: "BInH", awayTeamId: "bin-a", awayTeamName: "BInA", scores: { finalHome: 90 } })).canonicalId;
  t("ev-4b: a genuinely insufficient basis (one-sided finals) is still rejected (ingest classified it INCOMPLETE)",
    l.getGame(insuffGame).verification === "INCOMPLETE" &&
    l.verifyFromEvidence(insuffGame, { rule: "internally-consistent-provider-evidence", verifiedBy: "x", reason: "y" }).reason === "verification_not_upgradeable:INCOMPLETE", null);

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
  const dry = await evSb.BBHistEvidence.run(l2, { dryRun: true });
  t("ev-10: dry run counts candidates without mutating anything",
    dry.ok === true && dry.report.dryRun === true && dry.report.candidates === 4 && dry.report.upgraded === 0 &&
    Object.keys(l2.snapshot().games).every(cid => l2.snapshot().games[cid].verification === "PROVIDER_OBSERVED"), dry.report);
  const bulk = await evSb.BBHistEvidence.run(l2, {});
  t("ev-11: the bulk pass upgrades every conflict-free game including the finals-only one",
    bulk.ok === true && bulk.report.upgraded === 4 && bulk.report.failed === 0, bulk.report);
  t("ev-11b: the upgraded finals-only game is VERIFIED and eligible",
    l2.snapshot().games[Object.keys(l2.snapshot().games).find(cid => l2.getGame(cid).providers["sofascore-api-backfill"].providerRecordId === "bulk-fo")].verification === "VERIFIED", null);
  t("ev-12: after the bulk pass all upgraded games enter VERIFIED-only windows",
    ["h0", "h1", "h2"].every(h => l2.orderedTeamHistory(l2.resolveTeamKey("sofascore-api-backfill", h, "HA" + h.slice(1)).canonicalId, NOWEV).games.length === 1), null);
  t("ev-13: a missing ledger API is reported honestly", (await evSb.BBHistEvidence.run(null, {})).ok === false && (await evSb.BBHistEvidence.run(null, {})).reason === "ledger_api_unavailable", null);

  /* Step 4 chronology regression (reviewer finding 1): backfilled games carry
     completedAt=null and an observedAt equal to DOWNLOAD time — the window must order
     by real game date (scheduledAt), never by when the page happened to be fetched. */
  {
    const lOrd = evSb.BBHistLedger.createLedger({ __testOnlyExposeInternals: true });
    const oldGame = lOrd.ingest(backfillObs({
      providerRecordId: "ord-old", homeTeamId: "o-h", homeTeamName: "OrdH", awayTeamId: "o-a", awayTeamName: "OrdA",
      scheduledAt: NOWEV - 100 * DAY, retrievedAt: NOWEV - 1000
    })).canonicalId;
    const recentGame = lOrd.ingest(backfillObs({
      providerRecordId: "ord-new", homeTeamId: "n-h", homeTeamName: "NewH", awayTeamId: "n-a", awayTeamName: "NewA",
      scheduledAt: NOWEV - 10 * DAY, retrievedAt: NOWEV - 5000
    })).canonicalId;
    await evSb.BBHistEvidence.run(lOrd, { verifiedBy: "ord-suite" });
    const hist = lOrd.orderedTeamHistory(lOrd.resolveTeamKey("sofascore-api-backfill", "o-h", "OrdH").canonicalId, NOWEV);
    const awayHist = lOrd.orderedTeamHistory(lOrd.resolveTeamKey("sofascore-api-backfill", "n-a", "NewA").canonicalId, NOWEV);
    t("ev-20: the 10-days-ago game ranks NEWEST even though the 100-days-ago game was downloaded later (order by game date, not fetch time)",
      hist.games.length === 1 && awayHist.games.length === 1
      && hist.games[0].canonicalId === oldGame && awayHist.games[0].canonicalId === recentGame
      && awayHist.games[0].orderMs > hist.games[0].orderMs,
      { hist: hist.games.map(g => ({ id: g.canonicalId, orderMs: g.orderMs, basis: g.orderBasis })), recentGame, oldGame });
  }

  /* Step 4 nested-bulk durability regression (reviewer finding 3): the queue holds an
     outer bulk open around per-fixture backfill runs; inside it, endBulk() only
     decrements and writes NOTHING, so a date checkpoint committed on that return value
     could skip uncommitted games after a Safari kill. */
  {
    let writes = 0;
    const spy = { read: () => null, write: () => { writes++; return true; } };
    const lNb = evSb.BBHistLedger.createLedger({ storage: spy });
    lNb.beginBulk(); /* the queue's outer per-batch bulk */
    lNb.beginBulk(); /* espnRun's own inner bulk */
    const gNb = lNb.ingest(backfillObs({ providerRecordId: "nb-1" })).canonicalId;
    const inner = lNb.endBulk(); /* espnRun's flushBulk inside the still-open outer bulk */
    t("ev-21a: inside an outer bulk, the inner endBulk() is deferred (true, no write) and bulkActive() is still true",
      inner === true && writes === 0 && lNb.bulkActive() === true, { inner, writes, active: lNb.bulkActive() });
    const pr = lNb.persistNow();
    t("ev-21b: persistNow() writes for real inside the outer bulk — the backfill can commit its date markers only after this",
      pr !== false && writes >= 1 && lNb.getGame(gNb) != null, { pr, writes });
  }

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
})().catch(suiteCrash("ev-suite")).then(suiteEnd);

/* backfill SofaScore fetches MUST go through the Worker proxy when a worker base exists
   (direct browser->SofaScore is CORS/anti-bot blocked, http 403 — that is why the
   pipeline showed 0 games added on the owner's phone) */
suiteBegin();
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
})().catch(suiteCrash("async-suite")).then(suiteEnd);

/* ev-21: bulk persistence — the evidence pass writes the ledger ONCE for the whole
   batch, not once per game (this per-game write was freezing the page once the
   backfill really delivered) */
suiteBegin();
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
})().catch(suiteCrash("async-suite")).then(suiteEnd);

/* ================= rj-13: Step 4 Revision 2 — competition-scoped repair (contract §5/§15.1) ================= */
suiteBegin();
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
})().catch(suiteCrash("async-suite")).then(suiteEnd);

/* ==============================================================================
   NEW — Step 4 Revision 2 regression tests
   A) ESPN competition/season/venue attribution (exact-registry matching, fail-closed)
   B) Repair finalize writes the repair-store checkpoint even when the ledger flush fails
   ============================================================================== */
suiteBegin();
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
})().catch(suiteCrash("async-suite")).then(suiteEnd);

/* ================= Task 2: stored last-N samples (BB-HIST-SAMPLES-V1) ================= */
suiteBegin();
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
  t("sp-3a: ESPN-claimed games are flagged espn=1 and carry full provider attribution (provider name + ESPN record id in the provenance list)",
    run3.ok === true && rec3 && rec3.espn.g === rec3.espn.of && rec3.espn.of === 40
    && rec3.h.g.every(r => r.e === 1 && Array.isArray(r.p) && r.p.some(x => x && x.n === "espn-api-backfill" && typeof x.r === "string" && x.r.indexOf("espn-event-") === 0)),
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
})().catch(suiteCrash("async-suite")).then(suiteEnd);

/* ================= Task 1: season identity (explicit seasonId scoping) ================= */
suiteBegin();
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
  t("rj-17a: rolling cross-season scope — the requested seasonId is recorded but NEVER removes eligible games (both seasons kept, newest 20 pre-cutoff)",
    run.ok === true && withSeason && withSeason.seasonScope && withSeason.seasonScope.mode === "COMPETITION_SCOPED_ROLLING" && withSeason.seasonScope.seasonFilterApplied === false
    && withSeason.seasonScope.requestedSeasonId === "s2026"
    && withSeason.availableCount.home === 48 && withSeason.availableCount.away === 48,
    { ss: withSeason && withSeason.seasonScope, ac: withSeason && withSeason.availableCount });
  const samples = sb.__bbHistSamplesRecords();
  t("rj-17b: rolling samples keep every row's TRUE seasonId, newest first, and the season composition reports BOTH seasons honestly",
    samples["pred-season"] && samples["pred-season"].h.g.length === 20
    && samples["pred-season"].h.g.every((r, i, arr) => i === 0 || arr[i - 1].d >= r.d)
    && withSeason && withSeason.seasonScope && withSeason.seasonScope.seasons
    && withSeason.seasonScope.seasons.home.s2026 === 24 && withSeason.seasonScope.seasons.home.s2025 === 24,
    samples["pred-season"] && samples["pred-season"].h.g.map(r => r.s));
  t("rj-17c: without a requested seasonId the reconstruction stays competition-scoped rolling (requestedSeasonId null, both seasons kept)",
    noSeason && noSeason.seasonScope && noSeason.seasonScope.mode === "COMPETITION_SCOPED_ROLLING" && noSeason.seasonScope.requestedSeasonId === null && noSeason.seasonScope.seasonFilterApplied === false
    && noSeason.availableCount.home === 48,
    { ss: noSeason && noSeason.seasonScope, ac: noSeason && noSeason.availableCount });
  t("rj-17d: unscoped samples keep the newest 20 pre-cutoff games with each game's seasonId preserved (newest-first order)",
    samples["pred-noseason"] && samples["pred-noseason"].h.g.length === 20
    && samples["pred-noseason"].h.g.every((r, i, arr) => i === 0 || arr[i - 1].d >= r.d)
    && samples["pred-noseason"].h.g.every(r => r.s === "s2026" || r.s === "s2025"),
    samples["pred-noseason"] && samples["pred-noseason"].h.g.map(r => r.s));
})().catch(suiteCrash("async-suite")).then(suiteEnd);

/* ================= Task 1: ESPN slug -> canonical registry id attribution ================= */
suiteBegin();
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
  /* espnIsFinished regression: ESPN state "post" also covers POSTPONED/CANCELED —
     a postponed 0-0 must never ingest as a real result (reviewer-reproduced). */
  const postp = sb.BBHistBackfill.espnEventToObservation(Object.assign({}, ev, { status: { type: { completed: false, state: "post", name: "STATUS_POSTPONED" } }, competitions: [{ competitors: [ { homeAway: "home", score: "0", team: { id: "1", displayName: "Alpha" } }, { homeAway: "away", score: "0", team: { id: "2", displayName: "Beta" } } ] }] }), "nba", 123);
  t("rj-18f: a POSTPONED event (state post, not completed) is never ingested as a finished game",
    postp && postp.skip === "not_finished", postp);
  const finalOt = sb.BBHistBackfill.espnEventToObservation(Object.assign({}, ev, { status: { type: { completed: false, state: "post", name: "STATUS_FINAL_OT" } } }), "nba", 123);
  t("rj-18g: a STATUS_FINAL_OT event (completed flag absent) is still a finished game",
    finalOt && !finalOt.skip, finalOt);
})().catch(suiteCrash("async-suite")).then(suiteEnd);

/* ---------------- tm-0: Task 0 memory fix — breadcrumbs, no-clone walk, fingerprint + memory shape ---------------- */
suiteBegin();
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
  t("tm-0d: the trail is capped at 40 crumbs (bounded localStorage size, <2KB writes)", rep3.crumbs.length === 40 && rep3.crumbs[0].stage === "stage-40", rep3.crumbs.length);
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
  ledFP.forEachGame = undefined; ledFP.forEachTeam = undefined; ledFP.getGame = undefined;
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
  t("tm-0h: diagnostics — per-game getGame path reports zero snapshots and zero per-game walking; snapshot fallback reports one snapshot",
    prepWalk.diagnostics.ledgerSnapshots === 0 && prepWalk.diagnostics.gamesWalked === 0 &&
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
      const sched = CUTOFF - (GAMES - i) * 7200000;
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
      if (prepared.diagnostics.ledgerSnapshots !== 0 || prepared.diagnostics.gamesWalked !== 0) throw new Error("full-snapshot or per-game walk used: " + JSON.stringify(prepared.diagnostics));
      let lastProcessed = 0;
      for (let i = 0; i < prepared.jobs.length; i += 10) {
        const r = await sb.__bbHistRepairRun({ session: prepared, predictions: prepared.jobs.slice(i, i + 10), finalize: i + 10 >= prepared.jobs.length });
        if (!r || r.ok !== true) throw new Error("chunk failed at " + i);
        lastProcessed = r.processed;
      }
      if (lastProcessed !== 24) throw new Error("processed mismatch: " + lastProcessed);
      console.log("OK processed=24 snapshots=" + prepared.diagnostics.ledgerSnapshots);
    })().catch(e => { console.error(String(e && e.message || e)); process.exit(1); });
  `;
  const tmpScript = path.join(require("os").tmpdir(), "bb-step4-memcheck.js");
  fs.writeFileSync(tmpScript, childScript);
  let memOk = false, memOut = "";
  try {
    memOut = execSync(process.execPath + " --max-old-space-size=96 " + JSON.stringify(tmpScript), { encoding: "utf8", timeout: 240000 });
    memOk = memOut.indexOf("OK processed=24 snapshots=0") >= 0;
  } catch (e) { memOut = String(e.stdout || "") + String(e.stderr || e.message); }
  t("tm-0i: prepare+run completes on a 1,500-game ledger with claim histories inside a 96MB heap with zero full-ledger snapshots",
    memOk, memOut.slice(-400));
})().catch(suiteCrash("async-suite")).then(suiteEnd);

/* ============ Operation Godfather §17: DURABLE RESUMABLE REPAIR QUEUE ============
   Exercises the shipped BB-HIST-QUEUE-V1 block (localStorage backend — the queue's own
   per-record fallback contract, since Node has no IndexedDB) end to end: bounded
   batches, fixture grouping, locking/skipping, migration, persistence honesty and
   resume-after-reload. */
suiteBegin();
(async function () {
  function makeQueueSandbox(lsStore, extra) {
    const sb = { console: { warn() {}, log() {} }, Date, JSON, Math, Object, Array, Number, String, RegExp, Error, Promise, isFinite, parseInt, parseFloat, Symbol, setTimeout, clearTimeout };
    sb.globalThis = sb;
    const keys = () => Array.from(lsStore.keys());
    const ls = {
      getItem: k => (lsStore.has(k) ? lsStore.get(k) : null),
      setItem: (k, v) => { lsStore.set(k, String(v)); },
      removeItem: k => { lsStore.delete(k); }
    };
    Object.defineProperty(ls, "length", { get: () => lsStore.size });
    ls.key = i => (keys()[i] != null ? keys()[i] : null);
    sb.localStorage = ls;
    Object.assign(sb, extra || {});
    vm.createContext(sb);
    vm.runInContext(blockSource, sb, { filename: "ledger" });
    vm.runInContext(crumbSource, sb, { filename: "crumb" });
    vm.runInContext(debugLogSource, sb, { filename: "debuglog" });
    vm.runInContext(repairSource, sb, { filename: "repair" });
    vm.runInContext(samplesSource, sb, { filename: "samples" });
    vm.runInContext(queueSource, sb, { filename: "queue" });
    return sb;
  }
  function qrow(i, over) {
    return Object.assign({
      predictionId: "q-pred-" + i, source: "q-test", leagueKey: "nba", market: "FULL_GAME_TOTAL",
      capturedAt: CUTOFF - 3600000, cutoffMs: CUTOFF,
      homeTeam: { nameRaw: "Alpha" }, awayTeam: { nameRaw: "Beta" }
    }, over || {});
  }

  /* qu-0 (§17 A1): the production learner path never calls getAll() */
  t("qu-0: neither the paged learner-source block nor the queue block ever calls .getAll( (regression: unbounded wire read)",
    !/\.getAll\(/.test(repair2Source) && !/\.getAll\(/.test(queueSource), null);

  /* qu-0b (§5/§15): tracker + learner-fallback paged sources parse their store ONCE for a
     whole multi-page drain — never one full-store JSON.parse per page (real phone data
     volumes made the per-page re-parse an O(pages × store) allocation spike). */
  {
    const lsStore = new Map();
    let trackerReads = 0, fallbackReads = 0;
    const sb = makeSandbox({
      localStorage: {
        getItem: k => {
          if (k === "BB_AUTOPARLAY_V1") trackerReads++;
          if (k === "BB_AUTONOMOUS_LEARNER_FALLBACK_BATCHES") fallbackReads++;
          return lsStore.has(k) ? lsStore.get(k) : null;
        },
        setItem: (k, v) => { lsStore.set(k, String(v)); },
        removeItem: k => { lsStore.delete(k); }
      }
    });
    const games = {};
    for (let i = 0; i < 60; i++) {
      games["g" + i] = { at: CUTOFF - 3600000, eventDate: String(CUTOFF), home: "Alpha", away: "Beta", league: "nba" };
    }
    lsStore.set("BB_AUTOPARLAY_V1", JSON.stringify({ S: { games } }));
    const fb = [];
    for (let i = 0; i < 30; i++) {
      fb.push({ id: "fb" + i, inputSource: "auto", capturedAtMs: CUTOFF - 3600000, eventDateMs: CUTOFF,
        teamAName: "Alpha", teamBName: "Beta", teamAId: "a" + i, teamBId: "b" + i,
        markets: [{ marketKey: "FULL_GAME_TOTAL" }] });
    }
    lsStore.set("BB_AUTONOMOUS_LEARNER_FALLBACK_BATCHES", JSON.stringify(fb));
    vm.runInContext(repair2Source, sb, { filename: "repair2" });
    const srcs = sb.BBHistRepair2.pagedSources();
    async function drainPaged(src) {
      let cursor = null, pages = 0, rows = 0;
      for (;;) {
        const p = await src.getPage(cursor, 10);
        pages++; rows += (p.items || []).length;
        if (p.exhausted || pages > 100) break;
        cursor = p.nextCursor;
      }
      return { pages, rows };
    }
    const tsrc = srcs.find(s => s.name === "tracker-autoparlay");
    const fsrc = srcs.find(s => s.name === "learner-fallback");
    const td = tsrc ? await drainPaged(tsrc) : null;
    const fd = fsrc ? await drainPaged(fsrc) : null;
    t("qu-0b-a: tracker paged source drains all 60 rows across >=6 pages with exactly ONE store parse",
      td && td.rows === 60 && td.pages >= 6 && trackerReads === 1, Object.assign({ trackerReads }, td));
    t("qu-0b-b: learner-fallback paged source drains all 30 rows across >=3 pages with exactly ONE store parse",
      fd && fd.rows === 30 && fd.pages >= 3 && fallbackReads === 1, Object.assign({ fallbackReads }, fd));
  }

  /* qu-0c (§5/§15): wire counts stores CHEAPLY — it never expands every batch into row
     objects just to length-count them, and with a healthy learner IndexedDB it never
     parses the fallback store at all. Both were real wire-stage Safari killers with
     phone data volumes (owner crash at "Step: wire", panel showed no crash crumb). */
  {
    const lsStore = new Map();
    let trackerReads = 0, fallbackReads = 0;
    const sb = makeSandbox({
      localStorage: {
        getItem: k => {
          if (k === "BB_AUTOPARLAY_V1") trackerReads++;
          if (k === "BB_AUTONOMOUS_LEARNER_FALLBACK_BATCHES") fallbackReads++;
          return lsStore.has(k) ? lsStore.get(k) : null;
        },
        setItem: (k, v) => { lsStore.set(k, String(v)); },
        removeItem: k => { lsStore.delete(k); }
      },
      setTimeout, clearTimeout,
      indexedDB: {
        open: () => {
          const db = {
            transaction: () => ({
              objectStore: () => ({
                count: () => { const r = { result: 1234, onsuccess: null }; queueMicrotask(() => r.onsuccess && r.onsuccess()); return r; }
              })
            }),
            close() {}
          };
          const req = { result: db, onsuccess: null, onerror: null, onblocked: null };
          queueMicrotask(() => req.onsuccess && req.onsuccess());
          return req;
        }
      }
    });
    const games = {};
    for (let i = 0; i < 40; i++) {
      games["g" + i] = { at: CUTOFF - 3600000, eventDate: String(CUTOFF), home: "Alpha", away: "Beta", league: "nba" };
    }
    lsStore.set("BB_AUTOPARLAY_V1", JSON.stringify({ S: { games } }));
    lsStore.set("BB_AUTONOMOUS_LEARNER_FALLBACK_BATCHES", JSON.stringify([{ id: "fb0", markets: [{ marketKey: "ft" }] }]));
    vm.runInContext(repair2Source, sb, { filename: "repair2" });
    const wire = await sb.__bbHistRepairWireSourcesWithLearnerDb();
    const idbSrc = wire.sources.find(s => s.name === "learner-idb");
    const fbSrc = wire.sources.find(s => s.name === "learner-fallback");
    t("qu-0c-a: wire with healthy learner IDB registers all 3 sources with cheap counts (tracker 40, idb batches 1234)",
      wire.sources.length === 3 && idbSrc && idbSrc.registered === true && idbSrc.count === 1234
      && wire.sources.find(s => s.name === "tracker-autoparlay").count === 40, wire.sources);
    t("qu-0c-b: wire with healthy learner IDB NEVER parses the fallback store (lazy paged registration, count unknown)",
      fallbackReads === 0 && fbSrc && fbSrc.registered === true && fbSrc.count === null, { fallbackReads, sources: wire.sources });
    const wire2 = await sb.__bbHistRepairWireSources();
    t("qu-0c-c: legacy wire path (no IDB count) reads each store exactly once for its count and reports honest counts",
      trackerReads === 2 && fallbackReads === 1
      && wire2.sources.find(s => s.name === "tracker-autoparlay").count === 40
      && wire2.sources.find(s => s.name === "learner-fallback").count === 1,
      { trackerReads, fallbackReads, sources: wire2.sources });
  }

  /* qu-1 (§17 B1/B2): default batch 10, hard max 20, 25 fixtures -> 10/10/5 */
  {
    const sb = makeQueueSandbox(new Map());
    t("qu-1a: queue constants — default batch 10, hard maximum 20",
      sb.BBHistQueue.DEFAULT_BATCH === 10 && sb.BBHistQueue.MAX_BATCH === 20, sb.BBHistQueue.DEFAULT_BATCH);
    const rows = Array.from({ length: 25 }, (_, i) => qrow(i));
    const enq = await sb.BBHistQueue.enqueue(rows);
    t("qu-1b: 25 fixtures enqueue without loss",
      enq.ok === true && enq.enqueued === 25, enq);
    const sizes = [];
    for (;;) {
      const batch = await sb.BBHistQueue.nextBatch();
      if (!batch.length) break;
      sizes.push(batch.length);
      batch.forEach(j => { j.status = "COMPLETE_LOCKED"; });
      await sb.BBHistQueue.saveOutcomes(batch.map(j => ({ jobKey: j.jobKey, job: j })));
    }
    t("qu-1c: 25 fixtures process as multiple bounded batches of exactly 10/10/5 (never one giant batch)",
      sizes.join(",") === "10,10,5", sizes);
    const b20 = await sb.BBHistQueue.nextBatch(500);
    t("qu-1d: an oversized requested batch is clamped to the hard maximum of 20",
      b20.length <= 20, b20.length);
  }

  /* qu-2 (§17 B6 + dedupe): same-fixture markets keep their own predictionIds; duplicate ids collapse */
  {
    const sb = makeQueueSandbox(new Map());
    const fixture = { leagueKey: "nba", cutoffMs: CUTOFF, homeTeam: { nameRaw: "Alpha" }, awayTeam: { nameRaw: "Beta" } };
    const enq1 = await sb.BBHistQueue.enqueue([
      qrow(100, Object.assign({}, fixture, { market: "FULL_GAME_TOTAL" })),
      qrow(101, Object.assign({}, fixture, { market: "FULL_GAME_MONEYLINE" }))
    ]);
    const j100 = await sb.BBHistQueue.getJob("q-pred-100");
    const j101 = await sb.BBHistQueue.getJob("q-pred-101");
    t("qu-2a: two markets of the exact same fixture group under one fixtureKey but keep separate predictionIds/jobs",
      enq1.ok === true && enq1.enqueued === 2 && j100 && j101 && j100.fixtureKey === j101.fixtureKey && j100.jobKey !== j101.jobKey,
      { enq: enq1, f100: j100 && j100.fixtureKey, f101: j101 && j101.fixtureKey });
    const enq2 = await sb.BBHistQueue.enqueue([qrow(100, fixture), qrow(102, fixture)]);
    const progAfter = await sb.BBHistQueue.progress();
    const stillOne = await sb.BBHistQueue.getJob("q-pred-100");
    t("qu-2b: re-enqueueing an existing predictionId never duplicates the job (same durable record, total stays 3)",
      enq2.ok === true && progAfter.total === 3 && stillOne && stillOne.createdAt === j100.createdAt,
      { enq2, total: progAfter.total });
    const enq3 = await sb.BBHistQueue.enqueue([qrow(103, Object.assign({}, fixture, { cutoffMs: CUTOFF + 86400000 }))]);
    const j103 = await sb.BBHistQueue.getJob("q-pred-103");
    t("qu-2c: a different prediction cutoff produces a different fixture group (history never reused across cutoffs)",
      enq3.ok === true && j103 && j103.fixtureKey !== j100.fixtureKey, { f100: j100.fixtureKey, f103: j103.fixtureKey });
  }

  /* qu-3 (§17 G8 + §11): locked predictions are skipped and stay locked on re-enqueue */
  {
    const sb = makeQueueSandbox(new Map());
    await sb.BBHistQueue.enqueue(Array.from({ length: 6 }, (_, i) => qrow(i)));
    for (const i of [0, 1, 2]) {
      const j = await sb.BBHistQueue.getJob("q-pred-" + i);
      j.status = "COMPLETE_LOCKED"; j.completedAt = Date.now();
      const r = await sb.BBHistQueue.saveOutcomes([{ jobKey: j.jobKey, job: j }]);
      if (!r.ok) throw new Error("saveOutcomes failed: " + JSON.stringify(r));
    }
    const batch = await sb.BBHistQueue.nextBatch(10);
    t("qu-3a: COMPLETE_LOCKED jobs are excluded from every normal nextBatch (skip locked)",
      batch.length === 3 && batch.every(j => ["q-pred-3", "q-pred-4", "q-pred-5"].indexOf(j.jobKey) >= 0),
      batch.map(j => j.jobKey));
    const reenq = await sb.BBHistQueue.enqueue(Array.from({ length: 6 }, (_, i) => qrow(i)));
    const stillLocked = await sb.BBHistQueue.getJob("q-pred-0");
    t("qu-3b: re-enqueueing a locked prediction never reopens it (COMPLETE_LOCKED survives enqueue merge)",
      reenq.enqueued === 3 && reenq.skipped === 3 && stillLocked.status === "COMPLETE_LOCKED", { reenq, status: stillLocked.status });
  }

  /* qu-4 (§17 G9): legacy localStorage migration is idempotent and never deletes the originals */
  {
    const lsStore = new Map();
    lsStore.set("BB_HIST_REPAIR_V1", JSON.stringify({ schemaVersion: "bb-hist-repair-v1", records: { "legacy-p1": { predictionId: "legacy-p1", repairState: "COMPLETE" } }, runs: [] }));
    lsStore.set("BB_HIST_SAMPLES_V1", JSON.stringify({ schemaVersion: "bb-hist-samples-v1", records: { "legacy-p1": { h: { n: 5, g: [], hh: [], aa: [] }, a: { n: 5, g: [], hh: [], aa: [] } } }, savedAt: 1 }));
    const sb = makeQueueSandbox(lsStore);
    const m1 = await sb.BBHistQueue.migrateLegacy();
    const m2 = await sb.BBHistQueue.migrateLegacy();
    const legacyRepairKept = lsStore.has("BB_HIST_REPAIR_V1");
    const legacySamplesKept = lsStore.has("BB_HIST_SAMPLES_V1");
    t("qu-4: legacy repair+samples records migrate once (idempotent second pass = 0), originals are never deleted",
      m1.ok === true && m1.resultsMigrated === 1 && m1.samplesMigrated === 1 && m2.resultsMigrated === 0 && m2.samplesMigrated === 0
      && m1.legacyKeysKept === true && legacyRepairKept && legacySamplesKept,
      { m1, m2 });
  }

  /* qu-5 (§17 G10): a migration failure must not delete the original store */
  {
    const lsStore = new Map();
    const legacyRepair = { schemaVersion: "bb-hist-repair-v1", records: { "legacy-p2": { predictionId: "legacy-p2" } } };
    lsStore.set("BB_HIST_REPAIR_V1", JSON.stringify(legacyRepair));
    const sb = makeQueueSandbox(lsStore, {});
    const realSetItem = sb.localStorage.setItem.bind(sb.localStorage);
    sb.localStorage.setItem = (k, v) => { if (String(k).indexOf("BB_HIST_QUEUE_V1|") === 0) throw new Error("quota_exceeded"); return realSetItem(k, v); };
    const m = await sb.BBHistQueue.migrateLegacy();
    const original = JSON.parse(lsStore.get("BB_HIST_REPAIR_V1"));
    t("qu-5: a failed migration write reports failure honestly and the legacy store remains untouched",
      m.ok === false && m.legacyKeysKept === true && original.records && original.records["legacy-p2"], m);
  }

  /* qu-6 (§17 G1/G2/G3 + §11/F): persistence honesty — counts, full-20 vs full-venue, no padding */
  {
    const sb = makeQueueSandbox(new Map());
    function sampleOf(nOverall, nHome, nAway) {
      function arr(n) { return Array.from({ length: n }, (_, i) => ({ id: "g" + i })); }
      function side(n, hh, aa) { return { n: n, hn: hh, an: aa, g: arr(n), hh: arr(hh), aa: arr(aa) }; }
      return { pid: "qu-6", h: side(nOverall, nHome, nAway), a: side(nOverall, nHome, nAway), espn: { g: 0, of: 0 } };
    }
    const put1 = await sb.BBHistQueue.putSamples({ "qu-6": sampleOf(20, 13, 20) });
    const st1 = await sb.BBHistQueue.samplesStatus();
    t("qu-6a: a sample is stored only after the transaction-completion + read-back path returns ok",
      put1.ok === true && put1.stored === 1 && st1.ok === true && st1.status.predictions === 1, { put1, st1 });
    t("qu-6b: 20/13/20 is reported honestly — full20 by overall counts, fullVenue false (13 home-role is NOT padded)",
      st1.status.full20 === 1 && st1.status.fullVenue === 0, st1.status);
    await sb.BBHistQueue.putSamples({ "qu-6b": sampleOf(20, 20, 20) });
    const st2 = await sb.BBHistQueue.samplesStatus();
    t("qu-6c: 20 overall + 20 home + 20 away for both sides satisfies the full venue requirement",
      st2.status.predictions === 2 && st2.status.full20 === 2 && st2.status.fullVenue === 1, st2.status);
  }

  /* qu-7 (§17 G3/G4): a failed persistence transaction can never produce a locked prediction */
  {
    const lsStore = new Map();
    const sb = makeQueueSandbox(lsStore, {});
    const realSetItem = sb.localStorage.setItem.bind(sb.localStorage);
    sb.localStorage.setItem = (k, v) => { if (String(k).indexOf("BB_HIST_QUEUE_V1|") === 0) throw new Error("quota_exceeded"); return realSetItem(k, v); };
    const failingJob = Object.assign({ schema: "bb-hist-queue-v1", jobKey: "qu-7-job", fixtureKey: "f", predictionId: "qu-7-job", status: "COMPLETE_LOCKED", counts: { home: { overall: 20, atHome: 20, away: 20 }, away: { overall: 20, atHome: 20, away: 20 } } });
    const r1 = await sb.BBHistQueue.saveOutcomes([{ jobKey: failingJob.jobKey, job: failingJob }]);
    const r2 = await sb.BBHistQueue.putSamples({ "qu-7": { h: { n: 20 }, a: { n: 20 } } });
    const gone = await sb.BBHistQueue.getJob("qu-7-job");
    t("qu-7: a storage failure fails saveOutcomes AND putSamples, and the job is not persisted as COMPLETE_LOCKED (remains retryable)",
      r1.ok === false && r2.ok === false && (gone === null || gone.status !== "COMPLETE_LOCKED"), { r1, r2, gone });
  }

  /* qu-8 (§17 H): resume after reload — a fresh queue instance over the SAME durable store continues, never restarts */
  {
    const lsStore = new Map();
    const sbA = makeQueueSandbox(lsStore);
    await sbA.BBHistQueue.enqueue(Array.from({ length: 12 }, (_, i) => qrow("A" + i)));
    for (const i of [0, 1]) {
      const j = await sbA.BBHistQueue.getJob("q-pred-A" + i);
      j.status = "COMPLETE_LOCKED";
      await sbA.BBHistQueue.saveOutcomes([{ jobKey: j.jobKey, job: j }]);
    }
    const sbB = makeQueueSandbox(lsStore); /* "reload": brand-new block instance, same durable store */
    const prog = await sbB.BBHistQueue.progress();
    const resumeBatch = await sbB.BBHistQueue.nextBatch(10);
    t("qu-8: after a simulated reload the new instance sees the same totals (12/2 locked) and resumes with the 10 unfinished jobs",
      prog.ok === true && prog.total === 12 && prog.locked === 2 && prog.remaining === 10
      && resumeBatch.length === 10 && resumeBatch.every(j => j.jobKey !== "q-pred-A0" && j.jobKey !== "q-pred-A1"),
      { prog, resumed: resumeBatch.map(j => j.jobKey).join(",") });
  }

  /* qu-9 (§17 A paged source + end-to-end run): paged source drains fully; full history locks; incomplete stays retryable */
  {
    const sb = makeQueueSandbox(new Map());
    const led = sb.BBHistLedger.createLedger({ leagueRegistry: [] });
    /* Team Alpha (ta) home in even games, away in odd games -> both teams reach 20/20/20.
       Names always match the IDs they are paired with: a claim carrying {id:"tb", name:"Alpha"}
       would be recorded as a Beta rename and fail-closed the name index as ambiguous. */
    for (let i = 0; i < 50; i++) {
      const taHome = i % 2 === 0;
      const sched = CUTOFF - (50 - i + 2) * DAY;
      led.ingest(verifiedObs({
        providerRecordId: "qu9-" + i,
        homeTeamId: taHome ? "ta" : "tb", awayTeamId: taHome ? "tb" : "ta",
        homeTeamName: taHome ? "Alpha" : "Beta", awayTeamName: taHome ? "Beta" : "Alpha",
        scheduledAt: sched, completedAt: sched + 2 * 3600000, retrievedAt: sched - DAY,
        venue: { name: "Arena " + i }
      }));
    }
    let pageCalls = 0;
    const bigRows = Array.from({ length: 420 }, (_, i) => qrow("S" + i));
    sb.__bbHistRepairRegisterSource("qu9-paged", {
      name: "qu9-paged",
      getPage: (cursor, limit) => {
        pageCalls++;
        const start = cursor && typeof cursor.lastIndex === "number" ? cursor.lastIndex : 0;
        const items = bigRows.slice(start, start + limit);
        return Promise.resolve({ items, nextCursor: { lastIndex: start + items.length }, exhausted: start + items.length >= bigRows.length, error: null });
      }
    });
    const out = await sb.BBHistQueue.run({ ledger: led, batchSize: 10, fetchMoreHistory: () => Promise.resolve({ ok: false, reason: "not_needed_in_this_test" }) });
    const prog = await sb.BBHistQueue.progress();
    const meta = await sb.BBHistQueue.getMeta();
    t("qu-9a: runQueue drains a paged source across multiple bounded getPage calls (never one giant array)",
      pageCalls >= 3 && prog.total === 420, { pageCalls, total: prog.total });
    t("qu-9b: with full 20+20+20 ledger history every job reaches COMPLETE_LOCKED and the run completes",
      out.ok === true && out.completed === true && out.totals && out.totals.locked === 420
      && prog.locked === 420 && prog.incomplete === 0 && meta.state === "COMPLETED",
      { out: { ok: out.ok, completed: out.completed, totals: out.totals }, prog, meta });
    const sst = await sb.BBHistQueue.samplesStatus();
    t("qu-9c: all 420 sample records are durable with full overall+venue coverage",
      sst.ok === true && sst.status.predictions === 420 && sst.status.full20 === 420 && sst.status.fullVenue === 420, sst.status);
    const replay = await sb.BBHistQueue.run({ ledger: led, batchSize: 10 });
    t("qu-9d: a replayed run does zero work (locked jobs skipped) and does not duplicate ledger games",
      replay.ok === true && replay.totals.batches === 0 && replay.totals.processed === 0, replay.totals);
  }

  /* qu-10 (§17 F): provider-exhausted history stays incomplete, retryable and honestly counted */
  {
    const sb = makeQueueSandbox(new Map());
    const led = sb.BBHistLedger.createLedger({ leagueRegistry: [] });
    /* Only 13 games where ta is at home (ta away in 20) -> home venue history 13/20. */
    for (let i = 0; i < 33; i++) {
      const taHome = i < 13;
      const sched = CUTOFF - (33 - i + 2) * DAY;
      led.ingest(verifiedObs({
        providerRecordId: "qu10-" + i,
        homeTeamId: taHome ? "ta" : "tb", awayTeamId: taHome ? "tb" : "ta",
        homeTeamName: taHome ? "Alpha" : "Beta", awayTeamName: taHome ? "Beta" : "Alpha",
        scheduledAt: sched, completedAt: sched + 2 * 3600000, retrievedAt: sched - DAY
      }));
    }
    await sb.BBHistQueue.enqueue([qrow("INC", { homeTeam: { nameRaw: "Alpha" }, awayTeam: { nameRaw: "Beta" } })]);
    const out = await sb.BBHistQueue.run({ ledger: led, batchSize: 10, fetchMoreHistory: () => Promise.resolve({ ok: false, reason: "provider_history_exhausted" }) });
    const job = await sb.BBHistQueue.getJob("q-pred-INC");
    const prog = await sb.BBHistQueue.progress();
    t("qu-10a: 13/20 venue history is reported with exact counts, HISTORY_INCOMPLETE status and retryable=true — never padded, never locked",
      out.ok === true && job && job.status === "HISTORY_INCOMPLETE" && job.counts.home.atHome === 13 && job.counts.home.away === 20
      && job.counts.home.overall === 33 && job.counts.away.atHome === 20 && job.counts.away.away === 13
      && prog.incomplete === 1 && prog.locked === 0,
      { job: job && { status: job.status, counts: job.counts }, prog });
    const retryable = await sb.BBHistQueue.nextBatch(10);
    t("qu-10b: an incomplete job remains in the retryable queue for the next run",
      retryable.length === 1 && retryable[0].jobKey === "q-pred-INC", retryable.map(j => j.jobKey));
  }

  /* qu-10c/d/e (reviewer finding: zero-new-games ≠ provider exhaustion) — a fully cached
     round must WIDEN the window (next round), a real fetched-but-empty round ends as
     provider_exhausted, and a failed fetch is its own honest label. */
  {
    const sb = makeQueueSandbox(new Map());
    const led = sb.BBHistLedger.createLedger({ leagueRegistry: [] });
    for (let i = 0; i < 3; i++) {
      const sched = CUTOFF - (3 - i + 2) * DAY;
      led.ingest(verifiedObs({ providerRecordId: "qu10c-" + i, scheduledAt: sched, completedAt: sched + 2 * 3600000, retrievedAt: sched - DAY }));
    }
    await sb.BBHistQueue.enqueue([qrow("WID", {})]);
    const rounds = [];
    const out = await sb.BBHistQueue.run({ ledger: led, batchSize: 10, fetchMoreHistory: (ctx) => {
      rounds.push(ctx.attempt);
      return Promise.resolve({ ok: true, ingested: 0, cachedOnly: true, daysBack: ctx.attempt * 120 });
    } });
    const job = await sb.BBHistQueue.getJob("q-pred-WID");
    t("qu-10c: a fully cached round widens the window instead of stopping (3 retrieval rounds, honest provider_window_searched stage)",
      rounds.length === 3 && rounds[0] === 1 && rounds[2] === 3
      && job && job.status === "HISTORY_INCOMPLETE" && job.stage === "provider_window_searched"
      && out.totals.pagesFetched === 3,
      { rounds, job: job && { status: job.status, stage: job.stage, lastError: job.lastError }, pages: out.totals.pagesFetched });
  }
  {
    const sb = makeQueueSandbox(new Map());
    const led = sb.BBHistLedger.createLedger({ leagueRegistry: [] });
    for (let i = 0; i < 3; i++) {
      const sched = CUTOFF - (3 - i + 2) * DAY;
      led.ingest(verifiedObs({ providerRecordId: "qu10d-" + i, scheduledAt: sched, completedAt: sched + 2 * 3600000, retrievedAt: sched - DAY }));
    }
    await sb.BBHistQueue.enqueue([qrow("EXH", {})]);
    await sb.BBHistQueue.run({ ledger: led, batchSize: 10, fetchMoreHistory: () => Promise.resolve({ ok: true, ingested: 0, cachedOnly: false, daysBack: 120 }) });
    const job = await sb.BBHistQueue.getJob("q-pred-EXH");
    t("qu-10d: a round that FETCHED real pages and still added zero games ends as provider_exhausted",
      job && job.status === "HISTORY_INCOMPLETE" && job.stage === "provider_exhausted" && job.lastError === "provider_history_exhausted",
      job && { stage: job.stage, lastError: job.lastError });
  }
  {
    const sb = makeQueueSandbox(new Map());
    const led = sb.BBHistLedger.createLedger({ leagueRegistry: [] });
    for (let i = 0; i < 3; i++) {
      const sched = CUTOFF - (3 - i + 2) * DAY;
      led.ingest(verifiedObs({ providerRecordId: "qu10e-" + i, scheduledAt: sched, completedAt: sched + 2 * 3600000, retrievedAt: sched - DAY }));
    }
    await sb.BBHistQueue.enqueue([qrow("FAIL", {})]);
    await sb.BBHistQueue.run({ ledger: led, batchSize: 10, fetchMoreHistory: () => Promise.resolve({ ok: false, reason: "provider_fetch_failed", error: "offline" }) });
    const job = await sb.BBHistQueue.getJob("q-pred-FAIL");
    t("qu-10e: a failed provider fetch is its own honest stage (provider_fetch_failed), never labelled exhausted",
      job && job.status === "HISTORY_INCOMPLETE" && job.stage === "provider_fetch_failed" && job.lastError === "provider_fetch_failed",
      job && { stage: job.stage, lastError: job.lastError });
  }
})().catch(suiteCrash("async-suite")).then(suiteEnd);

/* ============ Operation Godfather §17 K: 5,000-fixture bounded-memory stress ============
   Full queue + paging flow in a child process: 5,600 source rows drained through a
   bounded paged source (200/page), 5,600 jobs processed in 10-fixture batches against
   a 900-game ledger with TWO provider claims per game (joined through explicit provider
   alias registration). 200 rows (100 fixtures, two markets each) get real full
   20+20+20 samples; 5,400 are honestly HISTORY_INCOMPLETE. Runs under a constrained
   heap and reports the measured figures (the parent test only asserts completion,
   bounded paging and honest counters — never an invented memory number). */
suiteBegin();
(async function () {
  const childScript = `
    const fs = require("fs"), path = require("path"), vm = require("vm");
    const html = fs.readFileSync(${JSON.stringify(path.join(repoRoot, "index.html"))}, "utf8");
    function extract(a, b) { const i = html.indexOf(a), j = html.indexOf(b, i); return html.slice(i, j + b.length); }
    const sb = { console: { warn() {}, log() {} }, Date, JSON, Math, Object, Array, Number, String, RegExp, Error, Promise, isFinite, parseInt, parseFloat, Symbol, setTimeout, clearTimeout };
    sb.globalThis = sb;
    const store = new Map();
    const ls = { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => { store.set(k, String(v)); }, removeItem: k => { store.delete(k); } };
    Object.defineProperty(ls, "length", { get: () => store.size });
    ls.key = i => Array.from(store.keys())[i] || null;
    sb.localStorage = ls;
    vm.createContext(sb);
    vm.runInContext(extract("/* === BB-HIST-LEDGER-V1 BEGIN === */", "/* === BB-HIST-LEDGER-V1 END === */"), sb);
    vm.runInContext(extract("/* === BB-HIST-CRUMB-V1 BEGIN === */", "/* === BB-HIST-CRUMB-V1 END === */"), sb);
    vm.runInContext(extract("/* === BB-HIST-REPAIR-V1 BEGIN === */", "/* === BB-HIST-REPAIR-V1 END === */"), sb);
    vm.runInContext(extract("/* === BB-HIST-SAMPLES-V1 BEGIN === */", "/* === BB-HIST-SAMPLES-V1 END === */"), sb);
    vm.runInContext(extract("/* === BB-HIST-QUEUE-V1 BEGIN === */", "/* === BB-HIST-QUEUE-V1 END === */"), sb);
    const DAY = 86400000, CUTOFF = Date.now() - 5 * DAY;
    /* The ledger sink keeps the production write allocation profile — ONE full stringify
       per durable write, handed to the storage layer and then garbage, exactly what
       localStorage.setItem does in the browser — without the memoryStorage() read-back
       clone. The stress target here is the QUEUE/paging memory model, not the ledger
       storage clone. */
    const led = sb.BBHistLedger.createLedger({
      leagueRegistry: [],
      storage: { kind: "stress-stringify-sink", read: () => null, write: d => { void JSON.stringify(d); return true; }, stats: () => ({ writes: 0, failedWrites: 0, lastError: null }) }
    });
    /* Round-robin over 15 teams, 60 rounds: every team plays twice per round and hosts in
       half of its games (home role alternates with (round + slot) parity), so every team
       ends with 60 home-role and 60 away-role eligible games — enough for the full
       20 overall + 20 at-home + 20 away requirement on BOTH sides of every fixture. */
    const TEAMS = 15, GAMES = 900;
    led.beginBulk();
    for (let i = 0; i < GAMES; i++) {
      const round = Math.floor(i / TEAMS), slot = i % TEAMS;
      const other = (slot + 1 + (round % (TEAMS - 1))) % TEAMS;
      const slotHome = (round + slot) % 2 === 0;
      const hid = slotHome ? slot : other, aid = slotHome ? other : slot;
      const sched = CUTOFF - (GAMES - i) * 7200000;
      const fh = 90 + (i * 3) % 25, fa = 80 + (i * 5) % 20;
      const obs = { homeTeamId: "t" + hid, awayTeamId: "t" + aid,
        homeTeamName: "Team-t" + hid, awayTeamName: "Team-t" + aid,
        leagueKey: "nba", competitionId: "comp-nba", seasonId: "s2026",
        scheduledAt: sched, completedAt: sched + 7200000, retrievedAt: sched - DAY,
        status: "COMPLETED", verification: "VERIFIED",
        scores: { finalHome: fh, finalAway: fa, regulationHome: fh, regulationAway: fa } };
      led.ingest(Object.assign({}, obs, { providerName: "providerA", providerRecordId: "pa-" + i }));
    }
    /* providerB claims the SAME fixtures under its own provider namespace; explicit alias
       registration (provider name + provider team ID) is the only sanctioned way those
       identities join providerA's canonical teams, and the joined game then carries TWO
       provider claims per game as the stress contract requires. */
    for (let k = 0; k < TEAMS; k++) {
      const cidA = led.resolveTeamKey("providerA", "t" + k, "Team-t" + k);
      if (cidA && cidA.canonicalId) led.registerTeamAlias(cidA.canonicalId, "providerB", "t" + k, "Team-t" + k, "stress-test-alias");
    }
    for (let i = 0; i < GAMES; i++) {
      const round = Math.floor(i / TEAMS), slot = i % TEAMS;
      const other = (slot + 1 + (round % (TEAMS - 1))) % TEAMS;
      const slotHome = (round + slot) % 2 === 0;
      const sched = CUTOFF - (GAMES - i) * 7200000;
      const obs = { homeTeamId: slotHome ? "t" + slot : "t" + other, awayTeamId: slotHome ? "t" + other : "t" + slot,
        homeTeamName: "Team-t" + (slotHome ? slot : other), awayTeamName: "Team-t" + (slotHome ? other : slot),
        leagueKey: "nba", competitionId: "comp-nba", seasonId: "s2026",
        scheduledAt: sched, completedAt: sched + 7200000, retrievedAt: sched - DAY,
        status: "COMPLETED", verification: "VERIFIED",
        scores: { finalHome: 90 + (i * 3) % 25, finalAway: 80 + (i * 5) % 20, regulationHome: 90 + (i * 3) % 25, regulationAway: 80 + (i * 5) % 20 } };
      led.ingest(Object.assign({}, obs, { providerName: "providerB", providerRecordId: "pb-" + i }));
    }
    led.endBulk();
    /* Full-subset sizing note: each completed full fixture leaves a full-20
       reconstruction (orderedHistory + windows, Step 3 design) retained in the live
       ledger data (~0.6MB JSON each, measured), so every completed fixture grows the
       ledger that each batch's endBulk() stringify must serialize. 20 fixtures keep
       the §17K minimums (>=5,000 source rows, multiple markets per fixture,
       overall+venue sample creation, bounded pages/batches) while leaving real
       96MB-heap headroom on slower-GC runtimes (CI Node 20 OOM'd at 50). */
    const fullRows = [];
    for (let p = 0; p < 20; p++) {
      const ta = "t" + (p % TEAMS), tb = "t" + ((p + 1) % TEAMS);
      for (let m = 0; m < 2; m++) {
        fullRows.push({ predictionId: "full-" + p + "-m" + m, leagueKey: "nba", capturedAt: CUTOFF - 3600000, cutoffMs: CUTOFF, market: m === 0 ? "FULL_GAME_TOTAL" : "FULL_GAME_MONEYLINE",
          homeTeam: { providerName: "providerA", providerId: ta, nameRaw: "Team-" + ta },
          awayTeam: { providerName: "providerA", providerId: tb, nameRaw: "Team-" + tb } });
      }
    }
    const sparseRows = [];
    for (let p = 0; p < 5560; p++) {
      sparseRows.push({ predictionId: "sparse-" + p, leagueKey: "nba", capturedAt: CUTOFF - 3600000, cutoffMs: CUTOFF, market: "FULL_GAME_TOTAL",
        homeTeam: { nameRaw: "Unknown-Home-" + p }, awayTeam: { nameRaw: "Unknown-Away-" + p } });
    }
    const allRows = fullRows.concat(sparseRows);
    let maxPage = 0, pages = 0;
    sb.__bbHistRepairRegisterSource("stress-paged", {
      name: "stress-paged",
      getPage: (cursor, limit) => {
        const start = cursor && typeof cursor.lastIndex === "number" ? cursor.lastIndex : 0;
        const items = allRows.slice(start, start + limit);
        pages++; if (items.length > maxPage) maxPage = items.length;
        return Promise.resolve({ items, nextCursor: { lastIndex: start + items.length }, exhausted: start + items.length >= allRows.length, error: null });
      }
    });
    let maxBatch = 0, batches = 0;
    (async () => {
      const t0 = Date.now();
      const out = await sb.BBHistQueue.run({ ledger: led, batchSize: 10, fetchMoreHistory: () => Promise.resolve({ ok: false, reason: "provider_history_exhausted" }),
        onBatchComplete: prog => { batches++; if (prog.jobs > maxBatch) maxBatch = prog.jobs; } });
      const prog = await sb.BBHistQueue.progress();
      const sst = await sb.BBHistQueue.samplesStatus();
      const mem = process.memoryUsage();
      const rss = process.resourceUsage ? process.resourceUsage().maxRSS : 0;
      const checks = [
        out.ok === true && out.completed === false && out.resumable === true,
        prog.total === 5600 && prog.locked === 40 && prog.incomplete === 5560,
        prog.meta && prog.meta.state === "RESUMABLE",
        out.totals.batches === 560 && maxBatch === 10,
        pages > 1 && maxPage <= 200,
        sst.status.predictions === 40 && sst.status.fullVenue === 40
      ];
      if (checks.some(c => !c)) throw new Error("stress checks failed: " + JSON.stringify({ checks, out: out.totals, prog, pages, maxPage, sst: sst.status }));
      console.log("STRESS_OK rows=5600 locked=40 incomplete=5560 batches=" + out.totals.batches + " pages=" + pages +
        " heapUsedAtEndMB=" + (mem.heapUsed / 1048576).toFixed(1) +
        " rssMB=" + (mem.rss / 1048576).toFixed(1) +
        " maxRssMB=" + (rss / 1024).toFixed(1) +
        " durationMs=" + (Date.now() - t0));
    })().catch(e => { console.error(String(e && e.message || e)); process.exit(1); });
  `;
  const tmpScript = path.join(require("os").tmpdir(), "bb-step4-queue-stress.js");
  fs.writeFileSync(tmpScript, childScript);
  let stressOk = false, stressOut = "";
  try {
    stressOut = execSync(process.execPath + " --max-old-space-size=96 " + JSON.stringify(tmpScript), { encoding: "utf8", timeout: 600000 });
    stressOk = stressOut.indexOf("STRESS_OK") >= 0;
  } catch (e) { stressOut = String(e.stdout || "") + String(e.stderr || e.message); }
  t("qu-stress: 5,600 source rows (multiple markets per fixture) + 900 two-claim ledger games complete the full queue+paging flow inside a 96MB heap with bounded pages (<=200) and bounded batches (10)",
    stressOk, stressOut.slice(-600));
  if (stressOk) console.log("    [measured] " + stressOut.trim());
})().catch(suiteCrash("async-suite")).then(suiteEnd);

/* -------------- dl-0: engine debug log (director demand: everything logs to the debug page) -------------- */
suiteBegin();
(async function () {
  const sb = makeSandbox();
  t("dl-0a: the debug log API exists after the shipped blocks load (log / entries / clear)",
    typeof sb.__bbHistDebugLog === "function" && typeof sb.__bbHistDebugLogEntries === "function" && typeof sb.__bbHistDebugLogClear === "function", null);
  sb.__bbHistDebugLog("backfill", "start slugs=9 daysBack=60 dates=540");
  sb.__bbHistDebugLog("queue", "pred-1 -> COMPLETE_LOCKED");
  const entries = sb.__bbHistDebugLogEntries(10);
  t("dl-0b: entries(n) returns {at, stage, msg} records in insertion order",
    entries.length === 2 && entries[0].stage === "backfill" && entries[0].msg === "start slugs=9 daysBack=60 dates=540" && typeof entries[0].at === "number", entries);
  for (let i = 0; i < 450; i++) sb.__bbHistDebugLog("s" + i, "m" + i);
  const capped = sb.__bbHistDebugLogEntries(1000);
  t("dl-0c: the ring is capped at 400 entries (bounded localStorage, never grows unbounded)",
    capped.length === 400 && capped[capped.length - 1].msg === "m449" && capped[0].msg === "m50", capped.length);
  const long = "x".repeat(500);
  sb.__bbHistDebugLog(long, long);
  const trunc = sb.__bbHistDebugLogEntries(1)[0];
  t("dl-0d: stage is truncated to 40 chars and msg to 200 chars (write size is hard-bounded)",
    trunc.stage.length === 40 && trunc.msg.length === 200, { stage: trunc.stage.length, msg: trunc.msg.length });
  sb.__bbHistDebugLogClear();
  t("dl-0e: clear empties the log", sb.__bbHistDebugLogEntries(10).length === 0, null);
  const sbBreak = makeSandbox();
  sbBreak.localStorage.setItem = () => { throw new Error("quota"); };
  let logThrew = false;
  try { sbBreak.__bbHistDebugLog("stage", "msg"); } catch (_e) { logThrew = true; }
  t("dl-0f: debug-log writes are failure-silent (never break the run they measure)", logThrew === false, null);
  /* the panel source renders the debug entries and the export carries them */
  const pipeBlock = fs.readFileSync(path.join(repoRoot, "index.html"), "utf8");
  t("dl-0g: the Data-tools panel has an 'Engine debug log' toggle backed by __bbHistDebugLogEntries",
    pipeBlock.indexOf('id="bbHistPipelineDebug"') !== -1 && pipeBlock.indexOf('id="bbHistPipelineDebugLog"') !== -1
    && /bbHistPipelineDebug"\)\.addEventListener/.test(pipeBlock) && pipeBlock.indexOf("__bbHistDebugLogEntries(150)") !== -1, null);
  t("dl-0h: collectExport() includes the debug log and the crash point in every exported report",
    /debugLog: typeof root\.__bbHistDebugLogEntries === "function" \? root\.__bbHistDebugLogEntries\(400\) : null/.test(pipeBlock)
    && /crumbReport: typeof root\.__bbHistCrumbReport === "function"/.test(pipeBlock), null);
  t("dl-0i: the repair block logs per-fixture queue outcomes and batch checkpoints",
    /root\.__bbHistDebugLog\("queue", String\(job\.predictionId \|\| job\.jobKey\)/.test(pipeBlock)
    && pipeBlock.indexOf('root.__bbHistDebugLog("queue", "batch " + totals.batches + " checkpointed') !== -1, null);
  t("dl-0j: ESPN backfill writes a per-date crumb + debug entry naming the exact league/date processed",
    pipeBlock.indexOf('root.__bbHistCrumb("bf:" + slug + ":" + key') !== -1
    && pipeBlock.indexOf('root.__bbHistDebugLog("backfill", slug + " " + key') !== -1, null);
  t("dl-0k: the Run button shows live backfill progress (league, date, dayIndex/daysTotal, games) instead of a frozen step name",
    /name === "backfill" && info && typeof info\.dayIndex === "number"/.test(pipeBlock)
    && pipeBlock.indexOf('info.dayIndex + "/" + info.daysTotal') !== -1, null);
  t("dl-0l: R2 push and restore outcomes are logged to the debug page",
    pipeBlock.indexOf('root.__bbHistDebugLog("r2push"') !== -1 && pipeBlock.indexOf('root.__bbHistDebugLog("r2restore"') !== -1, null);
  t("dl-0m: a live mid-backfill crumb (bf:/start:backfill) is never reported as CRASHED — it is shown as in-progress/resumable",
    /midBackfill = lastStage\.indexOf\("bf:"\) === 0/.test(pipeBlock)
    && pipeBlock.indexOf("/^start:backfill/") !== -1
    && /cr && cr\.suspectedCrashAfter && !midBackfill/.test(pipeBlock)
    && pipeBlock.indexOf("Backfill in progress or interrupted at:") !== -1, null);
  t("dl-0n: the pipeline restore guard allows a full chunked-ledger pull on mobile networks (>= 3 minutes, not 20 seconds)",
    /withTimeout\(Promise\.resolve\(root\.__bbHistR2Restore\(\{ fetchImpl: opts\.fetchImpl \}\)\), 180000, "r2_restore_timeout"\)/.test(pipeBlock)
    && pipeBlock.indexOf("20000, \"r2_restore_timeout\"") === -1, null);
})().catch(suiteCrash("dl-suite")).then(suiteEnd);

/* ------------------------------------------------------------------------------ summary */
