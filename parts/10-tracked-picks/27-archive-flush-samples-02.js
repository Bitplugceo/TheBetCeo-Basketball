/* PART of index.html. */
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
