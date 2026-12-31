/* PART of new-worker.js. */
async function histHandleRecordPut(request, env, userKey, kind) {
  if (HIST_REC_KINDS.indexOf(kind) === -1) return histJson({ ok: false, v: 1, error: "bad_kind" }, 400);
  const len = Number(request.headers.get("Content-Length") || 0);
  if (len > HIST_REC_MAX_BYTES) return histJson({ ok: false, v: 1, error: "body_too_large", maxBytes: HIST_REC_MAX_BYTES }, 413);
  const rb = await histReadBodyText(request, HIST_REC_MAX_BYTES);
  if (rb.error) return rb.error;
  const id = await histSha256Hex(new TextEncoder().encode(rb.text));
  if (String(request.headers.get("X-Content-SHA256") || "").toLowerCase() !== id)
    return histJson({ ok: false, v: 1, error: "checksum_mismatch", actual: id }, 400);
  let rec = null;
  try { rec = JSON.parse(rb.text); } catch (_e) { return histJson({ ok: false, v: 1, error: "bad_json" }, 400); }
  if (!rec || typeof rec !== "object" || Array.isArray(rec) || !rec.schema || !HIST_KEY_RE.test(String(rec.recordKey || ""))
    || !rec.provenance || !rec.provenance.source || !rec.provenance.retrievedAt)
    return histJson({ ok: false, v: 1, error: "bad_envelope" }, 400);
  if (rec.supersedes != null && !HIST_SHA_RE.test(String(rec.supersedes)))
    return histJson({ ok: false, v: 1, error: "bad_supersedes" }, 400);
  const base = HIST_V1_PREFIX + userKey + "/";
  const bucket = env.BRAIN_BUCKET;
  const put = await bucket.put(base + "records/" + kind + "/" + id + ".json", rb.text, { onlyIf: { etagDoesNotMatch: "*" }, customMetadata: { sha256: id } });
  try { await bucket.put(base + "records-index/" + kind + "/" + String(rec.recordKey) + "/" + id, ""); } catch (_ie) { return histJson({ ok: false, v: 1, error: "index_write_failed", retryable: true, recordId: id }, 503); }
  return histJson({ ok: true, v: 1, kind, recordId: id, created: put !== null, r2: { etag: put ? put.etag || null : null, size: rb.byteLength } });
}
__name(histHandleRecordPut, "histHandleRecordPut");
async function histHandleRecordGet(env, userKey, kind, id) {
  if (HIST_REC_KINDS.indexOf(kind) === -1) return histJson({ ok: false, v: 1, error: "bad_kind" }, 400);
  if (!HIST_SHA_RE.test(String(id))) return histJson({ ok: false, v: 1, error: "bad_record_id" }, 400);
  try {
    const o = await env.BRAIN_BUCKET.get(HIST_V1_PREFIX + userKey + "/records/" + kind + "/" + id + ".json");
    if (!o) return histJson({ ok: false, v: 1, error: "no_record" }, 404);
    const text = await o.text();
    if (await histSha256Hex(new TextEncoder().encode(text)) !== id)
      return histJson({ ok: false, v: 1, error: "stored_corrupt" }, 500);
    return histJson({ ok: true, v: 1, kind, recordId: id, body: JSON.parse(text), r2: { etag: o.etag || null, size: bytesOf(text) } });
  } catch (e) {
    return histJson({ ok: false, v: 1, error: "r2_read_failed", retryable: true, detail: String(e && e.message || e).slice(0, 180) }, 503);
  }
}
__name(histHandleRecordGet, "histHandleRecordGet");
async function histHandleRecordList(env, userKey, kind, searchParams) {
  if (HIST_REC_KINDS.indexOf(kind) === -1) return histJson({ ok: false, v: 1, error: "bad_kind" }, 400);
  const key = searchParams.get("key");
  if (key != null && !HIST_KEY_RE.test(key)) return histJson({ ok: false, v: 1, error: "bad_key" }, 400);
  const limit = Math.min(1000, Math.max(1, Number(searchParams.get("limit")) || 500));
  const prefix = HIST_V1_PREFIX + userKey + "/records-index/" + kind + "/" + (key != null ? key + "/" : "");
  const arg = { prefix, limit };
  const cursor = searchParams.get("cursor");
  if (cursor) arg.cursor = cursor;
  const r = await env.BRAIN_BUCKET.list(arg);
  const items = ((r && r.objects) || []).map((o) => {
    const rest = o.key.slice((HIST_V1_PREFIX + userKey + "/records-index/" + kind + "/").length).split("/");
    return { recordKey: rest[0], recordId: rest[1] };
  }).filter((x) => x.recordKey && HIST_SHA_RE.test(x.recordId || ""));
  return histJson({ ok: true, v: 1, kind, items, truncated: !!(r && r.truncated), cursor: r && r.truncated ? r.cursor : null });
}
__name(histHandleRecordList, "histHandleRecordList");
async function histHandleGet(env, userKey, sub) {
  const bucket = env.BRAIN_BUCKET;
  if (sub === "status") {
    const out = {};
    for (const kind of HIST_KINDS) {
      const latestRaw = await bucket.get(HIST_V1_PREFIX + userKey + "/" + kind + "/latest.json");
      let latest = null;
      try { latest = latestRaw ? JSON.parse(await latestRaw.text()) : null; } catch (e) { latest = null; }
      const listed = await histListVersions(bucket, userKey, kind);
      out[kind] = { versions: listed.objects.length, truncated: listed.truncated, latest: latest };
    }
    return histJson({ ok: true, v: 1, user: userKey, status: out });
  }
  if (HIST_KINDS.indexOf(sub) !== -1) {
    const obj = await bucket.get(HIST_V1_PREFIX + userKey + "/" + sub + "/latest.json");
    if (!obj) return histJson({ ok: false, v: 1, error: "no_backup" }, 404);
    let ptr = null;
    try { ptr = JSON.parse(await obj.text()); } catch (e) { ptr = null; }
    if (ptr && ptr.chunked === true && sub === "ledger") {
      return histJson({ ok: true, v: 1, kind: sub, chunked: true, runId: ptr.runId, total: ptr.total,
        savedAt: ptr.savedAt, bytes: ptr.bytes, fingerprint: ptr.fingerprint || null, parts: ptr.parts || null });
    }
    const ts = ptr && ptr.versionTs ? String(ptr.versionTs) : null;
    if (!ts) return histJson({ ok: false, v: 1, error: "bad_pointer" }, 500);
    const ver = await bucket.get(HIST_V1_PREFIX + userKey + "/" + sub + "/" + ts + ".json");
    if (!ver) return histJson({ ok: false, v: 1, error: "version_missing" }, 500);
    let wrapper = null;
    try { wrapper = JSON.parse(await ver.text()); } catch (e) { wrapper = null; }
    if (!wrapper || !wrapper.body) return histJson({ ok: false, v: 1, error: "bad_version" }, 500);
    return histJson({ ok: true, v: 1, kind: sub, savedAt: wrapper.savedAt, bytes: wrapper.bytes, body: wrapper.body, r2: { etag: ver.etag || null, versionTs: Number(ts) } });
  }
  return histJson({ ok: false, v: 1, error: "bad_kind" }, 400);
}
__name(histHandleGet, "histHandleGet");

const HIST_CHUNK_SCHEMA = "bb-hist-ledger-chunks-v1";
const HIST_CHUNK_MAX_BYTES = 12 * 1024 * 1024;
const HIST_CHUNK_MAX_PARTS = 500;
const HIST_CHUNK_RUN_RE = /^[A-Za-z0-9_-]{1,64}$/;
