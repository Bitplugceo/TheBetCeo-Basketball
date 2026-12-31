/* PART of index.html. */
async function bbArchivePull(sub) {
  const user = bbArchiveUser();
  if (!user) return { ok: false, reason: "no_user" };
  if (sub === "status") {
    const _memo = window.__bbArchivePullMemo && window.__bbArchivePullMemo["status|" + user];
    if (_memo && Date.now() - _memo.at < 60000) return _memo.val;
  }
  const parts = String(sub || "").split("/");
  const recordRead = parts[0] === "records";
  const exactRecordRead = recordRead && parts.length === 3;
  const expectedKind = exactRecordRead ? parts[1] : null;
  const expectedRecordId = exactRecordRead ? parts[2] : null;
  let lastError = "", lastDiagnostic = null, lastStatus = null;
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const requestUrl = bbArchiveUrl(sub) + (String(bbArchiveUrl(sub)).indexOf("?") >= 0 ? "&" : "?") + "_bbRead=" + Date.now() + "-" + attempt;
      const res = await bbArchiveFetch(requestUrl, { method: "GET", cache: "no-store", headers: { "X-Engine-User": user, "Cache-Control": "no-cache" } }, 20000);
      lastStatus = res.status;
      const responseText = await res.text();
      let data = null, parseFailed = false;
      try { data = responseText ? JSON.parse(responseText) : null; } catch (_parseError) { parseFailed = true; }
      const responseKeys = data && typeof data === "object" ? Object.keys(data).slice(0, 12) : [];
      lastDiagnostic = { contentType: res.headers.get("content-type") || "", bytes: responseText.length, keys: responseKeys };
      const validRecord = !exactRecordRead || !!(data && data.recordId === expectedRecordId && data.kind === expectedKind && data.body && typeof data.body === "object" && !Array.isArray(data.body));
      if (res.ok && data && data.ok === true && validRecord) {
        const _out = { ok: true, body: data.body || null, savedAt: data.savedAt || null, status: data.status || null,
          r2: data.r2 || null, recordId: data.recordId || null, sha256: data.sha256 || null, items: data.items || null,
          pointer: data.chunked === true ? { runId: data.runId || null, total: data.total, fingerprint: data.fingerprint || null, parts: data.parts || null } : null };
        if (sub === "status") (window.__bbArchivePullMemo = window.__bbArchivePullMemo || {})["status|" + user] = { at: Date.now(), val: _out };
        return _out;
      }
      if (res.ok && recordRead) {
        lastError = parseFailed ? "invalid_json_http_200" : !data ? "empty_payload_http_200" : data.ok !== true ? String(data.error || "unexpected_payload_http_200") : "incomplete_record_http_200";
        if (exactRecordRead) lastDiagnostic = Object.assign({}, lastDiagnostic, { recordIdMatch: !!(data && data.recordId === expectedRecordId), kindMatch: !!(data && data.kind === expectedKind), bodyPresent: !!(data && data.body && typeof data.body === "object") });
      } else {
        lastError = data && data.error ? String(data.error) : parseFailed ? "invalid_json_http_" + res.status : "http_" + res.status;
      }
      const retryable = recordRead && res.ok || res.status === 429 || res.status >= 500 || (recordRead && res.status === 404);
      if (!retryable || attempt === 3) return { ok: false, reason: lastError, status: res.status, retryable: retryable, diagnostic: lastDiagnostic };
    } catch (e) {
      lastError = String(e && e.message || e);
      lastDiagnostic = { exception: String(e && e.name || "Error") };
      if (attempt === 3) return { ok: false, reason: lastError, status: lastStatus, retryable: true, diagnostic: lastDiagnostic };
    }
    await new Promise(function (resolve) { setTimeout(resolve, 300 * Math.pow(2, attempt)); });
  }
  return { ok: false, reason: lastError || "transient_read_failed", status: lastStatus, retryable: true, diagnostic: lastDiagnostic };
}
async function bbArchiveWriteRecord(kind, recordKey, payload, meta) {
  meta = meta || {};
  if (BB_ARCHIVE_RECORD_KINDS.indexOf(kind) === -1) return { ok: false, reason: "bad_kind" };
  if (!meta.source) return { ok: false, reason: "provenance_required" };
  let key = String(recordKey == null ? "" : recordKey);
  if (!BB_ARCHIVE_KEY_RE.test(key)) {
    if (!key) return { ok: false, reason: "record_key_required" };
    const hx = bbArchiveHexOf(await bbArchiveChecksum({ recordKey: key }));
    if (!hx) return { ok: false, reason: "sha256_unavailable" };
    key = "k-" + hx;
  }
  const env = {
    schema: "bb-archive-" + kind + "-v1", kind: kind, recordKey: key, supersedes: meta.supersedes || null,
    provenance: { source: String(meta.source), retrievedAt: meta.retrievedAt || new Date().toISOString() },
    competitionId: meta.competitionId == null ? null : String(meta.competitionId),
    seasonId: meta.seasonId == null ? null : String(meta.seasonId),
    fixtureId: meta.fixtureId == null ? null : String(meta.fixtureId),
    payload: payload
  };
  return bbArchivePush("records/" + kind, env);
}
const _bbArchiveScore = v => { const n = typeof v === "number" ? v : typeof v === "string" && v.trim() !== "" ? Number(v) : NaN; return Number.isFinite(n) && n >= 0 ? Math.round(n) : null; };
const _bbArchiveFin = v => typeof v === "number" && Number.isFinite(v) ? Math.round(v) : null;
function bbArchiveRowIdentity(r) {
  if (!r || typeof r !== "object") return null;
  const id = r.eventId == null ? "" : String(r.eventId);
  if (!id) return null;
  return {
    eventId: id,
    date: r.date || null,
    competitionId: r.competitionId == null ? null : String(r.competitionId),
    seasonId: r.seasonId == null ? null : String(r.seasonId),
    isHome: r.isHome === true ? true : r.isHome === false ? false : null,
    myFT: _bbArchiveScore(r.myFT),
    oppFT: _bbArchiveScore(r.oppFT)
  };
}
