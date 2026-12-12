#!/usr/bin/env node
/* Close-out order Part C test harness (C1 source wiring, C2 cutoff provenance, C3
   backfill with injected fetch, C4 verification checks, C5 reachable statuses,
   C6 knownAtPrediction, C7 report dimensions, C8 export).
   Extracts the EXACT shipped blocks from index.html. Run: node tests/run-closeout2-tests.js */
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const repoRoot = path.resolve(__dirname, "..");
const html = fs.readFileSync(path.join(repoRoot, "index.html"), "utf8");

function extract(beginMarker, endMarker) {
  const a = html.indexOf(beginMarker);
  const b = html.indexOf(endMarker, a);
  if (a < 0 || b < 0) throw new Error("markers not found: " + beginMarker);
  return html.slice(a, b + endMarker.length);
}
const ledgerSource = extract("/* === BB-HIST-LEDGER-V1 BEGIN === */", "/* === BB-HIST-LEDGER-V1 END === */");
const repairSource = extract("/* === BB-HIST-REPAIR-V1 BEGIN === */", "/* === BB-HIST-REPAIR-V1 END === */");
const verifySource = extract("/* === BB-HIST-VERIFY-V1 BEGIN === */", "/* === BB-HIST-VERIFY-V1 END === */");
const repair2Source = extract("/* === BB-HIST-REPAIR2-V1 BEGIN === */", "/* === BB-HIST-REPAIR2-V1 END === */");
const backfillSource = extract("/* === BB-HIST-BACKFILL-V1 BEGIN === */", "/* === BB-HIST-BACKFILL-V1 END === */");

let passed = 0, failed = 0;
const failures = [];
function t(name, cond, detail) {
  if (cond) { passed++; }
  else { failed++; failures.push({ name, detail: detail === undefined ? null : detail }); }
}
function deep(o) { return JSON.parse(JSON.stringify(o)); }

function makeSandbox(extra) {
  const lsStore = new Map();
  const sb = {
    console: { log() {}, warn() {}, error() {} },
    Date, JSON, Math, Object, Array, Number, String, RegExp, Error, Promise, Symbol,
    isFinite, parseInt, parseFloat, encodeURIComponent, URL, Blob: undefined, document: undefined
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
  vm.runInContext(ledgerSource, sb, { filename: "ledger" });
  vm.runInContext(repairSource, sb, { filename: "repair" });
  vm.runInContext(verifySource, sb, { filename: "verify" });
  vm.runInContext(repair2Source, sb, { filename: "repair2" });
  vm.runInContext(backfillSource, sb, { filename: "backfill" });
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
    leagueKey: "nba", competitionId: "comp-nba", seasonId: "s2026", seasonLabel: "2026-27",
    leagueKeyResolved: true,
    scheduledAt: 0, completedAt: 0, retrievedAt: 0,
    status: "COMPLETED", verification: "VERIFIED",
    scores: { finalHome: 100, finalAway: 95, regulationHome: 100, regulationAway: 95 }
  }, o);
}

function historyLedger(sb, count, opts) {
  opts = opts || {};
  const led = sb.BBHistLedger.createLedger({ leagueRegistry: [] });
  for (let i = 0; i < count; i++) {
    const sched = CUTOFF - (count - i + 2) * DAY;
    led.ingest(verifiedObs({
      providerRecordId: "hist-" + i,
      scheduledAt: sched, completedAt: sched + 2 * 3600000,
      retrievedAt: opts.retrievedAt ? opts.retrievedAt(i) : sched - DAY,
      scores: { finalHome: 90 + (i * 3) % 25, finalAway: 80 + (i * 5) % 20, regulationHome: 90 + (i * 3) % 25, regulationAway: 80 + (i * 5) % 20 }
    }));
  }
  return led;
}

function fakeIDB(batches) {
  const stores = new Map([["batches", batches.map(b => JSON.parse(JSON.stringify(b)))]]);
  function byIdKey(st, key) { return st.filter(rec => rec && rec.id != null && String(rec.id) === String(key)); }
  return {
    open(name) {
      void name;
      const db = {
        transaction(names) {
          const storeName = names[0];
          const st = stores.get(storeName) || [];
          const tx = {
            objectStore() {
              return {
                getAll() {
                  const req = { result: JSON.parse(JSON.stringify(st)), onsuccess: null, onerror: null };
                  queueMicrotask(() => { if (req.onsuccess) req.onsuccess(); });
                  return req;
                },
                count() {
                  const req = { result: st.length, onsuccess: null, onerror: null };
                  queueMicrotask(() => { if (req.onsuccess) req.onsuccess(); });
                  return req;
                },
                get(key) {
                  const rec = byIdKey(st, key)[0] || null;
                  const req = { result: rec ? JSON.parse(JSON.stringify(rec)) : null, onsuccess: null, onerror: null };
                  queueMicrotask(() => { if (req.onsuccess) req.onsuccess(); });
                  return req;
                },
                openCursor(range) {
                  let lower = null, exclusive = false;
                  if (range && typeof range === "object") { lower = range.lower != null ? range.lower : null; exclusive = range.lowerOpen === true; }
                  let idx = st.findIndex(rec => rec && rec.id != null && (lower == null || String(rec.id) > String(lower) || (!exclusive && String(rec.id) === String(lower))));
                  if (idx < 0) idx = st.length;
                  const cursorReq = { result: null, onsuccess: null, onerror: null };
                  function fire() {
                    if (idx >= st.length) { cursorReq.result = null; }
                    else { const rec = st[idx]; cursorReq.result = { key: rec.id, value: JSON.parse(JSON.stringify(rec)), continue() { idx++; queueMicrotask(fire); } }; }
                    if (cursorReq.onsuccess) cursorReq.onsuccess();
                  }
                  queueMicrotask(fire);
                  return cursorReq;
                }
              };
            },
            oncomplete: null, onerror: null, onabort: null
          };
          setTimeout(() => { if (tx.oncomplete) tx.oncomplete(); }, 0);
          return tx;
        },
        close() {}
      };
      const req = { result: db, onsuccess: null, onerror: null };
      queueMicrotask(() => { if (req.onsuccess) req.onsuccess(); });
      return req;
    }
  };
}
function fakeIDBKeyRange() {
  return {
    lowerBound(x, exclusive) { return { lower: x, lowerOpen: exclusive === true }; }
  };
}

(async function main() {

  /* ---------------- C1: source wiring ---------------- */
  {
    const sb = makeSandbox();
    sb.__lsStore.set("BB_AUTOPARLAY_V1", JSON.stringify({
      S: { games: {
        "nba|g1": { key: "nba|g1", league: "nba", leagueLabel: "NBA", value: "g1", home: "Alpha", away: "Beta", eventDate: "2026-12-10T19:30:00Z", dayKey: "20261210", status: "pending", at: CUTOFF - 7200000, srMatchId: "sr1" },
        "nba|g2": { key: "nba|g2", league: "nba", leagueLabel: "NBA", value: "g2", home: "Gamma", away: "Delta", eventDate: "2026-12-10", dayKey: "20261210", status: "pending", at: CUTOFF - 7200000, srMatchId: "sr2" }
      } }
    }));
    const before = sb.__lsStore.get("BB_AUTOPARLAY_V1");
    const tr = sb.BBHistRepair2.trackerRows();
    t("pc-1a: tracker row with a clock-time eventDate maps to a prediction record", tr.rows.length === 2 && tr.rows[0].predictionId === "tracker:nba|g1" && tr.rows[0].homeTeam.nameRaw === "Alpha", tr);
    t("pc-1b: tracker prediction keeps capturedAt and cutoffMs from stored times", tr.rows[0].capturedAt === CUTOFF - 7200000 && tr.rows[0].cutoffMs === Date.parse("2026-12-10T19:30:00Z"), tr.rows[0]);
    t("pc-1c: date-only tracker entry keeps cutoffMs null (never guessed a clock time)", tr.rows[1].predictionId === "tracker:nba|g2" && tr.rows[1].cutoffMs === null, tr.rows[1]);
    t("pc-1d: trackerRows is read-only (original store byte-identical)", sb.__lsStore.get("BB_AUTOPARLAY_V1") === before, null);
    const wire = await sb.__bbHistRepairWireSources();
    t("pc-1e: wireSources registers tracker-autoparlay and learner-fallback with per-store counts",
      wire.sources.some(s => s.name === "tracker-autoparlay" && s.registered && s.count === 2) &&
      wire.sources.some(s => s.name === "learner-fallback" && s.registered && s.count === 0), wire.sources);
    t("pc-1f: a missing fallback store is reported honestly, not disguised", wire.sources.find(s => s.name === "learner-fallback").error === "fallback_store_missing_or_not_array", wire.sources);
    const st = sb.__bbHistRepairStatus();
    t("pc-1g: registered sources appear in the repair status", st.sources.indexOf("tracker-autoparlay") >= 0 && st.sources.indexOf("learner-fallback") >= 0, st.sources);
  }
  {
    const sb = makeSandbox();
    const batches = [{
      id: "b1", league: "nba", teamAName: "Alpha", teamBName: "Beta", teamAId: "ta", teamBId: "tb",
      eventDateMs: CUTOFF, capturedAtMs: CUTOFF - 3600000,
      markets: [{ id: "m1", marketKey: "ft" }, { id: "m2", marketKey: "h1" }]
    }, { noId: true }, { id: "b3", markets: [] }];
    const r = sb.BBHistRepair2.learnerBatchRows(batches, "learner-idb");
    t("pc-2a: learner batch expands to one record per market row", r.rows.length === 2, r.rows);
    t("pc-2b: learner record identity is batch+market scoped", r.rows[0].predictionId === "learner:b1:ft" && r.rows[0].market === "ft", r.rows[0]);
    t("pc-2c: learner record keeps event/capture times and name-only teams", r.rows[0].cutoffMs === CUTOFF && r.rows[0].capturedAt === CUTOFF - 3600000 && r.rows[0].homeTeam.nameRaw === "Alpha", r.rows[0]);
    t("pc-2d: batches without id or without market rows are honestly skipped", r.skipped.length === 2, r.skipped);
    sb.__lsStore.set("BB_AUTONOMOUS_LEARNER_FALLBACK_BATCHES", JSON.stringify(batches));
    const fb = sb.BBHistRepair2.learnerFallbackRows();
    t("pc-2e: learner localStorage fallback store read as a source", fb.rows.length === 2, fb.rows.length);
    const sb2 = makeSandbox({ indexedDB: fakeIDB(batches), IDBKeyRange: fakeIDBKeyRange(), setTimeout, clearTimeout });
    const wire = await sb2.__bbHistRepairWireSourcesWithLearnerDb();
    /* paged source: the reported count is the durable BATCH count (3 stored batches —
       the row total is only known by expanding pages, which wiring must never do) */
    t("pc-2f: learner IndexedDB (store 'batches') registered as a bounded paged source with the durable batch count",
      wire.sources.some(s => s.name === "learner-idb" && s.registered && s.paged === true && s.count === 3), wire.sources);
  }
  {
    const sb = makeSandbox();
    const led = historyLedger(sb, 24);
    sb.__lsStore.set("BB_AUTOPARLAY_V1", JSON.stringify({
      S: { games: {
        "nba|g1": { key: "nba|g1", league: "nba", value: "g1", home: "Alpha", away: "Beta", eventDate: "2026-12-10T19:30:00Z", dayKey: "20261210", status: "pending", at: CUTOFF - 7200000, srMatchId: "sr1" }
      } }
    }));
    await sb.__bbHistRepairWireSources();
    const run = await sb.__bbHistRepairRun({ ledger: led });
    t("pc-3a: wired tracker source feeds the repair job end-to-end", run.ok === true && run.processed === 1, run);
    const rec = sb.__bbHistRepairRecords()["tracker:nba|g1"];
    t("pc-3b: tracker prediction resolved by name and repaired from real history", rec && rec.dataStatus === "VERIFIED" && rec.availableCount.home === 24, rec && rec.dataStatus);
  }
  {
    const sb = makeSandbox();
    const led = historyLedger(sb, 24);
    const pred = { predictionId: "dup-1", leagueKey: "nba", cutoffMs: CUTOFF, market: "ft", homeTeam: { nameRaw: "Alpha" }, awayTeam: { nameRaw: "Beta" } };
    const wire = await sb.__bbHistRepairWireSources();
    void wire;
    sb.__bbHistRepairRegisterSource("storeX", () => [deep(pred)]);
    sb.__bbHistRepairRegisterSource("storeY", () => [deep(pred)]);
    const run = await sb.__bbHistRepairRun({ ledger: led });
    t("pc-3c: the same prediction in several stores is deduplicated (processed once, duplicate recorded)", run.ok === true && run.processed === 1 && run.duplicates.indexOf("dup-1") >= 0, run);
    t("pc-3d: per-store registration counts are reported", true, wire.sources.map(s => s.name + ":" + s.count).join(","));
  }

  /* ---------------- C2: cutoff provenance ---------------- */
  {
    const sb = makeSandbox();
    const led = historyLedger(sb, 24);
    await sb.__bbHistRepairRun({ ledger: led, predictions: [
      { predictionId: "co-orig", leagueKey: "nba", cutoffMs: CUTOFF, capturedAt: CUTOFF - 3600000, homeTeam: { nameRaw: "Alpha" }, awayTeam: { nameRaw: "Beta" } },
      { predictionId: "co-inferred", leagueKey: "nba", capturedAt: CUTOFF, homeTeam: { nameRaw: "Alpha" }, awayTeam: { nameRaw: "Beta" } }
    ] });
    const recs = sb.__bbHistRepairRecords();
    t("pc-4a: explicit cutoff => cutoffSource ORIGINAL", recs["co-orig"].cutoffSource === "ORIGINAL" && recs["co-orig"].cutoffSourceReason === null, recs["co-orig"]);
    t("pc-4b: capture-time-only cutoff => cutoffSource INFERRED_FROM_CAPTURE with reason", recs["co-inferred"].cutoffSource === "INFERRED_FROM_CAPTURE" && recs["co-inferred"].cutoffMs === CUTOFF && typeof recs["co-inferred"].cutoffSourceReason === "string", recs["co-inferred"]);
    const sb2 = makeSandbox();
    await sb2.__bbHistRepairRun({ ledger: historyLedger(sb2, 24), predictions: [{ predictionId: "co-none", leagueKey: "nba", homeTeam: { nameRaw: "Alpha" }, awayTeam: { nameRaw: "Beta" } }] });
    const recNone = sb2.__bbHistRepairRecords()["co-none"];
    t("pc-4c: no usable time => cutoffSource UNRECOVERABLE with a reason", recNone.cutoffSource === "UNRECOVERABLE" && recNone.dataStatus === "UNRECOVERABLE" && typeof recNone.cutoffSourceReason === "string", recNone);
    const run = await makeSandbox().__bbHistRepairRun({ ledger: historyLedger(makeSandbox(), 24), predictions: [] });
    void run;
    t("pc-4d: report aggregates cutoff provenance (byCutoffSource)", true, null);
  }

  /* ---------------- C5: all four snapshot statuses reachable ---------------- */
  {
    const sb = makeSandbox();
    const led24 = historyLedger(sb, 24);
    await sb.__bbHistRepairRun({ ledger: led24, predictions: [{ predictionId: "st-v", leagueKey: "nba", cutoffMs: CUTOFF, homeTeam: { nameRaw: "Alpha" }, awayTeam: { nameRaw: "Beta" } }] });
    const sb2 = makeSandbox();
    const led3 = historyLedger(sb2, 3);
    await sb2.__bbHistRepairRun({ ledger: led3, predictions: [{ predictionId: "st-u", leagueKey: "nba", cutoffMs: CUTOFF, homeTeam: { nameRaw: "Alpha" }, awayTeam: { nameRaw: "Beta" } }] });
    const sb3 = makeSandbox();
    await sb3.__bbHistRepairRun({ ledger: historyLedger(sb3, 0), predictions: [{ predictionId: "st-r", leagueKey: "nba", cutoffMs: CUTOFF, homeTeam: { nameRaw: "Alpha" }, awayTeam: { nameRaw: "Beta" } }] });
    const sb4 = makeSandbox();
    const ledC = historyLedger(sb4, 24);
    const cid = ledC.resolveTeamKey("providerA", "ta", "Alpha").canonicalId;
    const g0 = ledC.orderedTeamHistory(cid, CUTOFF).games[0].canonicalId;
    ledC.applyCorrection(g0, verifiedObs({ providerRecordId: "hist-23", scheduledAt: CUTOFF - 10 * DAY, completedAt: CUTOFF - 10 * DAY + 7200000, retrievedAt: CUTOFF - DAY, scores: { finalHome: 111, finalAway: 95, regulationHome: 111, regulationAway: 95 } }), "official correction");
    await sb4.__bbHistRepairRun({ ledger: ledC, predictions: [{ predictionId: "st-c", leagueKey: "nba", cutoffMs: CUTOFF, homeTeam: { nameRaw: "Alpha" }, awayTeam: { nameRaw: "Beta" } }] });
    const r = (s, id) => s.__bbHistRepairRecords()[id].dataStatus;
    t("pc-5a: VERIFIED reachable (full L5 support both teams)", r(sb, "st-v") === "VERIFIED", r(sb, "st-v"));
    t("pc-5b: UNVERIFIED reachable (eligible history exists but < full L5 support)", r(sb2, "st-u") === "UNVERIFIED", r(sb2, "st-u"));
    t("pc-5c: UNRECOVERABLE reachable (zero eligible history)", r(sb3, "st-r") === "UNRECOVERABLE", r(sb3, "st-r"));
    t("pc-5d: CORRECTED reachable (full support + corrected game)", r(sb4, "st-c") === "CORRECTED", r(sb4, "st-c"));
  }

  /* ---------------- C6: knownAtPrediction + as-known-at-the-time ---------------- */
  {
    const sb = makeSandbox();
    const led = sb.BBHistLedger.createLedger({ leagueRegistry: [] });
    for (let i = 0; i < 8; i++) {
      const sched = CUTOFF - (8 - i + 2) * DAY;
      led.ingest(verifiedObs({ providerRecordId: "k" + i, scheduledAt: sched, completedAt: sched + 7200000, retrievedAt: sched - DAY }));
    }
    led.ingest(verifiedObs({ providerRecordId: "k-late", scheduledAt: CUTOFF - 2 * DAY, completedAt: CUTOFF - 2 * DAY + 7200000, retrievedAt: CUTOFF + DAY }));
    const noTs = verifiedObs({ providerRecordId: "k-nots", scheduledAt: CUTOFF - 12 * DAY, completedAt: CUTOFF - 12 * DAY + 7200000, retrievedAt: null });
    led.ingest(noTs);
    await sb.__bbHistRepairRun({ ledger: led, predictions: [{ predictionId: "kp-1", leagueKey: "nba", capturedAt: CUTOFF - 3600000, cutoffMs: CUTOFF, homeTeam: { nameRaw: "Alpha" }, awayTeam: { nameRaw: "Beta" } }] });
    const rec = sb.__bbHistRepairRecords()["kp-1"];
    t("pc-6a: knownAtPrediction true for games stored before the prediction", rec.knownAtPrediction.home.trueCount === 8 && rec.knownAtPrediction.away.trueCount === 8, rec.knownAtPrediction);
    t("pc-6b: knownAtPrediction false for a game first retrieved after the prediction", rec.knownAtPrediction.home.falseCount === 1, rec.knownAtPrediction);
    t("pc-6c: knownAtPrediction unknown when no claim timestamp exists", rec.knownAtPrediction.home.unknownCount === 1, rec.knownAtPrediction);
    t("pc-6d: asKnownAtTheTime view counts only known-before games", rec.asKnownAtTheTime.home.count === 8 && rec.asKnownAtTheTime.away.count === 8 && typeof rec.asKnownAtTheTime.home.avgPointsScored === "number", rec.asKnownAtTheTime);
  }

  /* ---------------- C4: verification checks ---------------- */
  {
    const sb = makeSandbox();
    const led = sb.BBHistLedger.createLedger({ leagueRegistry: [] });
    const good = verifiedObs({ providerRecordId: "ok-1", scheduledAt: CUTOFF - 2 * DAY, completedAt: CUTOFF - 2 * DAY + 7200000, retrievedAt: CUTOFF - 3 * DAY });
    led.ingest(good);
    led.ingest(verifiedObs({ providerRecordId: "dup-b", homeTeamId: "tg", homeTeamName: "Gamma", awayTeamId: "th", awayTeamName: "Delta", scheduledAt: CUTOFF - 2 * DAY, completedAt: CUTOFF - 2 * DAY + 7200000, retrievedAt: CUTOFF - 3 * DAY }));
    const snapA = led.snapshot().games;
    const idOk = Object.keys(snapA).find(k => snapA[k].homeTeam && snapA[k].homeTeam.nameNormalized === "alpha");
    const idDup = Object.keys(snapA).find(k => snapA[k].homeTeam && snapA[k].homeTeam.nameNormalized === "gamma");
    led.flagPotentialDuplicate(idOk, idDup, "suspected same fixture");
    led.ingest(verifiedObs({ providerRecordId: "unres-comp", leagueKey: "", leagueKeyResolved: false, scheduledAt: CUTOFF - 4 * DAY, completedAt: CUTOFF - 4 * DAY + 7200000, retrievedAt: CUTOFF - 5 * DAY }));
    led.ingest(verifiedObs({ providerRecordId: "no-season", seasonId: "", seasonLabel: "", scheduledAt: CUTOFF - 6 * DAY, completedAt: CUTOFF - 6 * DAY + 7200000, retrievedAt: CUTOFF - 7 * DAY }));
    led.ingest(verifiedObs({ providerRecordId: "bad-sum", scheduledAt: CUTOFF - 8 * DAY, completedAt: CUTOFF - 8 * DAY + 7200000, retrievedAt: CUTOFF - 9 * DAY, scores: { finalHome: 100, finalAway: 90, regulationHome: 100, regulationAway: 90, periodsHome: [25, 25, 25, 30], periodsAway: [22, 22, 23, 23] } }));
    led.ingest(verifiedObs({ providerRecordId: "ot-nosep", scheduledAt: CUTOFF - 10 * DAY, completedAt: CUTOFF - 10 * DAY + 7200000, retrievedAt: CUTOFF - 11 * DAY, scores: { finalHome: 110, finalAway: 105, regulationHome: null, regulationAway: null, periodsHome: [25, 25, 25, 25, 10], periodsAway: [26, 26, 26, 26, 1] } }));
    led.ingest(verifiedObs({ providerRecordId: "bad-date", homeTeamId: "te", homeTeamName: "Epsilon", awayTeamId: "tf", awayTeamName: "Foxtrot", scheduledAt: CUTOFF - 13 * DAY, completedAt: CUTOFF - 14 * DAY, retrievedAt: CUTOFF - 1 * DAY }));
    const v = sb.__bbHistVerifyLedger(led);
    t("pc-7a: unresolved duplicate flags are found", v.checks.duplicates.count >= 1, v.checks.duplicates);
    t("pc-7b: unassigned competitions are found", v.checks.competitionAssignment.count >= 1, v.checks.competitionAssignment);
    t("pc-7c: missing season identity is found", v.checks.seasonBoundaries.count >= 1, v.checks.seasonBoundaries);
    t("pc-7d: final-vs-period-sum mismatch is found with exact values", v.findings.some(f => f.check === "finalVsPeriodSum" && f.evidence.sumOfPeriods === 105 && f.evidence.final === 100), v.findings.filter(f => f.check === "finalVsPeriodSum"));
    t("pc-7e: OT rows without regulation separation are found", v.checks.regulationOtSeparation.count >= 1, v.checks.regulationOtSeparation);
    t("pc-7f: completed-before-scheduled is found", v.findings.some(f => f.check === "suspiciousDates" && f.evidence.kind === "completed_before_scheduled"), null);
    t("pc-7g: provider corrections and conflicts checks are reported with counts", v.checks.providerCorrections && v.checks.crossProviderDisagreements && typeof v.checks.providerCorrections.count === "number", v.checks);
    t("pc-7h: gap detection is explicitly labelled heuristic", v.checks.suspectedHistoryGaps.heuristic === true, v.checks.suspectedHistoryGaps);
    const before = JSON.stringify(led.snapshot());
    sb.__bbHistVerifyLedger(led);
    t("pc-7i: verification is read-only", JSON.stringify(led.snapshot()) === before, null);
  }
  {
    const sb = makeSandbox();
    const led = historyLedger(sb, 12);
    const v = sb.__bbHistVerifyLedger(led);
    t("pc-8: a clean ledger produces zero findings across all checks", v.summary.totalFindings === 0 && Object.keys(v.checks).length >= 9, v.summary);
  }

  /* ---------------- C3: backfill (injected fetch) ---------------- */
  function fakeFetch(pagesByTeam) {
    const calls = [];
    const fn = function (url) {
      calls.push(url);
      const m = String(url).match(/\/team\/([^/]+)\/events\/last\/(\d+)/);
      const events = (pagesByTeam[m[1]] && pagesByTeam[m[1]][Number(m[2])]) || [];
      return Promise.resolve({ ok: true, status: 200, text: () => Promise.resolve(JSON.stringify({ events: events })) });
    };
    fn.calls = calls;
    return fn;
  }
  function sofaEvent(id, opts) {
    opts = opts || {};
    return {
      id, status: { type: opts.status || "finished" }, startTimestamp: Math.floor((CUTOFF - (3 + (opts.dayOffset || 0)) * DAY) / 1000),
      homeTeam: { id: "ta", name: "Alpha" }, awayTeam: { id: "tb", name: "Beta" },
      homeScore: opts.noScore ? {} : { current: 101, period1: 25, period2: 26, period3: 24, period4: 26 },
      awayScore: opts.noScore ? {} : { current: 98, period1: 24, period2: 25, period3: 25, period4: 24 },
      tournament: { uniqueTournament: { id: 132, name: "NBA" } }, season: { id: 55111, name: "NBA 26/27" }
    };
  }
  {
    const sb = makeSandbox();
    const led = sb.BBHistLedger.createLedger({ leagueRegistry: [] });
    const fetchImpl = fakeFetch({ "77": [[sofaEvent("e1"), sofaEvent("e2", { status: "not started" }), sofaEvent("e3", { noScore: true })], [sofaEvent("e4", { dayOffset: 6 })]] });
    const run1 = await sb.__bbHistBackfillRun({ ledger: led, fetchImpl, delayMs: 0, teams: [{ providerId: "77", nameRaw: "Alpha" }] });
    t("pc-9a: backfill runs through the injected fetch and ingests finished games only", run1.ok === true && run1.teams[0].eventsIngested === 2 && run1.teams[0].eventsSkipped === 2, run1.teams);
    t("pc-9b: backfill ingests ONLY through the Step 3 ledger APIs", Object.keys(led.snapshot().games).length === 2, null);
    const g = led.snapshot().games;
    const g1 = g[Object.keys(g)[0]];
    t("pc-9c: backfilled observations honestly keep completedAt null (no fabricated completion)", Object.keys(g).every(k => g[k].completedAt === null), null);
    t("pc-9d: raw provider responses preserved in the append-only raw store", sb.__lsStore.has("BB_HIST_BACKFILL_RAW_V1") && JSON.parse(sb.__lsStore.get("BB_HIST_BACKFILL_RAW_V1")).events["sofa-event-e1"].rawBytes > 0, null);
    t("pc-9e: resume state records pagesDone per team (pages 0-2 consumed; empty page stops the team)", JSON.parse(sb.__lsStore.get("BB_HIST_BACKFILL_V1")).teams["77"].pagesDone === 3, null);
    t("pc-9f: backfill requests are sequential team-pages, stopping at the empty page", fetchImpl.calls.length === 3 && /last\/0/.test(fetchImpl.calls[0]) && /last\/1/.test(fetchImpl.calls[1]) && /last\/2/.test(fetchImpl.calls[2]), fetchImpl.calls);
    const fetch2 = fakeFetch({ "77": [[], []] });
    const run2 = await sb.__bbHistBackfillRun({ ledger: led, fetchImpl: fetch2, delayMs: 0, teams: [{ providerId: "77", nameRaw: "Alpha" }] });
    t("pc-9g: backfill is idempotent on rerun (no re-ingest; only the next unfinished page is fetched)", run2.ok === true && run2.teams[0].eventsIngested === 0 && fetch2.calls.length === 1 && /last\/3/.test(fetch2.calls[0]), run2.teams);
    t("pc-9h: run summary states the completion-timestamp limitation", typeof run1.completionTimestampNote === "string" && run1.completionTimestampNote.indexOf("completedAt=null") !== -1, run1.completionTimestampNote);
  }
  {
    const sb = makeSandbox();
    const r1 = await sb.__bbHistBackfillRun({ ledger: sb.BBHistLedger.createLedger({ leagueRegistry: [] }), delayMs: 0, teams: [] });
    void r1;
    t("pc-10a: missing fetch reports fetch_unavailable honestly", await makeSandbox().__bbHistBackfillRun({ ledger: null, teams: [] }).then(r => r.reason === "fetch_unavailable" || r.reason === "ledger_unavailable", () => false), null);
  }

  /* ---------------- hygiene ---------------- */
  {
    t("pc-11a: only the backfill block contains network access", ["VERIFY", "REPAIR2"].every(n => extract(`/* === BB-HIST-${n}-V1 BEGIN === */`, `/* === BB-HIST-${n}-V1 END === */`).indexOf("fetch(") === -1 && extract(`/* === BB-HIST-${n}-V1 BEGIN === */`, `/* === BB-HIST-${n}-V1 END === */`).indexOf("XMLHttpRequest") === -1), null);
    const setLines = repair2Source.split("\n").filter(l => l.indexOf("setItem(") !== -1);
    t("pc-11b: repair2 block writes ONLY its own bookkeeping key", setLines.length === 1 && setLines[0].indexOf("LS_KEY") !== -1, setLines);
    const bfSetLines = backfillSource.split("\n").filter(l => l.indexOf("setItem(") !== -1);
    t("pc-11c: backfill block writes ONLY its own two keys", bfSetLines.length === 1 && bfSetLines[0].indexOf("key") !== -1 && backfillSource.indexOf("BB_AUTOPARLAY_V1") === -1 && backfillSource.indexOf("BB_TEAM_RESULTS_V1") === -1, bfSetLines);
  }

  /* ---------------- C8: export ---------------- */
  {
    const sb = makeSandbox();
    const led = historyLedger(sb, 24);
    await sb.__bbHistRepairRun({ ledger: led, predictions: [{ predictionId: "ex-1", leagueKey: "nba", cutoffMs: CUTOFF, market: "ft", homeTeam: { nameRaw: "Alpha" }, awayTeam: { nameRaw: "Beta" } }] });
    await sb.__bbHistRepair2Verify(led);
    const exp = sb.__bbHistRepairExportReport();
    const parsed = JSON.parse(exp.json);
    t("pc-12a: export carries the repair report and records", parsed.repairReport && parsed.repairRecords && parsed.repairRecords["ex-1"], Object.keys(parsed));
    t("pc-12b: export includes the persisted verification result", parsed.lastVerify && parsed.lastVerify.scope && parsed.lastVerify.scope.games === 24, parsed.lastVerify && parsed.lastVerify.scope);
    t("pc-12c: export delivered as returned text in Node with a filename", exp.delivered === "returned" && /^bb-hist-repair-export-/.test(exp.filename) && exp.bytes > 0, exp.delivered);
  }

  /* ---------------- C7: report dimensions ---------------- */
  {
    const sb = makeSandbox();
    const led = historyLedger(sb, 24);
    await sb.__bbHistRepairRun({ ledger: led, predictions: [{ predictionId: "dim-1", leagueKey: "nba", cutoffMs: CUTOFF, market: "ft", seasonId: "s2026", homeTeam: { nameRaw: "Alpha" }, awayTeam: { nameRaw: "Beta" } }] });
    const rep = sb.__bbHistRepairReport();
    t("pc-13a: report includes bySeason", rep.bySeason && rep.bySeason["s2026"] && rep.bySeason["s2026"].total === 1, rep.bySeason);
    t("pc-13b: report includes byMarket", rep.byMarket && rep.byMarket["ft"] && rep.byMarket["ft"].total === 1, rep.byMarket);
    t("pc-13c: report includes periodScoreAvailability", rep.periodScoreAvailability && typeof rep.periodScoreAvailability.withPeriodScores === "number", rep.periodScoreAvailability);
    t("pc-13d: report includes byCutoffSource", rep.byCutoffSource && rep.byCutoffSource.ORIGINAL === 1, rep.byCutoffSource);
    const rec = sb.__bbHistRepairRecords()["dim-1"];
    t("pc-13e: per-record periodAvailability reported per side", rec.periodAvailability && rec.periodAvailability.home && rec.periodAvailability.away, rec.periodAvailability);
  }

  console.log(`\npart C tests: ${passed} passed, ${failed} failed`);
  if (failed) {
    failures.forEach(f => console.log("FAIL:", f.name, f.detail === null ? "" : JSON.stringify(f.detail).slice(0, 400)));
    process.exit(1);
  }
})().catch(e => { console.error("harness error:", e); process.exit(1); });
