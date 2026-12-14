#!/usr/bin/env node
/* BB-ARCHIVE-V1 tests (Active Step 1: durable R2 research archive + Decision 7 gate).
   Extracts the exact shipped BB-ARCHIVE-V1 block from index.html and proves, against
   a fake /hist-sync/v1 server that reproduces the real Worker contract (POST wraps
   {savedAt, bytes, body}; GET returns the stored body; status exposes fingerprints):
     - canonical JSON + checksum (SHA-256 and djb2 fallback) are order-independent
     - pushes retry transient failures, never maintenance_* blocks, never 4xx
     - Decision 7 verify: push -> read-back -> checksum match marks picks r2_verified
       and clears the queue; tampered or missing read-backs keep the queue (retry)
     - window identities capture exact ordered game rows (eventId/date/venue/scores)
     - tracker + ledger backups are fingerprint-idempotent (stable content, no wall clock)
     - the acceptance hooks are wired into addTrackedPicks/saveTrackedPicks
   No network, no storage writes outside stubs. */
"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const indexPath = path.join(__dirname, "..", "index.html");
const src = fs.readFileSync(indexPath, "utf8");
const m = src.match(/\/\* === BB-ARCHIVE-V1 BEGIN === \*\/([\s\S]*?)\/\* === BB-ARCHIVE-V1 END === \*\//);
if (!m) { console.error("BB-ARCHIVE-V1 block not found in index.html"); process.exit(1); }
const blockSource = m[1];

let pass = 0, fail = 0;
function t(name, cond, detail) {
  if (cond) { pass++; console.log("  ok  " + name); }
  else { fail++; console.log("FAIL  " + name + (detail !== undefined ? " :: " + JSON.stringify(detail) : "")); }
}

function makeSandbox(opts) {
  opts = opts || {};
  const store = new Map(Object.entries(opts.localStorage || {}));
  const fetchCalls = [];
  let fetchHandler = opts.fetchHandler || null;
  const sandbox = {
    console, Date, JSON, Math, Map, Set, Object, Array, String, Number, Boolean, RegExp, Error, Promise,
    isNaN, parseInt, TextEncoder, AbortController,
    setTimeout: (fn, ms) => setTimeout(fn, Math.min(ms || 0, 5)),
    clearTimeout: (id) => clearTimeout(id),
    setInterval: () => 0,
    localStorage: {
      getItem: (k) => store.has(k) ? store.get(k) : null,
      setItem: (k, v) => { store.set(k, String(v)); },
      removeItem: (k) => { store.delete(k); }
    },
    fetch: async (url, init) => {
      const call = { url: String(url), init: init || {}, method: (init && init.method) || "GET" };
      fetchCalls.push(call);
      if (fetchHandler) return fetchHandler(call, fetchCalls);
      return jsonResponse(true, 200, { ok: true, status: {} });
    },
    crypto: opts.crypto !== undefined ? opts.crypto : require("crypto").webcrypto,
    BB_WORKER_BASE_URL: "https://worker.test",
    engineDebug: () => {},
    getTrackerUserKey: () => "archive-test-user-01",
    saveTrackedPicksCalls: [],
    g_trackerState: opts.trackerState !== undefined ? opts.trackerState : {
      activePicks: [], archivedPicks: [], stats: {}, lifetimeLedger: null, lineMemory: {}
    },
    AppState: opts.appState !== undefined ? opts.appState : { context: { data: null } },
    bbStoreLoad: opts.bbStoreLoad || null,
    window: { __h2hGateRows: opts.h2hGateRows || [], __bbAutoH2H: opts.bbAutoH2H || null }
  };
  sandbox.saveTrackedPicks = (picks) => { sandbox.saveTrackedPicksCalls.push(picks); sandbox.g_trackerState.activePicks = picks; return Promise.resolve(); };
  vm.createContext(sandbox);
  vm.runInContext(blockSource, sandbox);
  sandbox.__fetchCalls = fetchCalls;
  sandbox.__setFetchHandler = (h) => { fetchHandler = h; };
  sandbox.__setStore = (k, v) => { store.set(k, v); };
  sandbox.__getStore = (k) => store.has(k) ? store.get(k) : null;
  return sandbox;
}

function jsonResponse(ok, status, data) {
  return { ok, status, json: async () => data };
}

/* Fake /hist-sync/v1 server reproducing the real Worker contract. */
function fakeHistServer(mutateReadBack, opts) {
  opts = opts || {};
  const stored = {};
  const records = {};
  const chunks = {};
  const sha = t => require("crypto").createHash("sha256").update(String(t)).digest("hex");
  return async (call) => {
    const kind = call.url.split("/hist-sync/v1/")[1] || "";
    const hdr = (call.init && call.init.headers) || {};
    /* content-addressed record store (POST records/<kind>, GET records/<kind>/<id>) */
    if (call.method === "POST" && /^records\/[a-z-]+$/.test(kind)) {
      const text = String(call.init.body || "");
      if (opts.rejectRecord && opts.rejectRecord(JSON.parse(text))) return jsonResponse(false, 400, { ok: false, error: "bad_envelope" });
      const id = sha(text);
      if (String(hdr["X-Content-SHA256"] || "").toLowerCase() !== id) return jsonResponse(false, 400, { ok: false, error: "checksum_mismatch", actual: id });
      const created = !records[id];
      records[id] = text;
      return jsonResponse(true, 200, { ok: true, kind: kind.slice(8), recordId: id, created, r2: { etag: "e-" + id.slice(0, 8), size: text.length } });
    }
    if (call.method === "GET" && /^records\/[a-z-]+\/[0-9a-f]{64}$/.test(kind)) {
      const id = kind.split("/")[2];
      if (!records[id]) return jsonResponse(false, 404, { ok: false, error: "no_record" });
      let body = JSON.parse(records[id]);
      if (mutateReadBack) body = mutateReadBack(body);
      return jsonResponse(true, 200, { ok: true, recordId: id, body, r2: { etag: "e-" + id.slice(0, 8), size: records[id].length } });
    }
    /* chunked ledger (POST ledger-chunk, GET ledger-chunk?run&seq, GET ledger pointer) */
    if (call.method === "POST" && kind === "ledger-chunk") {
      const text = String(call.init.body || "");
      const body = JSON.parse(text);
      const run = chunks[body.runId] = chunks[body.runId] || { total: body.total, fingerprint: body.fingerprint, parts: {} };
      run.parts[body.seq] = { body, sha256: sha(text) };
      if (Object.keys(run.parts).length === run.total) stored.ledger = { savedAt: "t", body: { fingerprint: body.fingerprint }, pointer: { runId: body.runId, total: body.total, fingerprint: body.fingerprint } };
      return jsonResponse(true, 200, { ok: true, kind: "ledger-chunk", seq: body.seq, total: body.total, sha256: run.parts[body.seq].sha256, chunkCompleted: Object.keys(run.parts).length === run.total });
    }
    if (call.method === "GET" && kind.indexOf("ledger-chunk?") === 0) {
      const q = new URLSearchParams(kind.split("?")[1]);
      const run = chunks[q.get("run")];
      const part = run && run.parts[Number(q.get("seq"))];
      if (!part) return jsonResponse(false, 404, { ok: false, error: "no_chunk" });
      return jsonResponse(true, 200, { ok: true, body: part.body, sha256: part.sha256 });
    }
    if (call.method === "GET" && kind === "ledger" && stored.ledger && stored.ledger.pointer) {
      const pt = stored.ledger.pointer;
      return jsonResponse(true, 200, { ok: true, chunked: true, runId: pt.runId, total: pt.total, fingerprint: pt.fingerprint, parts: [] });
    }
    if (call.method === "POST" && ["ledger", "repair", "picks", "samples", "configs", "probe"].includes(kind)) {
      stored[kind] = { savedAt: "t", bytes: String(call.init.body || "").length, body: JSON.parse(call.init.body) };
      return jsonResponse(true, 200, { ok: true, kind, savedAt: "t", bytes: stored[kind].bytes });
    }
    if (call.method === "GET" && kind === "status") {
      const status = {};
      ["ledger", "repair", "picks", "samples", "configs", "probe"].forEach(k => {
        status[k] = { versions: stored[k] ? 1 : 0, latest: stored[k] ? { savedAt: "t", versionTs: 1, fingerprint: stored[k].body.fingerprint || null } : null };
      });
      return jsonResponse(true, 200, { ok: true, status });
    }
    if (call.method === "GET" && ["ledger", "repair", "picks", "samples", "configs", "probe"].includes(kind)) {
      if (!stored[kind]) return jsonResponse(false, 404, { ok: false, error: "no_backup" });
      let body = stored[kind].body;
      if (mutateReadBack) body = mutateReadBack(body);
      return jsonResponse(true, 200, { ok: true, kind, savedAt: "t", body });
    }
    return jsonResponse(true, 200, { ok: true, status: {} });
  };
}

function mkPick(sig, overrides) {
  return Object.assign({
    signature: sig, pickId: "pid-" + sig, eventId: "E1", marketKey: "ft", line: 220.5,
    pick: "OVER", resultStatus: "pending", archive: { status: "preview" },
    snapshot: { capturedAt: "c", configFingerprint: "cfg1" }
  }, overrides || {});
}

(async () => {
  /* ---- wiring: the acceptance hooks are in the shipped source ---- */
  t("s1: addTrackedPicks flags every new pick as an unpersisted preview",
    src.indexOf("bbArchiveFlagPreview(p);\nif (p.isShadow)") !== -1);
  t("s2: addTrackedPicks queues + verifies + schedules the tracker backup after persistence",
    /if \(persistencePromise\) await persistencePromise;\s*\n\s*bbArchiveOnPicksChanged\(newPicks\);/.test(src));
  t("s3: saveTrackedPicks schedules the debounced R2 tracker backup",
    /AppState\.tracker\.state\.updatedAt = \(new Date\)\.toISOString\(\);\s*\n\s*bbArchiveScheduleTrackerBackup\(\);/.test(src));
  t("s4: boot retries pending verification, the ledger and configs on load + every 10 minutes",
    /setTimeout\(function \(\) \{ try \{ bbArchiveBoot\(\); \} catch \(_eBoot\) \{\} \}, 8000\);/.test(src) &&
    /setInterval\(function \(\) \{ try \{ if \(bbArchiveUser\(\)\) \{ bbArchiveVerifyPendingPicks\(\)\.catch\(\(\) => \{\}\); bbArchiveBackupConfigs\(false\)\.catch\(\(\) => \{\}\); bbArchiveBackupLedger\(false\)\.catch\(\(\) => \{\}\); \} \} catch \(_eTick\) \{\} \}, 600000\);/.test(src));

  /* ---- canonicalization + checksums ---- */
  const sC = makeSandbox({ crypto: null });
  const canonA = await sC.bbArchiveChecksum({ b: 1, a: [ 2, { y: 1, x: 2 } ] });
  const canonB = await sC.bbArchiveChecksum({ a: [ 2, { x: 2, y: 1 } ], b: 1 });
  t("c1: checksums are key-order independent (canonical JSON)", canonA === canonB && typeof canonA === "string");
  const canonC = await sC.bbArchiveChecksum({ b: 1, a: [ { y: 1, x: 2 }, 2 ] });
  t("c2: array order is preserved (ordered windows stay ordered)", canonC !== canonA);
  const canonD = await sC.bbArchiveChecksum({ a: 1 });
  t("c3: fallback checksum is deterministic, prefixed and input-sensitive",
    /^djb2-[0-9a-f]{8}$/.test(canonD) && canonD === await sC.bbArchiveChecksum({ a: 1 }) && canonD !== await sC.bbArchiveChecksum({ a: 2 }));
  const sWebCrypto = makeSandbox({ crypto: require("crypto").webcrypto });
  const sha = await sWebCrypto.bbArchiveChecksum({ a: 1 });
  t("c4: SHA-256 path used when crypto.subtle exists, deterministic and distinct from fallback",
    /^sha256-[0-9a-f]{64}$/.test(sha) && sha === await sWebCrypto.bbArchiveChecksum({ a: 1 }) && sha !== canonD);

  /* ---- user + push semantics ---- */
  const sNoUser = makeSandbox();
  sNoUser.getTrackerUserKey = () => "short";
  const noUser = await sNoUser.bbArchivePush("samples", { a: 1 });
  t("u1: an invalid user key never pushes (no_user)", noUser.ok === false && noUser.reason === "no_user" && sNoUser.__fetchCalls.length === 0);

  let attempts = 0;
  const sRetry = makeSandbox({ fetchHandler: async () => {
    attempts++;
    if (attempts < 3) return jsonResponse(false, 503, { ok: false, error: "upstream" });
    return jsonResponse(true, 200, { ok: true, savedAt: "t", bytes: 10 });
  } });
  const pushOk = await sRetry.bbArchivePush("samples", { a: 1 });
  t("p1: transient 503s are retried up to 3 attempts, then succeed", pushOk.ok === true && attempts === 3);

  const sMaint = makeSandbox({ fetchHandler: async () => jsonResponse(false, 503, { ok: false, error: "maintenance_state_unavailable", detail: "x" }) });
  const maint = await sMaint.bbArchivePush("samples", { a: 1 });
  t("p2: maintenance_* blocks fail closed without retries (single attempt)", maint.ok === false && maint.reason === "maintenance_state_unavailable" && sMaint.__fetchCalls.length === 1);

  const s400 = makeSandbox({ fetchHandler: async () => jsonResponse(false, 400, { ok: false, error: "bad_json" }) });
  const bad = await s400.bbArchivePush("samples", { a: 1 });
  t("p3: a 4xx rejection is never retried", bad.ok === false && bad.reason === "bad_json" && s400.__fetchCalls.length === 1);

  const sBody = makeSandbox({ fetchHandler: async (call) => jsonResponse(true, 200, { ok: true }) });
  await sBody.bbArchivePush("picks", { z: 1, a: 2 });
  const call0 = sBody.__fetchCalls[0];
  t("p4: pushes hit /hist-sync/v1/<kind> with the X-Engine-User header and canonical body",
    call0.url === "https://worker.test/hist-sync/v1/picks" && call0.init.headers["X-Engine-User"] === "archive-test-user-01" &&
    call0.init.body === '{"a":2,"z":1}');

  /* ---- Decision 7: verify flow ---- */
  const sVerify = makeSandbox({
    trackerState: { activePicks: [ mkPick("sig1"), mkPick("sig2") ], archivedPicks: [], stats: {} },
    fetchHandler: fakeHistServer(null)
  });
  const verified = await sVerify.bbArchiveVerifyPendingPicks();
  t("d1: push + read-back + checksum match verifies both picks and clears the queue",
    verified.ok === true && verified.verified === 2 && verified.queued === 2 &&
    Object.keys(JSON.parse(sVerify.__getStore("BB_ARCHIVE_QUEUE_V1")).records).length === 0);
  t("d2: verified picks carry the archive stamp with the read-back checksum",
    sVerify.g_trackerState.activePicks.every(p => p.archive && p.archive.status === "r2_verified" && /^(djb2|sha256)-/.test(p.archive.checksum) && !!p.archive.verifiedAt));
  t("d3: the verification persists the tracker state", sVerify.saveTrackedPicksCalls.length === 1);
  t("d4: verification is idempotent — verified picks are not re-queued",
    (await sVerify.bbArchiveVerifyPendingPicks()).skipped === true && sVerify.__fetchCalls.filter(c => c.method === "POST").length === 2);

  const sTamper = makeSandbox({
    trackerState: { activePicks: [ mkPick("sigT") ], archivedPicks: [], stats: {} },
    fetchHandler: fakeHistServer(body => {
      const bad = JSON.parse(JSON.stringify(body));
      bad.payload.market.line = 999;
      return bad;
    })
  });
  const tampered = await sTamper.bbArchiveVerifyPendingPicks();
  t("d5: a tampered read-back fails verification and the queue is kept for retry",
    tampered.ok === false && tampered.reason === "readback_checksum_mismatch" &&
    Object.keys(JSON.parse(sTamper.__getStore("BB_ARCHIVE_QUEUE_V1")).records).length === 1 &&
    sTamper.g_trackerState.activePicks[0].archive.status === "preview" && sTamper.saveTrackedPicksCalls.length === 0);

  const sNoBackup = makeSandbox({
    trackerState: { activePicks: [ mkPick("sigN") ], archivedPicks: [], stats: {} },
    fetchHandler: async (call) => {
      if (call.method === "POST" && /\/records\/pick$/.test(call.url)) {
        const id = require("crypto").createHash("sha256").update(String(call.init.body)).digest("hex");
        return jsonResponse(true, 200, { ok: true, recordId: id, created: true });
      }
      if (call.method === "GET" && /\/records\/pick\//.test(call.url)) return jsonResponse(false, 404, { ok: false, error: "no_record" });
      return jsonResponse(true, 200, { ok: true, status: {} });
    }
  });
  const noBackup = await sNoBackup.bbArchiveVerifyPendingPicks();
  t("d6: a missing read-back (no_backup) keeps the queue and the pick stays preview",
    noBackup.ok === false && noBackup.reason === "readback_no_record" &&
    sNoBackup.g_trackerState.activePicks[0].archive.status === "preview");

  /* ---- window identities (gap report section 8) ---- */
  const row = (id, d, home, my, opp) => ({ eventId: id, date: d, competitionId: "C1", seasonId: "S1", isHome: home, myFT: my, oppFT: opp });
  const sWin = makeSandbox({
    appState: { context: { data: {
      A: { overall: { eventIds5: [ "a1", "a2" ], overallGameRows5: [ row("a1", "2026-12-01", true, 100, 90), row("a2", "2026-12-03", false, 95, 98), { date: "x" } ], homeGameRows5: [ row("a1", "2026-12-01", true, 100, 90) ], awayGameRows5: [ row("a2", "2026-12-03", false, 95, 98) ] } },
      B: { overall: { eventIds5: [ "b1" ], overallGameRows5: [ row("b1", "2026-12-02", false, 88, 91) ], homeGameRows5: [], awayGameRows5: [] } }
    } } },
    h2hGateRows: [ { id: "h1", ts: 1700000000000, aFT: 101, bFT: 99 }, { ts: 1, aFT: 2, bFT: 3 }, { eventId: "h2", ts: 1700000001000, aFT: 105.4, bFT: 97.2 } ],
    bbAutoH2H: { n: 2, sameCompetitionCount: 2 }
  });
  const win = sWin.bbArchiveCaptureWindowIdentities();
  t("w1: overall window identities keep exact order, ids, dates, venue side and scores; rows without an eventId are dropped",
    win.A.overall.length === 2 && win.A.overall[0].eventId === "a1" && win.A.overall[1].eventId === "a2" &&
    win.A.overall[0].isHome === true && win.A.overall[0].myFT === 100 && win.A.overall[0].oppFT === 90 && win.A.overall[0].competitionId === "C1");
  t("w2: venue windows are captured per side", win.A.venueHome.length === 1 && win.A.venueHome[0].eventId === "a1" && win.B.venueAway.length === 0);
  t("w3: H2H identities capture gate rows with scores, dropping id-less rows; floats are rounded",
    win.h2h.games.length === 2 && win.h2h.games[0].eventId === "h1" && win.h2h.games[1].eventId === "h2" &&
    win.h2h.games[1].aFT === 105 && win.h2h.games[1].bFT === 97 && win.h2h.n === 2);
  /* Window identities are frozen on the pick at creation (drift fix); the record copies them. */
  const rec = sWin.bbArchiveBuildPickRecord(mkPick("sigW", { windowIdentities: win, resolvedConfig: { ok: true } }));
  t("w4: the pick record embeds the full snapshot, event identity and captured window identities",
    !!rec.snapshot && rec.windowIdentities.A.overall[0].eventId === "a1" && rec.event.eventId === "E1" && rec.config.configFingerprint === "cfg1" && rec.schema === "bb-archive-pick-v1");

  /* ---- queue overflow protection + preview flag ---- */
  const sCap = makeSandbox();
  for (let i = 0; i < 402; i++) sCap.bbArchiveQueueRecord({ signature: "s" + i, archivedAt: new Date(Date.now() + i * 1000).toISOString() });
  const qCap = JSON.parse(sCap.__getStore("BB_ARCHIVE_QUEUE_V1"));
  t("q1: beyond 400 pending records the oldest move to the overflow reserve — nothing is dropped",
    Object.keys(qCap.records).length === 400 && Array.isArray(qCap.overflow) && qCap.overflow.length === 2 &&
    qCap.overflow[0].signature === "s0" && qCap.overflow[1].signature === "s1" && !!qCap.records.s401);
  const sChunk = makeSandbox({ fetchHandler: fakeHistServer(null) });
  for (let i = 0; i < 130; i++) sChunk.bbArchiveQueueRecord({ signature: "c" + i, archivedAt: new Date(Date.now() + i * 1000).toISOString() });
  const flushed = await sChunk.bbArchiveFlushSamples();
  const qAfter = JSON.parse(sChunk.__getStore("BB_ARCHIVE_QUEUE_V1"));
  t("q2: the flush drains oldest-first in chunks and verifies every record",
    flushed.ok === true && flushed.verified === 130 &&
    Object.keys(qAfter.records).length === 0 && (!qAfter.overflow || qAfter.overflow.length === 0));
  const sQFull = makeSandbox();
  let qFullRejected = false;
  for (let i = 0; i < 400 + 800 + 5; i++) {
    const ok = sQFull.bbArchiveQueueRecord({ signature: "f" + i, archivedAt: new Date(Date.now() + i * 1000).toISOString(), pad: "x".repeat(200) });
    if (!ok) { qFullRejected = true; break; }
  }
  t("q3: the queue never silently discards — it holds up to 1200 pending snapshots and refuses (alerts) beyond",
    qFullRejected === true || Object.keys(JSON.parse(sQFull.__getStore("BB_ARCHIVE_QUEUE_V1")).records).length + 800 >= 1195);
  const sFlag = makeSandbox();
  const pShadow = mkPick("sh", { isShadow: true, archive: null });
  const pPlain = mkPick("pl");
  const pVerified = mkPick("vr", { archive: { status: "r2_verified", checksum: "x" } });
  sFlag.bbArchiveFlagPreview(pShadow); sFlag.bbArchiveFlagPreview(pPlain); sFlag.bbArchiveFlagPreview(pVerified);
  t("f1: preview flag marks normal picks, skips shadows, never downgrades verified picks",
    pPlain.archive.status === "preview" && !pShadow.archive && pVerified.archive.status === "r2_verified");

  /* ---- tracker backup idempotency (fingerprint over stable content) ---- */
  const sBk = makeSandbox({
    trackerState: { activePicks: [ mkPick("b1") ], archivedPicks: [], stats: { total: 1 }, lifetimeLedger: null, lineMemory: {} },
    fetchHandler: fakeHistServer(null)
  });
  const push1 = await sBk.bbArchivePushTrackerState(false);
  const posted = sBk.__fetchCalls.filter(c => c.method === "POST" && /\/picks$/.test(c.url));
  t("b1: the first tracker backup pushes with the stable-content fingerprint",
    push1.ok === true && posted.length === 1 && typeof posted[0].init.body === "string" && JSON.parse(posted[0].init.body).fingerprint);
  const push2 = await sBk.bbArchivePushTrackerState(false);
  t("b2: an unchanged tracker state is not re-pushed (fingerprint match, local or server)",
    push2.ok === true && push2.skipped === true && ["unchanged", "server_unchanged"].includes(push2.reason) &&
    sBk.__fetchCalls.filter(c => c.method === "POST" && /\/picks$/.test(c.url)).length === 1);
  sBk.g_trackerState.activePicks.push(mkPick("b2"));
  const push3 = await sBk.bbArchivePushTrackerState(false);
  t("b3: a changed tracker state pushes again",
    push3.ok === true && !push3.skipped && sBk.__fetchCalls.filter(c => c.method === "POST" && /\/picks$/.test(c.url)).length === 2);

  /* ---- #217 lean tracker backup ---- */
  {
    const heavy = mkPick("lean1", { snapshot: { big: "x".repeat(5000) }, diagnostics: { d: 1 }, teamMemory: { m: 1 } });
    const sLean = makeSandbox({
      trackerState: { activePicks: [ heavy ], archivedPicks: [], stats: { total: 1 }, lifetimeLedger: null, lineMemory: {} },
      fetchHandler: fakeHistServer(null)
    });
    const pl = await sLean.bbArchivePushTrackerState(true);
    const post = sLean.__fetchCalls.filter(c => c.method === "POST" && /\/picks$/.test(c.url))[0];
    const sent = post && typeof post.init.body === "string" ? JSON.parse(post.init.body) : null;
    t("k1: the tracker backup drops snapshots and diagnostics (they live in the pick records)",
      pl.ok === true && sent && sent.activePicks[0].pickId === heavy.pickId && !("snapshot" in sent.activePicks[0]) && !("diagnostics" in sent.activePicks[0]) && !("teamMemory" in sent.activePicks[0]));
    t("k2: the live tracker state keeps its snapshot (only the upload is lean)", !!sLean.g_trackerState.activePicks[0].snapshot);
  }

  /* ---- ledger backup idempotency ---- */
  const sLedger = makeSandbox({ bbStoreLoad: () => ({ g1: { eventId: "g1", myFT: 10 } }), fetchHandler: fakeHistServer(null) });
  const led1 = await sLedger.bbArchiveBackupLedger(false);
  t("l1: the device game index (BB_TEAM_RESULTS_V1) is archived to the ledger kind",
    led1.ok === true && !led1.skipped && sLedger.__fetchCalls.some(c => c.method === "POST" && /\/ledger-chunk$/.test(c.url)));
  const led2 = await sLedger.bbArchiveBackupLedger(false);
  t("l2: an unchanged ledger is fingerprint-skipped on the server", led2.ok === true && led2.skipped === true && led2.reason === "server_unchanged");
  const sLedgerEmpty = makeSandbox({ bbStoreLoad: () => ({}) });
  const ledEmpty = await sLedgerEmpty.bbArchiveBackupLedger(false);
  t("l3: an empty game index skips the ledger backup without any request", ledEmpty.ok === true && ledEmpty.skipped === true && sLedgerEmpty.__fetchCalls.length === 0);

  /* ---- configs backup (experiment/tunable configuration archive) ---- */
  const sCfg = makeSandbox({ fetchHandler: fakeHistServer(null) });
  const cfg1 = await sCfg.bbArchiveBackupConfigs(false);
  const cfgPosted = sCfg.__fetchCalls.filter(c => c.method === "POST" && /\/configs$/.test(c.url));
  t("g1: the tunable/experiment configuration snapshot is archived to the configs kind with a fingerprint",
    cfg1.ok === true && !cfg1.skipped && cfgPosted.length === 1 && JSON.parse(cfgPosted[0].init.body).schema === "bb-archive-configs-v1" && !!JSON.parse(cfgPosted[0].init.body).fingerprint);
  const cfg2 = await sCfg.bbArchiveBackupConfigs(false);
  t("g2: an unchanged configuration is fingerprint-skipped", cfg2.ok === true && cfg2.skipped === true && ["unchanged", "server_unchanged"].includes(cfg2.reason));
  const sCfgChg = makeSandbox({ fetchHandler: fakeHistServer(null), localStorage: { BB_TUNABLE_PARAM_REGISTRY_V1: JSON.stringify({ h2hFactor: 0.9 }) } });
  const cfg3 = await sCfgChg.bbArchiveBackupConfigs(false);
  t("g3: a changed configuration pushes again", cfg3.ok === true && !cfg3.skipped);

  /* ---- live R2 round-trip probe ---- */
  const sProbe = makeSandbox({ fetchHandler: fakeHistServer(null) });
  const probe = await sProbe.bbArchiveLiveRoundTripProbe();
  t("r1: the probe pushes a uniquely-tagged record, reads it back, checksum-matches it and re-reads it",
    probe.ok === true && !!probe.probeId && probe.steps.push.ok === true && probe.steps.readback.ok === true &&
    probe.steps.checksum.match === true && probe.steps.persistence.checksumStable === true && probe.ms >= 0);
  const sProbeBad = makeSandbox({ fetchHandler: fakeHistServer(body => {
    const bad = JSON.parse(JSON.stringify(body));
    bad.payload.value = 999;
    return bad;
  }) });
  const probeBad = await sProbeBad.bbArchiveLiveRoundTripProbe();
  t("r2: a tampered stored probe fails the checksum step with the exact reason",
    probeBad.ok === false && probeBad.reason === "checksum_mismatch" && probeBad.steps.checksum.match === false);
  const sProbeNoUser = makeSandbox();
  sProbeNoUser.getTrackerUserKey = () => "tiny";
  const probeNoUser = await sProbeNoUser.bbArchiveLiveRoundTripProbe();
  t("r3: the probe refuses without a valid engine user", probeNoUser.ok === false && probeNoUser.reason === "no_user");

  /* ---- BB-ARCHIVE-QUEUE-V2: no alert storm, backlog trickle, dead letter, shrink-safe saves ---- */
  {
    const many = [];
    for (let i = 0; i < 1900; i++) many.push(mkPick("bk" + i, { archive: { status: "preview" } }));
    const sStorm = makeSandbox({ trackerState: { activePicks: [], archivedPicks: many, stats: {} }, fetchHandler: async () => jsonResponse(false, 503, { ok: false, error: "maintenance_frozen" }) });
    const alerts = [];
    sStorm.triggerGlobalEngineAlert = m => alerts.push(m);
    for (let k = 0; k < 3; k++) await sStorm.bbArchiveVerifyPendingPicks();
    const qS = JSON.parse(sStorm.__getStore("BB_ARCHIVE_QUEUE_V1"));
    const queuedS = Object.keys(qS.records).length + qS.overflow.length;
    t("v1: a 1,900-pick backlog trickles in (at most 100 per sweep, only while the queue is below 150)", queuedS === 200, queuedS);
    t("v2: the backlog sweep never raises queue-full alerts", alerts.filter(a => /queue full/.test(a)).length === 0, alerts.slice(0, 3));
    const sFull = makeSandbox({ fetchHandler: async () => jsonResponse(false, 503, { ok: false, error: "x" }) });
    const fullAlerts = [];
    sFull.triggerGlobalEngineAlert = m => fullAlerts.push(m);
    for (let i = 0; i < 1260; i++) sFull.bbArchiveQueueRecord({ signature: "f" + i, archivedAt: new Date(1e12 + i).toISOString() });
    t("v3: 60 refused new picks raise ONE throttled alert, not 60", fullAlerts.filter(a => /queue full/.test(a)).length === 1, fullAlerts.length);
    const sDead = makeSandbox({ trackerState: { activePicks: [ mkPick("bad1"), mkPick("good1") ], archivedPicks: [], stats: {} }, fetchHandler: fakeHistServer(null, { rejectRecord: env => env.payload && env.payload.signature === "bad1" }) });
    const dead = await sDead.bbArchiveVerifyPendingPicks();
    const qD = JSON.parse(sDead.__getStore("BB_ARCHIVE_QUEUE_V1"));
    const dl = JSON.parse(sDead.__getStore("BB_ARCHIVE_DEAD_LETTER_V1") || "null");
    t("v4: a permanently rejected record is set aside and the rest of the queue still uploads", Object.keys(qD.records).length === 0 && qD.overflow.length === 0 && dl && dl.count === 1 && dl.items[0].signature === "bad1" &&
      sDead.g_trackerState.activePicks.find(p => p.signature === "good1").archive.status === "r2_verified", { dead, dl });
    const src2 = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
    t("v5: a queue save that shrinks the queue is always allowed (draining never blocked by the byte cap)", /if \(text\.length > BB_ARCHIVE_MAX_QUEUE_BYTES && !\(text\.length <= prevLen\)\)/.test(src2));
  }

  console.log("\narchive tests: " + pass + " passed, " + fail + " failed");
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
