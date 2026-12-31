/* PART of index.html. */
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
