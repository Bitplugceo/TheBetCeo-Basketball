/* PART of index.html. */
let BB_ARCHIVE_QUEUE_MEM = null;
let BB_ARCHIVE_QUEUE_READY = null;
let BB_ARCHIVE_QUEUE_WRITE = Promise.resolve();
function bbArchiveEmptyQueue() { return { records: {}, overflow: [] }; }
function bbArchiveParseQueue(v) {
  if (!v || typeof v !== "object" || !v.records || typeof v.records !== "object" || Array.isArray(v.records)) return null;
  if (!Array.isArray(v.overflow)) v.overflow = [];
  return v;
}
function bbArchiveQueueMerge(base, extra) {
  const out = bbArchiveParseQueue(base) || bbArchiveEmptyQueue();
  const add = bbArchiveParseQueue(extra);
  if (!add) return out;
  const has = new Set(Object.keys(out.records).concat(out.overflow.map(function (r) { return String(r && r.signature || ""); })));
  Object.keys(add.records).forEach(function (sig) { if (!has.has(String(sig))) { Object.defineProperty(out.records, sig, { value: add.records[sig], enumerable: true, writable: true, configurable: true }); has.add(String(sig)); } });
  add.overflow.forEach(function (r) { const sig = String(r && r.signature || ""); if (sig && !has.has(sig)) { out.overflow.push(r); has.add(sig); } });
  return out;
}
async function bbArchiveEnsureQueueReady() {
  if (BB_ARCHIVE_QUEUE_MEM) return BB_ARCHIVE_QUEUE_MEM;
  if (BB_ARCHIVE_QUEUE_READY) return BB_ARCHIVE_QUEUE_READY;
  BB_ARCHIVE_QUEUE_READY = (async function () {
    let idbQueue = null, legacyQueue = null, idbError = null;
    try { idbQueue = bbArchiveParseQueue(await _bbIdbTx("readonly", function (store) { return store.get(BB_ARCHIVE_QUEUE_KEY); }, 8000)); }
    catch (e) { idbError = e; }
    try { const raw = localStorage.getItem(BB_ARCHIVE_QUEUE_KEY); legacyQueue = raw ? bbArchiveParseQueue(JSON.parse(raw)) : null; } catch (_e) {}
    if (idbQueue) BB_ARCHIVE_QUEUE_MEM = bbArchiveQueueMerge(idbQueue, legacyQueue);
    else BB_ARCHIVE_QUEUE_MEM = legacyQueue || bbArchiveEmptyQueue();
    if (legacyQueue) {
      try {
        await _bbIdbTx("readwrite", function (store) { store.put(BB_ARCHIVE_QUEUE_MEM, BB_ARCHIVE_QUEUE_KEY); return null; }, 10000);
        try { localStorage.removeItem(BB_ARCHIVE_QUEUE_KEY); } catch (_removeLegacy) {}
        bbArchiveLog("pending-snapshot queue migrated to IndexedDB", { records: Object.keys(BB_ARCHIVE_QUEUE_MEM.records).length, overflow: BB_ARCHIVE_QUEUE_MEM.overflow.length });
      } catch (e) {
        bbArchiveLog("pending-snapshot legacy queue kept for migration retry; IndexedDB is unavailable", { error: String(e && e.message || e), previousReadError: idbError && String(idbError.message || idbError) });
      }
    } else if (idbError) {
      bbArchiveLog("pending-snapshot queue IndexedDB read failed; new queue remains in memory until persistence is available", { error: String(idbError && idbError.message || idbError) });
    }
    return BB_ARCHIVE_QUEUE_MEM;
  })().catch(function (e) {
    BB_ARCHIVE_QUEUE_READY = null;
    if (!BB_ARCHIVE_QUEUE_MEM) BB_ARCHIVE_QUEUE_MEM = bbArchiveEmptyQueue();
    bbArchiveLog("pending-snapshot queue initialization failed; keeping an in-memory queue for this session", { error: String(e && e.message || e) });
    return BB_ARCHIVE_QUEUE_MEM;
  });
  return BB_ARCHIVE_QUEUE_READY;
}
function bbArchiveLoadQueue() {
  if (!BB_ARCHIVE_QUEUE_MEM) BB_ARCHIVE_QUEUE_MEM = bbArchiveEmptyQueue();
  return BB_ARCHIVE_QUEUE_MEM;
}
async function bbArchiveSaveQueue(q) {
  const next = bbArchiveParseQueue(q) || bbArchiveEmptyQueue();
  BB_ARCHIVE_QUEUE_MEM = next;
  const snapshot = JSON.parse(JSON.stringify(next));
  BB_ARCHIVE_QUEUE_WRITE = BB_ARCHIVE_QUEUE_WRITE.catch(function () {}).then(function () {
    return _bbIdbTx("readwrite", function (store) { store.put(snapshot, BB_ARCHIVE_QUEUE_KEY); return null; }, 10000);
  });
  try {
    await BB_ARCHIVE_QUEUE_WRITE;
    try { localStorage.removeItem(BB_ARCHIVE_QUEUE_KEY); } catch (_removeLegacy) {}
    return true;
  } catch (e) {
    bbArchiveLog("PENDING-SNAPSHOT IndexedDB queue write failed — queue retained in memory for retry", { error: String(e && e.message || e), records: Object.keys(next.records).length, overflow: next.overflow.length });
    try { bbArchiveAlertThrottled("queue_idb_write", "[archive] pending-snapshot IndexedDB write failed — records are retained in memory for this session and will retry; keep the app open until online sync completes"); } catch (_alert) {}
    return false;
  }
}
function bbArchiveQueueHas(q, sig) {
  return !!(q && q.records && Object.prototype.hasOwnProperty.call(q.records, sig) && q.records[sig]) || !!(q && Array.isArray(q.overflow) && q.overflow.some(r => r && String(r.signature) === String(sig)));
}
function bbArchiveQueueInsert(q, record, opts) {
  if (!q || !record || !record.signature) return false;
  const sig = String(record.signature);
  if (!q.records || typeof q.records !== "object") q.records = {};
  if (!Array.isArray(q.overflow)) q.overflow = [];
  if (bbArchiveQueueHas(q, sig)) return true;
  const total = Object.keys(q.records).length + q.overflow.length;
  if (total >= BB_ARCHIVE_MAX_QUEUE + BB_ARCHIVE_MAX_OVERFLOW) {
    if (opts && opts.backlog) return false;
    bbArchiveLog("QUEUE FULL — new snapshot REFUSED; stays an unverified preview", { total: total });
    bbArchiveAlertThrottled("queue_full", "[archive] pending-snapshot queue full (" + total + ") — new pick NOT archived (preview only); open the app online to drain to R2");
    return false;
  }
  Object.defineProperty(q.records, sig, { value: record, enumerable: true, writable: true, configurable: true });
  const sigs = Object.keys(q.records);
  if (sigs.length > BB_ARCHIVE_MAX_QUEUE) {
    sigs.map(s => ({ s: s, at: String(q.records[s] && q.records[s].archivedAt || "") })).sort((a, b) => a.at.localeCompare(b.at))
      .slice(0, sigs.length - BB_ARCHIVE_MAX_QUEUE).forEach(({ s }) => { q.overflow.push(q.records[s]); delete q.records[s]; });
  }
  return true;
}
function bbArchiveFlagPreview(p) {
  if (!p || p.isShadow) return;
  if (p.archive && p.archive.status === "r2_verified") return;
  if (!p.archive || p.archive.status !== "preview") p.archive = { status: "preview", attempts: Number(p.archive && p.archive.attempts || 0) };
}
function bbArchiveMarkSignaturesVerified(sigs, info) {
  try {
    const st = typeof g_trackerState !== "undefined" ? g_trackerState : null;
    if (!st) return;
    const done = new Set(sigs);
    const infoFor = s => (info && typeof info === "object" ? info[s] : null) || {};
    let changed = false;
    [ st.activePicks, st.archivedPicks ].forEach(list => (Array.isArray(list) ? list : []).forEach(p => {
      const s = String(p && (p.signature || p.pickId) || "");
      if (s && done.has(s) && (!p.archive || p.archive.status !== "r2_verified")) {
        const i = infoFor(s);
        p.archive = { status: "r2_verified", checksum: typeof info === "string" ? info : i.checksum || null, recordId: i.recordId || null, verifiedAt: new Date().toISOString() };
        changed = true;
      }
    }));
    if (changed && typeof saveTrackedPicks === "function" && Array.isArray(st.activePicks)) saveTrackedPicks(st.activePicks);
  } catch (_e) {}
}
async function bbArchiveWriteAndVerifyPick(rec) {
  const sig = String(rec.signature);
  const w = await bbArchiveWriteRecord("pick", sig, rec, {
    source: "bb-engine/pick-archiver", retrievedAt: rec.archivedAt || undefined,
    competitionId: rec.event && rec.event.competitionId, fixtureId: rec.event && rec.event.eventId
  });
  if (!w.ok) return { ok: false, sig: sig, reason: w.reason, status: w.status || null };
  const expectId = bbArchiveHexOf(w.checksum);
  if (!w.recordId || w.recordId !== expectId) return { ok: false, sig: sig, reason: "record_id_mismatch" };
  const pull = await bbArchivePull("records/pick/" + w.recordId);
  if (!pull.ok) return { ok: false, sig: sig, reason: "readback_" + pull.reason, status: pull.status || null, diagnostic: pull.diagnostic || null };
  const got = await bbArchiveChecksum(pull.body);
  if (got !== w.checksum || pull.recordId !== w.recordId) return { ok: false, sig: sig, reason: "readback_checksum_mismatch", expected: w.checksum, got: got };
  return { ok: true, sig: sig, recordId: w.recordId, checksum: got, created: w.created, etag: pull.r2 && pull.r2.etag || null };
}
async function bbArchiveFlushSamples() {
  if (g_bbArchiveFlushInFlight) return { ok: false, reason: "in_flight" };
  g_bbArchiveFlushInFlight = true;
  let q, sigs;
  try { await bbArchiveEnsureQueueReady(); q = bbArchiveLoadQueue(); sigs = Object.keys(q.records || {}); } catch (e) { g_bbArchiveFlushInFlight = false; throw e; }
  if (!sigs.length && !(Array.isArray(q.overflow) && q.overflow.length)) { g_bbArchiveFlushInFlight = false; return { ok: true, skipped: true, verified: 0 }; }
  let verifiedTotal = 0, lastResult = null;
  try {
    while (true) {
      q = bbArchiveLoadQueue();
      const batch = (Array.isArray(q.overflow) ? q.overflow : []).slice(0, BB_ARCHIVE_FLUSH_CHUNK).filter(r => r && r.signature);
      if (batch.length < BB_ARCHIVE_FLUSH_CHUNK) {
        const recSigs = Object.keys(q.records).map(s => ({ s, at: q.records[s] && q.records[s].archivedAt || "" })).sort((a, b) => String(a.at).localeCompare(String(b.at)));
        for (const { s } of recSigs) {
          if (batch.length >= BB_ARCHIVE_FLUSH_CHUNK) break;
          const rec = q.records[s];
          if (rec && rec.signature && !batch.some(b => String(b.signature) === String(rec.signature))) batch.push(rec);
        }
      }
      if (!batch.length) {
        if (Array.isArray(q.overflow) && q.overflow.length || Object.keys(q.records || {}).some(k => !(q.records[k] && q.records[k].signature))) lastResult = { ok: false, reason: "invalid_queue_entries", verified: 0 };
        break;
      }
      const results = [];
      for (let i = 0; i < batch.length; i += BB_ARCHIVE_FLUSH_CONCURRENCY) {
        const group = batch.slice(i, i + BB_ARCHIVE_FLUSH_CONCURRENCY);
        const part = await Promise.all(group.map(rec => bbArchiveWriteAndVerifyPick(rec).catch(e => ({ ok: false, sig: String(rec.signature), reason: "exception_" + String(e && e.message || e) }))));
        part.forEach(r => results.push(r));
      }
      const okRes = results.filter(r => r.ok);
      const failRes = results.filter(r => !r.ok);
      if (okRes.length) {
        const doneSigs = okRes.map(r => r.sig);
        q = bbArchiveLoadQueue();
        if (Array.isArray(q.overflow) && q.overflow.length) q.overflow = q.overflow.filter(r => !r || doneSigs.indexOf(String(r.signature)) === -1);
        doneSigs.forEach(s => { delete q.records[s]; });
        await bbArchiveSaveQueue(q);
        const info = {};
        okRes.forEach(r => { info[r.sig] = { checksum: r.checksum, recordId: r.recordId }; });
        bbArchiveMarkSignaturesVerified(doneSigs, info);
        verifiedTotal += okRes.length;
        lastResult = { ok: true, verified: okRes.length, checksum: okRes[okRes.length - 1].checksum, savedAt: new Date().toISOString() };
      }
      if (!okRes.length && failRes.length) lastResult = { ok: false, reason: failRes[0].reason, verified: 0 };
      const permanent = failRes.filter(bbArchivePermanentFailure);
      if (permanent.length) {
        const deadSigs = permanent.map(r => r.sig);
        q = bbArchiveLoadQueue();
        if (Array.isArray(q.overflow)) q.overflow = q.overflow.filter(r => !r || deadSigs.indexOf(String(r.signature)) === -1);
        deadSigs.forEach(s => { delete q.records[s]; });
        await bbArchiveSaveQueue(q);
        bbArchiveLog("pick record permanently rejected — not archived and taken out of the queue", { count: permanent.length, reason: permanent[0].reason, signatures: deadSigs });
        bbArchiveAlertThrottled("rejected", "[archive] " + permanent.length + " pick record(s) were rejected by the server (" + permanent[0].reason + ") and were not archived. The picks themselves stay in the tracker.");
      }
      const transientFails = failRes.filter(r => !bbArchivePermanentFailure(r));
      if (!transientFails.length && (okRes.length || permanent.length)) continue;
      if (failRes.length) {
        const f = transientFails[0] || failRes[0];
        bbArchiveLog(f.reason === "readback_checksum_mismatch" ? "Decision 7 read-back checksum MISMATCH — records stay unverified" : "pick record write/read-back failed — queue kept for retry", { reason: f.reason, status: f.status || null, diagnostic: f.diagnostic || null, failed: failRes.length, pending: batch.length });
        lastResult = { ok: false, reason: f.reason, verified: okRes.length };
        break;
      }
    }
    if (verifiedTotal && lastResult && lastResult.ok) {
      bbArchiveLog("Decision 7 verified in R2", { verified: verifiedTotal, checksum: lastResult.checksum, savedAt: lastResult.savedAt });
      return { ok: true, verified: verifiedTotal, checksum: lastResult.checksum, savedAt: lastResult.savedAt };
    }
    if (verifiedTotal && lastResult && !lastResult.ok) return Object.assign({}, lastResult, { verified: verifiedTotal });
    return lastResult || { ok: true, skipped: true, verified: 0 };
  } finally {
    g_bbArchiveFlushInFlight = false;
  }
}
/* Design: A phone sends only your own new picks; back-ups of the tracker and learner stay on the server. */
function bbArchiveIsPhone() { return window.__bbShadowRun !== true; }
async function bbArchiveVerifyPendingPicks() {
  if (!bbArchiveUser()) return { ok: false, reason: "no_user" };
  if (bbArchiveIsPhone()) { await bbArchiveEnsureQueueReady(); return await bbArchiveFlushSamples(); }
  await bbArchiveEnsureQueueReady();
  const st = typeof g_trackerState !== "undefined" ? g_trackerState : null;
  const q = bbArchiveLoadQueue();
  let added = 0;
  const queued = Object.keys(q.records || {}).length + (Array.isArray(q.overflow) ? q.overflow.length : 0);
  let room = queued < BB_ARCHIVE_BACKLOG_LOW ? BB_ARCHIVE_BACKLOG_STEP : 0;
  [ st && st.activePicks, st && st.archivedPicks ].forEach(list => (Array.isArray(list) ? list : []).forEach(p => {
    if (room <= 0) return;
    if (!p || p.isShadow) return;
    const s = String(p.signature || p.pickId || "");
    if (!s || bbArchiveQueueHas(q, s)) return;
    if (p.archive && p.archive.status === "r2_verified") return;
    const rec = bbArchiveBuildPickRecord(p);
    if (rec && bbArchiveQueueInsert(q, rec, { backlog: true })) { added++; room--; }
  }));
  if (added && !(await bbArchiveSaveQueue(q))) added = 0;
  const r = await bbArchiveFlushSamples();
  return Object.assign({ queued: added }, r);
}
async function bbArchiveOnPicksChanged(newPicks) {
  try {
    if (!bbArchiveUser()) return;
    await bbArchiveEnsureQueueReady();
    const q = bbArchiveLoadQueue();
    let added = 0;
    (Array.isArray(newPicks) ? newPicks : []).forEach(p => {
      if (!p || p.isShadow || p.autoPick && bbArchiveIsPhone()) return;
      const s = String(p.signature || p.pickId || "");
      if (!s || bbArchiveQueueHas(q, s)) return;
      const rec = bbArchiveBuildPickRecord(p);
      if (rec && bbArchiveQueueInsert(q, rec)) added++;
    });
    if (added) {
      if (await bbArchiveSaveQueue(q)) await bbArchiveFlushSamples();
    }
    bbArchiveScheduleTrackerBackup();
  } catch (_e) {}
}
const BB_ARCHIVE_LEAN_DROP = [ "snapshot", "diagnostics", "fatigueDiagnostics", "fatigueDiag", "advancedStatsDiagnostic", "volatilityDiagnostic", "engineABSnapshot", "integrityDecisionPath", "calibrationProvenance", "marketIntegrity", "massacre", "intelligence", "shadowIntelligence", "teamMemory", "trackerFeedback" ];
function bbArchiveLeanPick(p) {
  if (!p || typeof p !== "object") return p;
  const o = Object.assign({}, p);
  BB_ARCHIVE_LEAN_DROP.forEach(k => { delete o[k]; });
  return o;
}
function bbArchiveLeanPicks(arr) {
  return Array.isArray(arr) ? arr.map(bbArchiveLeanPick) : [];
}
function bbArchiveBodyFromTrackerState(st) {
  return {
    schema: BB_ARCHIVE_SCHEMA_TRACKER,
    savedAt: new Date().toISOString(),
    stats: st && st.stats || null,
    activePicks: bbArchiveLeanPicks(st && st.activePicks),
    archivedPicks: bbArchiveLeanPicks(st && st.archivedPicks),
    deletedSignatures: st && Array.isArray(st.deletedSignatures) ? st.deletedSignatures.slice() : [],
    lifetimeLedger: st && st.lifetimeLedger || null
  };
}
function bbArchiveStableTrackerBody(st) {
  return {
    schema: BB_ARCHIVE_SCHEMA_TRACKER,
    stats: st && st.stats || null,
    activePicks: bbArchiveLeanPicks(st && st.activePicks),
    archivedPicks: bbArchiveLeanPicks(st && st.archivedPicks),
    deletedSignatures: st && Array.isArray(st.deletedSignatures) ? st.deletedSignatures.slice() : [],
    lifetimeLedger: st && st.lifetimeLedger || null
  };
}
/* the way back: what is there now and the copy are put together, and what was deleted at either place stays deleted */
async function bbArchiveRestorePicks() {
  const pull = await bbArchivePull("picks"), body = pull && pull.ok ? pull.body : null;
  if (!body || body.schema !== BB_ARCHIVE_SCHEMA_TRACKER || !Array.isArray(body.activePicks) || !Array.isArray(body.archivedPicks)) return { ok: false, reason: pull && pull.reason || "no_copy" };
  if (!body.activePicks.length && !body.archivedPicks.length) return { ok: true, restored: 0 };
  normalizeTrackerState(mergeTrackerStates(g_trackerState || {}, Object.assign({}, body, { updatedAt: body.savedAt })));
  await saveTrackerStateToLocal();
  try { renderTrackedPicks(); } catch (_e) {}
  return { ok: true, restored: g_trackerState.activePicks.length + g_trackerState.archivedPicks.length };
}
async function bbArchivePushTrackerState(force) {
  const st = typeof g_trackerState !== "undefined" ? g_trackerState : null;
  if (!st) return { ok: false, reason: "no_state" };
  if (!force && isTrackerStateMeaningfullyEmpty(st) && !(st.deletedSignatures || []).length) {
    const back = await bbArchiveRestorePicks();
    if (!back.ok || back.restored) return { ok: back.ok, skipped: true, reason: back.restored ? "restored" : "empty" };
  }
  const body = bbArchiveBodyFromTrackerState(st);
  const fp = await bbArchiveFingerprint(bbArchiveStableTrackerBody(st));
  if (!force) {
    let storedFp = "";
    try {
      storedFp = String(localStorage.getItem(BB_ARCHIVE_TRACKER_FP_KEY) || "");
    } catch (_e) {}
    if (storedFp === fp) return { ok: true, skipped: true, reason: "unchanged" };
    const status = await bbArchivePull("status");
    const srvFp = status.ok && status.status && status.status.picks && status.status.picks.latest ? String(status.status.picks.latest.fingerprint || "") : "";
    if (srvFp && srvFp === fp) {
      try {
        localStorage.setItem(BB_ARCHIVE_TRACKER_FP_KEY, fp);
      } catch (_e) {}
      return { ok: true, skipped: true, reason: "server_unchanged" };
    }
  }
  const push = await bbArchivePush("picks", Object.assign({}, body, { fingerprint: fp }));
  if (push.ok) {
    try {
      localStorage.setItem(BB_ARCHIVE_TRACKER_FP_KEY, fp);
    } catch (_e) {}
  }
  return push;
}
