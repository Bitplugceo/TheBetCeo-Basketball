/* PART of index.html. */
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
