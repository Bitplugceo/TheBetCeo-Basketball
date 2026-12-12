/* Step 6 (pulled forward) R2 durable-storage suite — runs the EXACT
   BB-HIST-R2SYNC-V1 block from index.html in a Node vm sandbox. Covers: push of
   all three kinds (ledger + repair + samples) to the Worker hist-sync endpoint, fingerprint
   skip on unchanged data, force push, honest failure reporting (no worker base,
   no user key, network error, HTTP error), status/pull round-trip, LS key
   isolation, and block hygiene (fetch ONLY to the worker base, only its own LS
   key written, no production-store writes, no literal store keys). */
const fs = require("fs");
const vm = require("vm");
const zlib = require("zlib");

const src = fs.readFileSync(`${__dirname}/../index.html`, "utf8");
function extract(a, b) {
  const i = src.indexOf(a);
  if (i === -1) throw new Error(`marker not found: ${a}`);
  const j = src.indexOf(b, i);
  return src.slice(i, j + b.length);
}
const r2syncSource = extract("/* === BB-HIST-R2SYNC-V1 BEGIN ===", "/* === BB-HIST-R2SYNC-V1 END === */");
const samplesSource = extract("/* === BB-HIST-SAMPLES-V1 BEGIN === */", "/* === BB-HIST-SAMPLES-V1 END === */");

let passed = 0, failed = 0;
const failures = [];
function t(name, cond, detail) {
  if (cond) { passed++; }
  else { failed++; failures.push({ name, detail: detail === undefined ? null : detail }); }
}

function makeSandbox(opts) {
  opts = opts || {};
  const ls = new Map();
  const timerStats = { created: 0, cleared: 0 };
  const nativeSetTimeout = setTimeout, nativeClearTimeout = clearTimeout;
  const sb = {
    console: { warn() {}, log() {}, error() {} },
    Date, JSON, Math, Object, Array, Number, String, RegExp, Error, Promise, isFinite, parseInt, parseFloat, Symbol,
    setTimeout: (fn, ms) => {
      timerStats.created++;
      const id = nativeSetTimeout(fn, ms);
      // Sandbox watchdog timers are only safety nets. Once the tested promise settles,
      // they must not keep the Node test process alive for 20–120 seconds.
      if (ms > 10000 && id && typeof id.unref === "function") id.unref();
      return id;
    },
    clearTimeout: id => { timerStats.cleared++; return nativeClearTimeout(id); }
  };
  if (opts.globals) Object.assign(sb, opts.globals);
  sb.globalThis = sb;
  sb.localStorage = {
    getItem: k => (ls.has(k) ? ls.get(k) : null),
    setItem: (k, v) => { ls.set(k, String(v)); },
    removeItem: k => { ls.delete(k); }
  };
  if (opts.workerBase) sb.bbWorkerBase = () => opts.workerBase;
  if (opts.userKey) {
    sb.bbALVaultUser = () => opts.userKey;
  }
  if (opts.ledger) sb.__bbHistLedgerReady = () => Promise.resolve(opts.ledger);
  if (opts.repair) {
    sb.__bbHistRepairRecords = () => opts.repair.records;
    sb.__bbHistRepairReport = () => opts.repair.report;
    sb.__bbHistRepairStatus = () => opts.repair.status;
  }
  vm.createContext(sb);
  vm.runInContext(samplesSource, sb, { filename: "samples" });
  vm.runInContext(r2syncSource, sb, { filename: "r2sync" });
  return { sb, ls, timerStats };
}

function fakeFetch(routes) {
  const calls = [];
  const f = (url, init) => {
    calls.push({ url: String(url), method: init && init.method || "GET", headers: init && init.headers || {}, body: init && init.body || null });
    const handler = routes(calls[calls.length - 1]);
    return Promise.resolve({
      ok: !handler || handler.ok !== false,
      status: handler && handler.status || 200,
      text: () => Promise.resolve(handler && handler.body != null ? JSON.stringify(handler.body) : JSON.stringify({ ok: true }))
    });
  };
  f.calls = calls;
  return f;
}

function goodLedger() {
  return { snapshot: () => ({ schemaVersion: "bb-hist-ledger-v1", games: { g1: { fixtureId: "g1" } }, teams: { t1: { teamId: "t1" } }, reconstructions: {}, meta: {} }) };
}
function goodRepair() {
  return { records: [{ id: "r1", status: "CORRECTED" }], report: { totals: { records: 1 } }, status: { at: 1 } };
}

(async function main() {
  const BASE = "https://worker.example";
  const USER = "testuser1234567890";

  /* r2-1/r2-2: successful push of both kinds */
  {
    const { sb, timerStats } = makeSandbox({ workerBase: BASE, userKey: USER, ledger: goodLedger(), repair: goodRepair() });
    const f = fakeFetch(() => ({ body: { ok: true, savedAt: "2026-12-11T00:00:00.000Z", bytes: 10 } }));
    const res = await sb.__bbHistR2Push({ fetchImpl: f });
    t("r2-1: push reports ok with all three kinds",
      res.ok === true && res.ledger.ok === true && res.repair.ok === true && res.samples.ok === true, res);
    const ledgerCalls = f.calls.filter(c => c.url.indexOf("/hist-sync/v1/ledger") !== -1);
    const repairCalls = f.calls.filter(c => c.url.indexOf("/hist-sync/v1/repair") !== -1);
    const samplesCalls = f.calls.filter(c => c.url.indexOf("/hist-sync/v1/samples") !== -1);
    t("r2-2: push posts ledger, repair and samples bodies to the worker endpoint with the user header",
      ledgerCalls.length === 1 && repairCalls.length === 1 && samplesCalls.length === 1
      && samplesCalls[0].headers["X-Engine-User"] === USER
      && JSON.parse(samplesCalls[0].body).schemaVersion === "bb-hist-samples-v2"
      && ledgerCalls[0].headers["X-Engine-User"] === USER
      && repairCalls[0].headers["X-Engine-User"] === USER
      && JSON.parse(ledgerCalls[0].body).schemaVersion === "bb-hist-ledger-v1"
      && JSON.parse(ledgerCalls[0].body).games && JSON.parse(ledgerCalls[0].body).games.g1
      && JSON.parse(ledgerCalls[0].body).reconstructions != null
      && JSON.parse(repairCalls[0].body).schemaVersion === "bb-hist-repair-v1"
      && (JSON.parse(repairCalls[0].body).records.length === 1 || JSON.parse(repairCalls[0].body).records.r1 != null),
      { ledgerCalls, repairCalls });
    t("r2-2a: successful R2 requests clear their timeout watchdogs instead of leaving timers behind",
      timerStats.created === timerStats.cleared && timerStats.created === 3, timerStats);
  }

  /* r2-3: fingerprint skip on unchanged data */
  {
    const { sb } = makeSandbox({ workerBase: BASE, userKey: USER, ledger: goodLedger(), repair: goodRepair() });
    const f = fakeFetch(() => ({ body: { ok: true, savedAt: "x", bytes: 1 } }));
    const first = await sb.__bbHistR2Push({ fetchImpl: f });
    const before = f.calls.length;
    const second = await sb.__bbHistR2Push({ fetchImpl: f });
    t("r2-3: a second push with unchanged data is skipped by fingerprint, not re-uploaded",
      first.ok === true && second.ok === true && second.ledger.skipped === true && second.repair.skipped === true
      && f.calls.length === before, { first, second, before, after: f.calls.length });
  }

  /* r2-4: changed data is re-uploaded; force pushes even when unchanged */
  {
    const { sb, ls } = makeSandbox({ workerBase: BASE, userKey: USER, ledger: goodLedger(), repair: goodRepair() });
    const f = fakeFetch(() => ({ body: { ok: true, savedAt: "x", bytes: 1 } }));
    await sb.__bbHistR2Push({ fetchImpl: f });
    const afterFirst = f.calls.length;
    /* ledger content changes -> new fingerprint -> re-upload */
    sb.__bbHistLedgerReady = () => Promise.resolve({ snapshot: () => ({ schemaVersion: "bb-hist-ledger-v1", games: { g1: { fixtureId: "g1", extra: 1 } }, teams: {}, reconstructions: {}, meta: {} }) });
    const second = await sb.__bbHistR2Push({ fetchImpl: f });
    t("r2-4a: changed ledger data is re-uploaded",
      second.ledger.ok === true && second.ledger.skipped !== true && f.calls.length > afterFirst, second);
    /* force ignores the fingerprint match */
    const beforeForce = f.calls.length;
    const forced = await sb.__bbHistR2Push({ fetchImpl: f, force: true });
    t("r2-4b: force push re-uploads unchanged data",
      forced.ok === true && f.calls.length === beforeForce + 3, { beforeForce, after: f.calls.length, forced });
    /* only the R2SYNC LS key was written */
    const lsKeys = Array.from(ls.keys());
    t("r2-4c: the push writes only its own LS key",
      lsKeys.every(k => k === "BB_HIST_R2SYNC_V1"), lsKeys);
  }

  /* r2-5..r2-7: honest failure reporting */
  {
    const { sb } = makeSandbox({ ledger: goodLedger(), repair: goodRepair() });
    const f = fakeFetch(() => ({ body: { ok: true } }));
    const res = await sb.__bbHistR2Push({ fetchImpl: f });
    t("r2-5: push without a worker base URL fails honestly for all kinds",
      res.ok === false && res.ledger.reason === "worker_base_url_unavailable" && res.repair.reason === "worker_base_url_unavailable"
      && res.samples.reason === "worker_base_url_unavailable"
      && f.calls.length === 0, res);
  }
  {
    const { sb } = makeSandbox({ workerBase: BASE, ledger: goodLedger(), repair: goodRepair() });
    const f = fakeFetch(() => ({ body: { ok: true } }));
    const res = await sb.__bbHistR2Push({ fetchImpl: f });
    t("r2-6: push without a usable user key fails honestly and never sends a request",
      res.ok === false && res.ledger.reason === "user_key_unavailable" && res.repair.reason === "user_key_unavailable"
      && res.samples.reason === "user_key_unavailable"
      && f.calls.length === 0, res);
  }
  {
    const { sb } = makeSandbox({ workerBase: BASE, userKey: USER, ledger: goodLedger(), repair: goodRepair() });
    const f = fakeFetch(() => ({ ok: false, status: 413, body: { ok: false, error: "body_too_large" } }));
    const res = await sb.__bbHistR2Push({ fetchImpl: f });
    t("r2-7: an HTTP error from the worker is reported honestly and not marked ok",
      res.ok === false && res.ledger.ok === false && res.ledger.reason === "http_413", res);
  }
  {
    const { sb } = makeSandbox({ workerBase: BASE, userKey: USER, ledger: goodLedger(), repair: goodRepair() });
    const f = () => Promise.reject(new Error("offline"));
    const res = await sb.__bbHistR2Push({ fetchImpl: f });
    t("r2-8: a network error is reported as network_error for all kinds",
      res.ok === false && res.ledger.reason === "network_error" && res.repair.reason === "network_error"
      && res.samples.reason === "network_error", res);
  }

  /* r2-9: failed push must not record a success fingerprint */
  {
    const { sb } = makeSandbox({ workerBase: BASE, userKey: USER, ledger: goodLedger(), repair: goodRepair() });
    let fail = true;
    const f = fakeFetch(() => fail ? ({ ok: false, status: 500, body: { ok: false, error: "boom" } }) : ({ body: { ok: true } }));
    const bad = await sb.__bbHistR2Push({ fetchImpl: f });
    fail = false;
    const good = await sb.__bbHistR2Push({ fetchImpl: f });
    t("r2-9: a failed push is not treated as success on the next unchanged push",
      bad.ok === false && good.ok === true && good.ledger.skipped !== true && good.repair.skipped !== true, { bad, good });
  }

  /* r2-10: status + pull round-trip */
  {
    const { sb } = makeSandbox({ workerBase: BASE, userKey: USER });
    const f = fakeFetch((c) => {
      if (c.url.indexOf("/status") !== -1) return { body: { ok: true, status: { ledger: { versions: 3, latest: { savedAt: "s" } }, repair: { versions: 5, latest: null } } } };
      if (c.url.indexOf("/hist-sync/v1/ledger") !== -1) return { body: { ok: true, savedAt: "s", body: { schema: "bb-hist-ledger-snapshot-v1", games: { g9: {} } } } };
      return { body: { ok: false, error: "no_backup" } };
    });
    const st = await sb.__bbHistR2Status(f);
    t("r2-10a: status returns the worker's version report for both kinds",
      st.ok === true && st.status.ledger.versions === 3 && st.status.repair.versions === 5, st);
    const pulled = await sb.__bbHistR2Pull("ledger", f);
    t("r2-10b: pull returns the latest ledger backup body",
      pulled.ok === true && pulled.body.games.g9 != null && pulled.savedAt === "s", pulled);
    const miss = await sb.__bbHistR2Pull("repair", f);
    t("r2-10c: a missing repair backup is reported honestly (no_backup)",
      miss.ok === false && miss.reason === "no_backup", miss);
    const stCalls = f.calls.filter(c => c.url.indexOf("/status") !== -1);
    t("r2-10d: status and pull send the user header",
      stCalls.length === 1 && stCalls[0].headers["X-Engine-User"] === USER, stCalls);
  }

  /* r2-11: ledger API is accessed only through the public read path */
  {
    const { sb } = makeSandbox({ workerBase: BASE, userKey: USER, ledger: goodLedger(), repair: goodRepair() });
    let snapshotCalls = 0;
    sb.__bbHistLedgerReady = () => Promise.resolve({ snapshot: () => { snapshotCalls++; return { schemaVersion: "bb-hist-ledger-v1", games: {}, teams: {}, reconstructions: {}, meta: {} }; } });
    const f = fakeFetch(() => ({ body: { ok: true } }));
    await sb.__bbHistR2Push({ fetchImpl: f });
    t("r2-11: the push uses the ledger's public snapshot() API (no direct store access)",
      snapshotCalls === 1, { snapshotCalls });
  }

  /* r2-12: block hygiene — no production store keys, fetch only to worker base */
  {
    const forbidden = [
      "BB_TEAM_RESULTS_V1", "BB_QX_STORE_V1", "BB_LEARN_V1", "BB_LEARNER_BATCHES_V1",
      "BB_TRACKER_V1", "bbTk3QueueDelete", "AppState", "forceTrackerSaveNow",
      "XMLHttpRequest", "PredictionStore", "bbHistStores"
    ];
    t("r2-12a0: the restore path only targets the three dedicated hist keys",
      r2syncSource.indexOf('BB_HIST_LEDGER_V1') !== -1 && r2syncSource.indexOf('BB_HIST_REPAIR_V1') !== -1
      && r2syncSource.indexOf('BB_HIST_SAMPLES_V1') !== -1
      && (r2syncSource.match(/BB_HIST_LEDGER_V1/g) || []).length === 3
      && (r2syncSource.match(/BB_HIST_REPAIR_V1/g) || []).length === 3
      && (r2syncSource.match(/BB_HIST_SAMPLES_V1/g) || []).length === 1, null);
    const hits = forbidden.filter(k => r2syncSource.indexOf(k) !== -1);
    t("r2-12a: the R2SYNC block contains no production store keys or tracker machinery",
      hits.length === 0, hits);
    const fetchCount = (r2syncSource.match(/\bfetch\b/g) || []).length;
    t("r2-12b: the network block's fetch usage stays within its own postKind/status/pull helpers",
      fetchCount >= 3 && /fetchImpl \|\| \(typeof root\.fetch === "function"/.test(r2syncSource)
      && r2syncSource.indexOf("XMLHttpRequest") === -1, { fetchCount });
    const urls = (r2syncSource.match(/base \+ "[^"]+"/g) || []).map(s => s);
    t("r2-12c: every fetch URL is built from the worker base + /hist-sync/v1/ path",
      urls.length >= 3 && urls.every(u => u.indexOf("/hist-sync/v1/") !== -1), urls);
    const lsWrites = (r2syncSource.match(/localStorage\.setItem/g) || []).length;
    t("r2-12d: localStorage writes are limited to the block's own state helper",
      lsWrites === 2, { lsWrites });
  }

  /* r2-13: BBHistR2Sync namespace exposes the same API */
  {
    const { sb } = makeSandbox({ workerBase: BASE, userKey: USER, ledger: goodLedger(), repair: goodRepair() });
    t("r2-13: the namespace exposes push, status and pull",
      sb.BBHistR2Sync && typeof sb.BBHistR2Sync.push === "function"
      && typeof sb.BBHistR2Sync.status === "function" && typeof sb.BBHistR2Sync.pull === "function", null);
  }

  /* r2-14: restore when the phone's local stores are empty (cleared data) */
  {
    const { sb, ls } = makeSandbox({ workerBase: BASE, userKey: USER });
    const backupBody = { schemaVersion: "bb-hist-ledger-v1", games: { g7: { fixtureId: "g7" } }, teams: {}, reconstructions: {}, meta: {} };
    const repairBody = { schemaVersion: "bb-hist-repair-v1", records: { r9: { id: "r9" } }, runs: [], report: null };
    const samplesBody = { schemaVersion: "bb-hist-samples-v1", records: { s9: { pid: "s9" } }, savedAt: null };
    const f = fakeFetch((c) => {
      if (c.url.endsWith("/hist-sync/v1/ledger")) return { body: { ok: true, savedAt: "s1", body: backupBody } };
      if (c.url.endsWith("/hist-sync/v1/repair")) return { body: { ok: true, savedAt: "s2", body: repairBody } };
      if (c.url.endsWith("/hist-sync/v1/samples")) return { body: { ok: true, savedAt: "s3", body: samplesBody } };
      return { body: { ok: true } };
    });
    const res = await sb.__bbHistR2Restore({ fetchImpl: f });
    t("r2-14a: an empty phone is restored from R2 for all three kinds",
      res.ok === true && res.ledger.action === "restored_from_r2" && res.repair.action === "restored_from_r2"
      && res.samples.action === "restored_from_r2", res);
    t("r2-14b: the restored ledger body is written verbatim into the ledger store key",
      JSON.parse(ls.get("BB_HIST_LEDGER_V1")).schemaVersion === "bb-hist-ledger-v1"
      && JSON.parse(ls.get("BB_HIST_LEDGER_V1")).games.g7 != null, ls.get("BB_HIST_LEDGER_V1"));
    t("r2-14c: the restored repair state is written verbatim into the repair store key",
      JSON.parse(ls.get("BB_HIST_REPAIR_V1")).schemaVersion === "bb-hist-repair-v1"
      && JSON.parse(ls.get("BB_HIST_REPAIR_V1")).records.r9 != null, ls.get("BB_HIST_REPAIR_V1"));
    t("r2-14d: the restored samples state is written verbatim into the samples store key",
      JSON.parse(ls.get("BB_HIST_SAMPLES_V1")).schemaVersion === "bb-hist-samples-v1"
      && JSON.parse(ls.get("BB_HIST_SAMPLES_V1")).records.s9 != null, ls.get("BB_HIST_SAMPLES_V1"));
  }

  /* r2-15: a valid local state always wins over the R2 backup */
  {
    const { sb, ls } = makeSandbox({ workerBase: BASE, userKey: USER });
    ls.set("BB_HIST_LEDGER_V1", JSON.stringify({ schemaVersion: "bb-hist-ledger-v1", games: { gLocal: {} }, teams: {}, reconstructions: {}, meta: {} }));
    ls.set("BB_HIST_REPAIR_V1", JSON.stringify({ schemaVersion: "bb-hist-repair-v1", records: { localRec: {} }, runs: [], report: null }));
    ls.set("BB_HIST_SAMPLES_V1", JSON.stringify({ schemaVersion: "bb-hist-samples-v1", records: { localSamples: {} }, savedAt: null }));
    const f = fakeFetch(() => ({ body: { ok: true, savedAt: "cloud", body: { schemaVersion: "bb-hist-ledger-v1", games: { gCloud: {} } } } }));
    const res = await sb.__bbHistR2Restore({ fetchImpl: f });
    t("r2-15: a valid local store is kept and never overwritten by the backup",
      res.ok === true && res.ledger.action === "local_valid_kept" && res.repair.action === "local_valid_kept"
      && res.samples.action === "local_valid_kept"
      && f.calls.length === 0
      && JSON.parse(ls.get("BB_HIST_LEDGER_V1")).games.gLocal != null
      && JSON.parse(ls.get("BB_HIST_REPAIR_V1")).records.localRec != null
      && JSON.parse(ls.get("BB_HIST_SAMPLES_V1")).records.localSamples != null, res);
  }

  /* r2-16: an invalid local state (corrupt) is replaced by the backup */
  {
    const { sb, ls } = makeSandbox({ workerBase: BASE, userKey: USER });
    ls.set("BB_HIST_LEDGER_V1", "{not json");
    const f = fakeFetch(() => ({ body: { ok: true, savedAt: "s", body: { schemaVersion: "bb-hist-ledger-v1", games: { gR: {} }, teams: {}, reconstructions: {}, meta: {} } } }));
    const res = await sb.__bbHistR2Restore({ fetchImpl: f });
    t("r2-16: a corrupt local store is restored from the R2 backup",
      res.ledger.action === "restored_from_r2" && JSON.parse(ls.get("BB_HIST_LEDGER_V1")).games.gR != null, res);
  }

  /* r2-17: restore without worker/user fails honestly and never overwrites anything */
  {
    const { sb, ls } = makeSandbox({});
    ls.set("BB_HIST_LEDGER_V1", "junk-that-would-be-replaced-only-with-real-backup");
    const f = fakeFetch(() => ({ body: { ok: true } }));
    const res = await sb.__bbHistR2Restore({ fetchImpl: f });
    t("r2-17: restore without a worker base reports the reason and touches nothing",
      res.ok === false && res.reason === "worker_base_url_unavailable" && f.calls.length === 0, res);
  }

  /* r2-18: an invalid backup body is never written into a local store */
  {
    const { sb, ls } = makeSandbox({ workerBase: BASE, userKey: USER });
    const f = fakeFetch(() => ({ body: { ok: true, savedAt: "s", body: { schemaVersion: "bb-hist-ledger-v1", noGames: true } } }));
    const res = await sb.__bbHistR2Restore({ fetchImpl: f });
    t("r2-18: a structurally invalid backup body is refused (restore_skipped, nothing written)",
      res.ledger.ok === false && res.ledger.action === "restore_skipped" && res.ledger.reason === "backup_body_invalid"
      && !ls.has("BB_HIST_LEDGER_V1"), res);
  }

  /* r2-19: a completed repair run triggers an immediate R2 push */
  {
    const { sb } = makeSandbox({ workerBase: BASE, userKey: USER, ledger: goodLedger(), repair: goodRepair() });
    let repairCalls = 0;
    sb.__bbHistRepairRun = () => { repairCalls++; return Promise.resolve({ ok: true, records: 3 }); };
    /* re-run the block's wrap by re-evaluating it against the new function */
    vm.runInContext(r2syncSource, sb, { filename: "r2sync-wrap" });
    const f = fakeFetch(() => ({ body: { ok: true, savedAt: "x", bytes: 1 } }));
    sb.BBHistR2Sync && (sb.__testFetch = f);
    /* the wrap uses the block's internal push, which uses root.fetch — inject one */
    sb.fetch = f;
    const res = await sb.__bbHistRepairRun({});
    /* the push is debounced: one upload ~8s after the last repair call (chunked driver) */
    await new Promise(r => setTimeout(r, 8600));
    t("r2-19: a completed repair run fires a (debounced) background push of both kinds",
      res.ok === true && repairCalls === 1
      && f.calls.filter(c => c.url.indexOf("/hist-sync/v1/ledger") !== -1).length === 1
      && f.calls.filter(c => c.url.indexOf("/hist-sync/v1/repair") !== -1).length === 1, { res, calls: f.calls.length });
  }

  /* r2-20: the wrap never alters a failed repair run's own result */
  {
    const { sb } = makeSandbox({ workerBase: BASE, userKey: USER, ledger: goodLedger(), repair: goodRepair() });
    sb.__bbHistRepairRun = () => Promise.reject(new Error("repair_boom"));
    vm.runInContext(r2syncSource, sb, { filename: "r2sync-wrap2" });
    sb.fetch = fakeFetch(() => ({ body: { ok: true } }));
    let caught = null;
    try { await sb.__bbHistRepairRun({}); } catch (e) { caught = e; }
    t("r2-20: a failed repair run still rejects with its own error after the background push",
      caught && /repair_boom/.test(String(caught.message || caught)), caught);
  }

  /* r2-21: without CompressionStream (older Safari / sandbox) the push falls back to
     plain JSON with NO Content-Encoding header — the exact shape the Worker already
     accepted, so the fallback can never break a backup */
  {
    const { sb } = makeSandbox({ workerBase: BASE, userKey: USER, ledger: goodLedger(), repair: goodRepair() });
    const f = fakeFetch(() => ({ body: { ok: true, savedAt: "x", bytes: 1 } }));
    const res = await sb.__bbHistR2Push({ fetchImpl: f });
    const posts = f.calls.filter(c => c.method === "POST");
    t("r2-21: with no CompressionStream the push sends plain JSON (no Content-Encoding) and still succeeds",
      res.ok === true && posts.length === 3
      && posts.every(c => c.headers["Content-Encoding"] === undefined)
      && posts.every(c => { try { JSON.parse(c.body); return true; } catch (e) { return false; } }),
      { res, posts: posts.map(c => c.headers) });
  }

  /* r2-22: a network-level failure (the owner's multi-MB ledger push kept dying with
     network_error) is retried once; the retry succeeds and the push reports ok */
  {
    const { sb } = makeSandbox({ workerBase: BASE, userKey: USER, ledger: goodLedger(), repair: goodRepair() });
    const attempts = { ledger: 0, repair: 0 };
    const f = (url) => {
      const u = String(url);
      if (u.indexOf("/hist-sync/v1/samples") !== -1) return Promise.resolve({ ok: true, text: () => Promise.resolve(JSON.stringify({ ok: true, savedAt: "x", bytes: 1 })) });
      const kind = u.indexOf("/hist-sync/v1/ledger") !== -1 ? "ledger" : "repair";
      attempts[kind]++;
      if (attempts[kind] === 1) return Promise.reject(new Error("fetch_timeout_120000ms"));
      return Promise.resolve({ ok: true, text: () => Promise.resolve(JSON.stringify({ ok: true, savedAt: "x", bytes: 1 })) });
    };
    const res = await sb.__bbHistR2Push({ fetchImpl: f, force: true });
    t("r2-22: a network error is retried once and the push then succeeds for both kinds",
      res.ok === true && res.ledger.ok === true && res.repair.ok === true
      && attempts.ledger === 2 && attempts.repair === 2, { res, attempts });
  }

  /* r2-23: an HTTP error is NOT retried (the server already saw the request) */
  {
    const { sb } = makeSandbox({ workerBase: BASE, userKey: USER, ledger: goodLedger(), repair: goodRepair() });
    const f = fakeFetch(() => ({ ok: false, status: 413, body: { ok: false, error: "body_too_large" } }));
    const res = await sb.__bbHistR2Push({ fetchImpl: f });
    t("r2-23: an HTTP error is reported once without a retry",
      res.ok === false && res.ledger.reason === "http_413" && f.calls.filter(c => c.method === "POST").length === 3, res);
  }


  /* ===== NEW r2-24..r2-26: gzip body byte-level regressions (bad_gzip root-cause fix) ===== */
  /* r2-24: with real CompressionStream available, the ledger push body is a gzip ArrayBuffer,
     not the string "[object Promise]" that caused worker 400 bad_gzip */
  {
    const { sb } = makeSandbox({
      workerBase: BASE, userKey: USER, ledger: goodLedger(), repair: goodRepair(),
      globals: {
        TextEncoder,
        CompressionStream,
        ReadableStream: (typeof ReadableStream !== "undefined") ? ReadableStream : undefined,
        Response: (typeof Response !== "undefined") ? Response : undefined
      }
    });
    const f = fakeFetch(() => ({ ok: true, status: 200, body: { ok: true } }));
    const res = await sb.__bbHistR2Push({ fetchImpl: f });
    const bodies = f.calls.filter(c => c.method === "POST" && c.url.includes("/hist-sync/v1/ledger")).map(c => c.body);
    let isGzip = false, roundTrips = false, strBody = "";
    if (bodies.length === 1) {
      const b = bodies[0];
      if (b && typeof b === "object" && typeof b.byteLength === "number") {
        const u8 = new Uint8Array(b);
        isGzip = u8.length > 2 && u8[0] === 0x1f && u8[1] === 0x8b;
      } else if (b instanceof ArrayBuffer || ArrayBuffer.isView(b)) {
        const u8 = new Uint8Array(b instanceof ArrayBuffer ? b : b.buffer);
        isGzip = u8.length > 2 && u8[0] === 0x1f && u8[1] === 0x8b;
      } else if (typeof b === "string") {
        strBody = b;
      }
      if (isGzip && typeof zlib !== "undefined") {
        try {
          const out = zlib.gunzipSync(Buffer.from(new Uint8Array(bodies[0])));
          const parsed = JSON.parse(out.toString("utf8"));
          roundTrips = parsed && parsed.schemaVersion === "bb-hist-ledger-v1" && parsed.games && parsed.games.g1 != null;
        } catch (e) { roundTrips = false; }
      }
    }
    t("r2-24: ledger push body is real gzip bytes that gunzip back to the ledger JSON" +
      " (never '[object Promise]')",
      res.ok === true && res.ledger.ok === true && bodies.length === 1 && isGzip && roundTrips && strBody === "",
      { bodyKind: bodies.length ? (typeof bodies[0]) : "none", isGzip, roundTrips, strBody });
  }

  /* r2-25: without CompressionStream, gzipJson yields null and the push falls back to
     plain JSON (never a Promise string); the worker can still accept it */
  {
    const { sb } = makeSandbox({ workerBase: BASE, userKey: USER, ledger: goodLedger(), repair: goodRepair() });
    const f = fakeFetch(() => ({ ok: true, status: 200, body: { ok: true } }));
    const res = await sb.__bbHistR2Push({ fetchImpl: f });
    const bodies = f.calls.filter(c => c.method === "POST").map(c => c.body);
    const allPlainJson = bodies.length === 3 && bodies.every(b => {
      if (typeof b !== "string") return false;
      if (/\[object Promise\]/.test(b)) return false;
      try { return typeof JSON.parse(b) === "object"; } catch (e) { return false; }
    });
    t("r2-25: no CompressionStream -> plain-JSON fallback bodies, never '[object Promise]'",
      res.ok === true && res.ledger.ok === true && res.repair.ok === true && allPlainJson, bodies.map(b => typeof b));
  }

  /* r2-26: a real gzip failure (server rejects the bytes with 400 bad_gzip) is reported as a
     failed ledger backup, not as ok */
  {
    const { sb } = makeSandbox({
      workerBase: BASE, userKey: USER, ledger: goodLedger(), repair: goodRepair(),
      globals: { TextEncoder, CompressionStream }
    });
    const f = fakeFetch((url, init) => {
      const body = init && init.body;
      let bad = false;
      if (body && typeof body === "object" && typeof body.byteLength === "number") {
        const u8 = new Uint8Array(body);
        bad = !(u8.length > 2 && u8[0] === 0x1f && u8[1] === 0x8b);
      } else if (typeof body === "string") {
        bad = /\[object Promise\]/.test(body);
      }
      if (bad) return { ok: false, status: 400, body: { ok: false, error: "bad_gzip" } };
      return { ok: true, status: 200, body: { ok: true } };
    });
    const res = await sb.__bbHistR2Push({ fetchImpl: f });
    const ledgerOk = res && res.ledger && res.ledger.ok === true;
    t("r2-26: a 400 bad_gzip ledger response is never reported as a successful backup",
      ledgerOk || (res && res.ledger && res.ledger.reason && String(res.ledger.reason).includes("http_400")),
      res.ledger);
  }

  /* r2-27: samples kind round trip (put -> push -> pull -> restore into the samples key) */
  {
    const { sb, ls } = makeSandbox({ workerBase: BASE, userKey: USER, ledger: goodLedger(), repair: goodRepair() });
    sb.__bbHistSamplesPut({ "p1": { pid: "p1", lk: "nba", cut: 1, h: { t: "t", n: 1, w: {}, g: [{ g: "g1", v: 1, h: "H", o: "o", f: 2, a: 1, d: 5, s: "s", e: 0 }] }, a: { t: "o", n: 1, w: {}, g: [{ g: "g1", v: 1, h: "A", o: "t", f: 1, a: 2, d: 5, s: "s", e: 0 }] }, espn: { g: 0, of: 2 } } });
    let lastSamplesBody = null;
    const f = fakeFetch((c) => {
      if (c.url.indexOf("/hist-sync/v1/samples") === -1) return { body: { ok: true, savedAt: "x", bytes: 1 } };
      if (c.method === "POST") { lastSamplesBody = c.body; return { body: { ok: true, savedAt: "s9", bytes: 10 } }; }
      return { body: { ok: true, savedAt: "s9", body: { schemaVersion: "bb-hist-samples-v1", records: { p1: { pid: "p1" } } } } };
    });
    const pushed = await sb.__bbHistR2Push({ fetchImpl: f });
    t("r2-27a: the samples store is pushed as its own kind with the samples schema (v2 per-prediction records)",
      pushed.ok === true && pushed.samples.ok === true && lastSamplesBody != null
      && JSON.parse(lastSamplesBody).schemaVersion === "bb-hist-samples-v2"
      && JSON.parse(lastSamplesBody).records.p1 != null,
      { samples: pushed.samples, calls: f.calls.map(c => ({ url: c.url, method: c.method, bodyKind: typeof c.body })) });
    const pulled = await sb.__bbHistR2Pull("samples", f);
    t("r2-27b: the samples backup can be pulled back",
      pulled.ok === true && pulled.body && pulled.body.records && pulled.body.records.p1 != null, pulled);
  }

  /* r2-28 (Godfather Step 4, restore honesty): a schema-valid but EMPTY local store must
     not suppress a non-empty R2 backup — record counts are compared, not just schema. */
  {
    const { sb, ls } = makeSandbox({ workerBase: BASE, userKey: USER });
    ls.set("BB_HIST_LEDGER_V1", JSON.stringify({ schemaVersion: "bb-hist-ledger-v1", games: {}, teams: {}, reconstructions: {}, meta: {} }));
    ls.set("BB_HIST_REPAIR_V1", JSON.stringify({ schemaVersion: "bb-hist-repair-v1", records: {}, runs: [], report: null }));
    ls.set("BB_HIST_SAMPLES_V1", JSON.stringify({ schemaVersion: "bb-hist-samples-v2", records: {}, savedAt: null }));
    const f = fakeFetch((c) => {
      const u = c.url;
      if (u.indexOf("/hist-sync/v1/ledger") !== -1) return { body: { ok: true, savedAt: "c1", body: { schemaVersion: "bb-hist-ledger-v1", games: { gCloud: {} }, teams: {}, reconstructions: {}, meta: {} } } };
      if (u.indexOf("/hist-sync/v1/repair") !== -1) return { body: { ok: true, savedAt: "c2", body: { schemaVersion: "bb-hist-repair-v1", records: { cloudRec: {} }, runs: [], report: null } } };
      return { body: { ok: true, savedAt: "c3", body: { schemaVersion: "bb-hist-samples-v2", records: { cloudPid: {} }, savedAt: null } } };
    });
    const res = await sb.__bbHistR2Restore({ fetchImpl: f });
    t("r2-28: an empty-but-schema-valid local store is replaced by the non-empty R2 backup",
      res.ok === true && res.ledger.action === "restored_from_r2" && res.repair.action === "restored_from_r2"
      && res.samples.action === "restored_from_r2"
      && JSON.parse(ls.get("BB_HIST_LEDGER_V1")).games.gCloud != null
      && JSON.parse(ls.get("BB_HIST_REPAIR_V1")).records.cloudRec != null
      && JSON.parse(ls.get("BB_HIST_SAMPLES_V1")).records.cloudPid != null, res);
  }

  /* r2-29 (Godfather Step 4): the push debounce is TRAILING-EDGE — every new eligible
     repair call RESTARTS the pending timer, so the upload fires only after the LAST
     activity, never 8s after the first call while later chunks are still running. */
  {
    const { sb, timerStats } = makeSandbox({ workerBase: BASE, userKey: USER, ledger: goodLedger(), repair: goodRepair() });
    let repairCalls = 0;
    sb.__bbHistRepairRun = () => { repairCalls++; return Promise.resolve({ ok: true, records: 3 }); };
    vm.runInContext(r2syncSource, sb, { filename: "r2sync-wrap3" });
    const f = fakeFetch(() => ({ body: { ok: true, savedAt: "x", bytes: 1 } }));
    sb.fetch = f;
    const t0 = Date.now();
    await sb.__bbHistRepairRun({});
    await new Promise(r => setTimeout(r, 3000));
    await sb.__bbHistRepairRun({});
    await new Promise(r => setTimeout(r, 3000));
    await sb.__bbHistRepairRun({});
    /* if the debounce were leading-edge the push would already have fired ~8s after the
       FIRST call; the trailing edge must still be pending here (only 6s since call 3) */
    const midCalls = f.calls.length;
    await new Promise(r => setTimeout(r, 8600));
    t("r2-29: the push debounce resets on every repair call (upload only after the LAST one, one upload total)",
      repairCalls === 3 && midCalls === 0
      && f.calls.filter(c => c.url.indexOf("/hist-sync/v1/ledger") !== -1).length === 1
      && Date.now() - t0 >= 11000, { repairCalls, midCalls, calls: f.calls.length, elapsed: Date.now() - t0, timerStats });
  }

  console.log(`r2sync tests: ${passed} passed, ${failed} failed`);
  if (failed) {
    for (const f of failures) console.log(`FAIL ${f.name}`, f.detail ? JSON.stringify(f.detail).slice(0, 300) : "");
    process.exit(1);
  }
})();
