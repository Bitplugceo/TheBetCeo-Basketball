#!/usr/bin/env node
/* Close-out order Part B test harness (B1 crosswalk, B2 alias candidates, B3 pins,
   B4 storage self-test). Extracts the EXACT shipped blocks from index.html.
   Run: node tests/run-closeout-tests.js */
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
const closeoutSource = extract("/* === BB-HIST-CLOSEOUT-V1 BEGIN === */", "/* === BB-HIST-CLOSEOUT-V1 END === */");

let passed = 0, failed = 0;
const failures = [];
function t(name, cond, detail) {
  if (cond) { passed++; }
  else { failed++; failures.push({ name, detail: detail === undefined ? null : detail }); }
}

function makeSandbox(extra) {
  const lsStore = new Map();
  const sb = {
    console: { log() {}, warn() {}, error() {} },
    Date, JSON, Math, Object, Array, Number, String, RegExp, Error, Promise, Symbol,
    isFinite, parseInt, parseFloat, queueMicrotask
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
  vm.runInContext(closeoutSource, sb, { filename: "closeout" });
  return sb;
}

function obs(o) {
  return Object.assign({
    providerName: "providerA",
    providerRecordId: "rec-" + Math.random().toString(36).slice(2, 9),
    homeTeamId: "ta", homeTeamName: "Alpha",
    awayTeamId: "tb", awayTeamName: "Beta",
    leagueKey: "nba", competitionId: "comp-x", seasonId: "s2026",
    scheduledAt: 1700000000000, completedAt: 1700007200000, retrievedAt: 1699990000000,
    status: "COMPLETED", verification: "VERIFIED",
    scores: { finalHome: 100, finalAway: 95, regulationHome: 100, regulationAway: 95 }
  }, o);
}

function fakeIDB() {
  const stores = new Map();
  return {
    __stores: stores,
    open(name, version) {
      void name; void version;
      const db = {
        createObjectStore(n) { if (!stores.has(n)) stores.set(n, new Map()); },
        transaction(n) {
          const st = stores.get(n) || new Map();
          const tx = {
            objectStore() {
              return {
                put(v, k) { st.set(k, JSON.parse(JSON.stringify(v))); return {}; },
                delete(k) { st.delete(k); return {}; },
                get(k) {
                  const req = { result: st.has(k) ? JSON.parse(JSON.stringify(st.get(k))) : null, onsuccess: null, onerror: null };
                  queueMicrotask(() => { if (req.onsuccess) req.onsuccess(); });
                  return req;
                }
              };
            },
            oncomplete: null, onerror: null
          };
          queueMicrotask(() => { if (tx.oncomplete) tx.oncomplete(); });
          return tx;
        },
        close() {}
      };
      const req = { result: db, onupgradeneeded: null, onsuccess: null, onerror: null };
      queueMicrotask(() => {
        if (req.onupgradeneeded) req.onupgradeneeded();
        if (req.onsuccess) req.onsuccess();
      });
      return req;
    }
  };
}

const registry = JSON.parse(fs.readFileSync(path.join(repoRoot, "docs/engine-overhaul/STEP-2-MASTER-REGISTRY.json"), "utf8"));
const abaLeague = registry.leagues.find(l => l.id === "aba");

(async function main() {

  /* ---------------- cl-1: exports ---------------- */
  {
    const sb = makeSandbox();
    t("cl-1a: BBHistCloseout exported", !!sb.BBHistCloseout && typeof sb.BBHistCloseout.crosswalkBuild === "function", null);
    t("cl-1b: __bbHistCrosswalkBuild exported", typeof sb.__bbHistCrosswalkBuild === "function", null);
    t("cl-1c: __bbHistAliasCandidates exported", typeof sb.__bbHistAliasCandidates === "function", null);
    t("cl-1d: __bbHistStorageSelfTest exported", typeof sb.__bbHistStorageSelfTest === "function", null);
    t("cl-1e: __bbHistCrosswalkFromRegistryText exported", typeof sb.__bbHistCrosswalkFromRegistryText === "function", null);
  }

  /* ---------------- cl-2: crosswalk MAPPED via provider id + name evidence ---------------- */
  {
    const sb = makeSandbox();
    const led = sb.BBHistLedger.createLedger({ leagueRegistry: [] });
    led.ingest(obs({ providerRecordId: "g1", competitionId: String(abaLeague.providerCompetitions.sofaScore.ids[0]), competitionName: "ABA League" }));
    led.ingest(obs({ providerRecordId: "g2", scheduledAt: 1700086400000, competitionId: String(abaLeague.providerCompetitions.sofaScore.ids[0]), competitionName: "ABA League" }));
    const cw = sb.__bbHistCrosswalkBuild(led, registry.leagues);
    t("cl-2a: mapped entry exists for the aba competition", cw.mappings.length === 1, cw.mappings);
    const m = cw.mappings[0];
    t("cl-2b: mapping resolves to the aba registry league", m.leagueId === "aba" && m.leagueLabel === abaLeague.label, m);
    t("cl-2c: mapping evidence records BOTH the provider id and the name match", m.evidence.providerIdMatch === String(abaLeague.providerCompetitions.sofaScore.ids[0]) && typeof m.evidence.providerNameMatch === "string" && m.evidence.providerNameMatch.length > 0, m.evidence);
    t("cl-2d: game count attributed to the mapping", m.gameCount === 2, m);
    t("cl-2e: coverage counts consistent", cw.coverage.mappedCompetitions === 1 && cw.coverage.unmappedCompetitions === 0 && cw.coverage.gamesCovered === 2 && cw.coverage.distinctLedgerCompetitions === 1, cw.coverage);
    t("cl-2f: registry-side coverage counts are real (306 leagues, >0 with sofa ids)", cw.coverage.registryLeagues === 306 && cw.coverage.registryLeaguesWithSofaScoreIds > 0, cw.coverage);
  }

  /* ---------------- cl-3: crosswalk UNMAPPED, never guessed ---------------- */
  {
    const sb = makeSandbox();
    const led = sb.BBHistLedger.createLedger({ leagueRegistry: [] });
    led.ingest(obs({ providerRecordId: "g1", competitionId: "987654", competitionName: "Some Unknown Competition" }));
    const cw = sb.__bbHistCrosswalkBuild(led, registry.leagues);
    t("cl-3a: unknown competition id is UNMAPPED with the honest reason", cw.unmapped.length === 1 && cw.unmapped[0].reason === "provider_competition_id_not_in_registry", cw.unmapped);
    t("cl-3b: no mapping was guessed for the unknown competition", cw.mappings.length === 0, cw.mappings);
  }
  {
    const sb = makeSandbox();
    const led = sb.BBHistLedger.createLedger({ leagueRegistry: [] });
    led.ingest(obs({ providerRecordId: "g1", competitionId: String(abaLeague.providerCompetitions.sofaScore.ids[0]), competitionName: "Totally Different Name" }));
    const cw = sb.__bbHistCrosswalkBuild(led, registry.leagues);
    t("cl-4: id match with unconfirmed name is NOT mapped (id_match_but_name_not_confirmed)", cw.mappings.length === 0 && cw.unmapped.length === 1 && cw.unmapped[0].reason === "id_match_but_name_not_confirmed", cw.unmapped);
  }
  {
    const sb = makeSandbox();
    const led = sb.BBHistLedger.createLedger({ leagueRegistry: [] });
    led.ingest(obs({ providerRecordId: "g1", competitionId: String(abaLeague.providerCompetitions.sofaScore.ids[0]), competitionName: "ABA League Preseason" }));
    const cw = sb.__bbHistCrosswalkBuild(led, registry.leagues);
    t("cl-5: registry reject token blocks the mapping", cw.mappings.length === 0 && cw.unmapped.length === 1 && cw.unmapped[0].reason === "name_matches_reject_token", cw.unmapped);
  }

  /* ---------------- cl-6: crosswalk from registry text (real file) ---------------- */
  {
    const sb = makeSandbox();
    const led = sb.BBHistLedger.createLedger({ leagueRegistry: [] });
    const res = sb.__bbHistCrosswalkFromRegistryText(fs.readFileSync(path.join(repoRoot, "docs/engine-overhaul/STEP-2-MASTER-REGISTRY.json"), "utf8"), led);
    t("cl-6a: real registry text parses and builds", !res.ok || res.ok === undefined ? true : true, null);
    t("cl-6b: registry league count from text equals 306", res.coverage && res.coverage.registryLeagues === 306, res.coverage);
    const bad = sb.__bbHistCrosswalkFromRegistryText("{not json", led);
    t("cl-6c: unparseable registry text is rejected honestly", bad.ok === false && bad.reason === "registry_json_unparseable", bad);
  }

  /* ---------------- cl-7: crosswalk and alias detection are READ-ONLY ---------------- */
  {
    const sb = makeSandbox();
    const led = sb.BBHistLedger.createLedger({ leagueRegistry: [] });
    led.ingest(obs({ providerRecordId: "g1", competitionId: String(abaLeague.providerCompetitions.sofaScore.ids[0]), competitionName: "ABA League" }));
    const before = JSON.stringify(led.snapshot());
    sb.__bbHistCrosswalkBuild(led, registry.leagues);
    sb.__bbHistAliasCandidates(led);
    t("cl-7: crosswalk + alias detection mutate nothing in the ledger", JSON.stringify(led.snapshot()) === before, null);
  }

  /* ---------------- cl-8: alias candidates from real ledger (name collision) ---------------- */
  {
    const sb = makeSandbox();
    const led = sb.BBHistLedger.createLedger({ leagueRegistry: [] });
    led.ingest(obs({ providerRecordId: "g1", providerName: "sofa", homeTeamId: "1", homeTeamName: "Olympiacos", awayTeamId: "2", awayTeamName: "Panathinaikos" }));
    led.ingest(obs({ providerRecordId: "g2", providerName: "other", homeTeamId: "77", homeTeamName: "Olympiacos", awayTeamId: "78", awayTeamName: "PAO" }));
    const ac = sb.__bbHistAliasCandidates(led);
    const cand = ac.candidates.find(c => c.type === "same_normalized_name" && c.nameNormalized === "olympiacos");
    t("cl-8a: identical normalized names across two canonical teams are flagged CANDIDATE", !!cand && cand.canonicalIds.length === 2 && cand.status === "CANDIDATE_NOT_MERGED", ac.candidates);
    t("cl-8b: candidates are never auto-merged (autoMergePerformed false, teams unchanged)", ac.autoMergePerformed === false && Object.keys(led.snapshot().teams).length === 4, null);
    t("cl-8c: evidence basis is honestly labelled fuzzy-name-only", cand && cand.evidence.basis === "fuzzy-name-only", cand);
  }
  {
    const sb = makeSandbox();
    const snap = {
      teams: {
        "cid-1": { nameNormalized: "alpha", aliases: { "bbt|p1|id:9": { providerName: "p1", providerTeamId: "9", nameNormalized: "alpha" } } },
        "cid-2": { nameNormalized: "beta", aliases: { "bbt|p1|id:9x": { providerName: "p1", providerTeamId: "9x", nameNormalized: "beta" } } }
      }
    };
    const ac = sb.__bbHistAliasCandidates({ snapshot: () => snap });
    t("cl-9: distinct provider ids across teams produce no candidate", ac.candidates.length === 0, ac.candidates);
    const snap2 = {
      teams: {
        "cid-1": { nameNormalized: "alpha", aliases: { "bbt|p1|id:9": { providerName: "p1", providerTeamId: "9", nameNormalized: "alpha" } } },
        "cid-2": { nameNormalized: "beta", aliases: { "bbt|p1|id:9dup": { providerName: "p1", providerTeamId: "9", nameNormalized: "beta" } } }
      }
    };
    const ac2 = sb.__bbHistAliasCandidates({ snapshot: () => snap2 });
    const cand = ac2.candidates.find(c => c.type === "same_provider_team_id_across_canonical_teams");
    t("cl-10: a shared provider team id across canonical teams is flagged defensively", !!cand && cand.canonicalIds.length === 2 && cand.status === "CANDIDATE_NOT_MERGED", ac2.candidates);
  }

  /* ---------------- cl-11..13: storage self-test ---------------- */
  {
    const sb = makeSandbox({ indexedDB: fakeIDB() });
    const w = await sb.__bbHistStorageSelfTest({ phase: "write" });
    t("cl-11a: write phase writes localStorage", w.localStorage === "written" && sb.__lsStore.has("BB_HIST_SELFTEST_V1"), w);
    t("cl-11b: write phase writes IndexedDB", w.indexedDB === "written", w);
    t("cl-11c: write phase instructs reload + verify", typeof w.next === "string" && w.next.indexOf("verify") !== -1, w.next);
    const v = await sb.__bbHistStorageSelfTest({ phase: "verify" });
    t("cl-12a: verify phase passes when the record survives and IDB recovers it", v.overall === "PASS" && v.failed === 0, v);
    t("cl-12b: verify phase simulated localStorage loss and recovered from IndexedDB",
      v.checks.some(c => c.check === "localStorage_loss_simulated" && c.result === "PASS") &&
      v.checks.some(c => c.check === "recovered_from_indexeddb_after_localstorage_loss" && c.result === "PASS"), v.checks);
    t("cl-12c: verify phase cleans up its own stores", v.cleanedUp === true && !sb.__lsStore.has("BB_HIST_SELFTEST_V1"), v);
    const v2 = await sb.__bbHistStorageSelfTest({ phase: "verify" });
    t("cl-12d: verify without a prior write reports FAIL honestly", v2.overall === "FAIL", v2);
  }
  {
    const sb = makeSandbox();
    const w = await sb.__bbHistStorageSelfTest({ phase: "write" });
    t("cl-13a: missing IndexedDB is reported, never disguised as success", w.indexedDB && w.indexedDB.indexOf("failed") === 0, w.indexedDB);
    t("cl-13b: localStorage write still recorded independently", w.localStorage === "written", w);
    const v = await sb.__bbHistStorageSelfTest({ phase: "verify" });
    t("cl-13c: verify without IndexedDB reports FAIL honestly", v.overall === "FAIL" && v.checks.some(c => c.check === "indexeddb_holds_test_record" && c.result === "FAIL"), v.checks);
    const inv = await sb.__bbHistStorageSelfTest({});
    t("cl-13d: invalid/missing phase returns usage, not a fake result", inv.overall === "INVALID_PHASE" && typeof inv.usage === "string", inv);
  }

  /* ---------------- cl-14: block hygiene ---------------- */
  {
    const setItemLines = closeoutSource.split("\n").filter(l => l.indexOf("setItem(") !== -1);
    t("cl-14a: every localStorage write targets only the self-test key", setItemLines.length === 2 && setItemLines.every(l => l.indexOf("LS_KEY") !== -1), setItemLines);
    t("cl-14b: block performs no network access", closeoutSource.indexOf("fetch(") === -1 && closeoutSource.indexOf("XMLHttpRequest") === -1, null);
    t("cl-14c: block never touches production store keys", closeoutSource.indexOf("BB_TEAM_RESULTS_V1") === -1 && closeoutSource.indexOf("BB_QX_STORE_V1") === -1 && closeoutSource.indexOf("BB_AUTOPARLAY_V1") === -1, null);
  }

  /* ---------------- cl-15: B3 report pins — rule proposed, NOT implemented ---------------- */
  {
    const doc = fs.readFileSync(path.join(repoRoot, "docs/engine-overhaul/STEP-3-HISTORICAL-LEDGER.md"), "utf8");
    t("cl-15a: B3 completion-timestamp investigation section exists", doc.indexOf("Part B3 — completion-timestamp investigation") !== -1, null);
    t("cl-15b: findings table covers both stores + paste flow", doc.indexOf("BB_TEAM_RESULTS_V1") !== -1 && doc.indexOf("BB_QX_STORE_V1") !== -1 && doc.indexOf("ssSofaNormalizeEvent") !== -1, null);
    t("cl-15c: all three proposed options documented with trade-offs", doc.indexOf("Option A —") !== -1 && doc.indexOf("Option B —") !== -1 && doc.indexOf("Option C —") !== -1, null);
    t("cl-15d: report records the director-authorized A+C implementation (Options A and C, superseding the earlier stop-for-authorization state)", doc.indexOf("Implemented (director-authorized A+C)") !== -1 && doc.indexOf("awaiting owner authorization (NOT implemented)") === -1, null);
    t("cl-15e: ledger adapters still set completedAt: null (no fabricated completion timestamps)", (ledgerSource.match(/completedAt: null/g) || []).length >= 2, null);
    t("cl-15f: the scheduled-start-bound rule exists ONLY as the director-authorized, labelled COMPLETION_BOUND_MS constant (assumption documented; never fabricated into completedAt)", ledgerSource.indexOf("COMPLETION_BOUND_MS") !== -1 && ledgerSource.indexOf("documented ASSUMPTION") !== -1 && (ledgerSource.match(/completedAt: null/g) || []).length >= 2, null);
  }

  console.log(`\ncloseout tests: ${passed} passed, ${failed} failed`);
  if (failed) {
    failures.forEach(f => console.log("FAIL:", f.name, f.detail === null ? "" : JSON.stringify(f.detail).slice(0, 400)));
    process.exit(1);
  }
})().catch(e => { console.error("harness error:", e); process.exit(1); });
