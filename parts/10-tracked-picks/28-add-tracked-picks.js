/* PART of index.html. */
let g_bbArchiveTrackerFails = 0;
let g_bbArchiveTrackerNextAt = 0;
function bbArchiveScheduleTrackerBackup() {
  if (bbArchiveIsPhone()) return;
  if (g_bbArchiveTrackerTimer) return;
  const wait = Math.max(12000, g_bbArchiveTrackerNextAt - Date.now());
  g_bbArchiveTrackerTimer = setTimeout(() => {
    g_bbArchiveTrackerTimer = null;
    bbArchivePushTrackerState(false).then(r => {
      if (r.ok) {
        g_bbArchiveTrackerFails = 0;
        g_bbArchiveTrackerNextAt = 0;
        return;
      }
      g_bbArchiveTrackerFails++;
      const backoff = Math.min(30 * 60000, 60000 * Math.pow(2, g_bbArchiveTrackerFails - 1));
      g_bbArchiveTrackerNextAt = Date.now() + backoff;
      bbArchiveLog("warning: tracker R2 backup did not finish — next try in " + Math.round(backoff / 60000) + " min (picks are safe on this device and in cloud sync)", { reason: r.reason });
      bbArchiveScheduleTrackerBackup();
    }).catch(() => {});
  }, wait);
}
async function bbArchiveBackupLedger(force) {
  if (!force && bbArchiveIsPhone()) return { ok: true, skipped: true, reason: "server_keeps_it" };
  if (g_bbArchiveLedgerInFlight) return { ok: false, reason: "in_flight" };
  let games = null;
  try {
    if (typeof bbStoreLoad === "function") games = bbStoreLoad(); else games = JSON.parse(localStorage.getItem("BB_TEAM_RESULTS_V1") || "{}");
  } catch (_e) {
    games = null;
  }
  if (games && typeof games === "object" && games.games && typeof games.games === "object" && !Array.isArray(games.games) && Object.keys(games).length <= 4) games = games.games;
  if (!games || typeof games !== "object" || !Object.keys(games).length) return { ok: true, skipped: true, reason: "no_ledger" };
  g_bbArchiveLedgerInFlight = true;
  try {
    const fp = await bbArchiveChecksum({ schema: BB_ARCHIVE_SCHEMA_LEDGER, source: "BB_TEAM_RESULTS_V1", games: games });
    if (!force) {
      const status = await bbArchivePull("status");
      const lt = status.ok && status.status && status.status.ledger && status.status.ledger.latest;
      if (lt && String(lt.fingerprint || "") === fp) return { ok: true, skipped: true, reason: "server_unchanged" };
    }
    const bins = [];
    let cur = {}, size = 0;
    Object.keys(games).sort().forEach(k => {
      const n = JSON.stringify(games[k]).length + k.length + 8;
      if (size + n > BB_ARCHIVE_LEDGER_PART_BYTES && Object.keys(cur).length) { bins.push(cur); cur = {}; size = 0; }
      cur[k] = games[k];
      size += n;
    });
    bins.push(cur);
    if (bins.length > BB_ARCHIVE_LEDGER_MAX_PARTS) {
      try { if (typeof triggerGlobalEngineAlert === "function") triggerGlobalEngineAlert("[archive] ledger needs more than " + BB_ARCHIVE_LEDGER_MAX_PARTS + " parts — backup refused"); } catch (_a) {}
      return { ok: false, reason: "too_many_parts" };
    }
    const runId = "L" + Date.now().toString(36) + "-" + fp.slice(7, 15);
    const sums = [];
    const savedAt = new Date().toISOString();
    for (let seq = 0; seq < bins.length; seq++) {
      const part = { chunkSchema: "bb-hist-ledger-chunks-v1", runId: runId, seq: seq, total: bins.length, savedAt: savedAt, fingerprint: fp, games: bins[seq] };
      if (seq === 0) part.head = { schema: BB_ARCHIVE_SCHEMA_LEDGER, source: "BB_TEAM_RESULTS_V1", gameCount: Object.keys(games).length };
      const p = await bbArchivePush("ledger-chunk", part);
      if (!p.ok) { bbArchiveLog("ledger part upload failed — previous pointer stays valid", { seq: seq, reason: p.reason }); return { ok: false, reason: "part_" + seq + "_" + p.reason }; }
      sums.push(p.checksum);
    }
    const merged = {};
    for (let seq = 0; seq < bins.length; seq++) {
      const r = await bbArchivePull("ledger-chunk?run=" + runId + "&seq=" + seq);
      if (!r.ok || !r.body || await bbArchiveChecksum(r.body) !== sums[seq] || (r.sha256 && r.sha256 !== bbArchiveHexOf(sums[seq]))) return { ok: false, reason: "readback_part_" + seq };
      Object.assign(merged, r.body.games);
    }
    const back = await bbArchiveChecksum({ schema: BB_ARCHIVE_SCHEMA_LEDGER, source: "BB_TEAM_RESULTS_V1", games: merged });
    if (back !== fp) return { ok: false, reason: "reassembly_fingerprint_mismatch" };
    const ptr = await bbArchivePull("ledger");
    if (!ptr.ok || !ptr.pointer || ptr.pointer.runId !== runId || Number(ptr.pointer.total) !== bins.length || String(ptr.pointer.fingerprint || "") !== fp)
      return { ok: false, reason: "pointer_not_updated" };
    return { ok: true, runId: runId, parts: bins.length, fingerprint: fp, checksum: fp };
  } finally {
    g_bbArchiveLedgerInFlight = false;
  }
}
function bbArchiveBoot() {
  if (!bbArchiveUser()) return;
  bbArchiveVerifyPendingPicks().catch(() => {});
  bbArchiveBackupLedger(false).catch(() => {});
  bbArchiveBackupConfigs(false).catch(() => {});
}
