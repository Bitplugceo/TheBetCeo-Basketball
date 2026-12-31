/* PART of new-worker.js. */
__name(bbEvidenceBaseRoute, "bbEvidenceBaseRoute");

/* Design: The team ratings of the games still to come (tools/ratings-job.mjs makes them every day), handed to the app as they are stored: no computing time, and a
   browser that opens the app again within three hours does not ask again. */
async function bbRatingsRoute(request, env) {
  if (request.method !== "GET") return learnJson({ ok: false, v: 1, error: "method_not_allowed" }, 405);
  if (new URL(request.url).searchParams.get("switches") === "1") { const sw = env && env.BRAIN_BUCKET ? await env.BRAIN_BUCKET.get("switches/v1/basketball.json") : null; return sw ? new Response(sw.body, { status: 200, headers: { ...CORS_HEADERS, "Content-Type": "application/json", "Cache-Control": "no-store" } }) : learnJson({ ok: false, v: 1, error: "no_switches_yet" }, 404); }
  /* ?health=1: is everything alive, written every hour (tools/health-job.mjs) */
  if (new URL(request.url).searchParams.get("health") === "1") { const h = env && env.BRAIN_BUCKET ? await env.BRAIN_BUCKET.get("health/v1/basketball.json") : null; return h ? new Response(h.body, { status: 200, headers: { ...CORS_HEADERS, "Content-Type": "application/json", "Cache-Control": "no-store" } }) : learnJson({ ok: false, v: 1, error: "no_health_yet" }, 404); }
  /* ?brain=1: how far the private brain is with its own test, totals only */
  if (new URL(request.url).searchParams.get("brain") === "1") { const b = env && env.BRAIN_BUCKET ? await env.BRAIN_BUCKET.get("brain/v1/basketball/status.json") : null; return b ? new Response(b.body, { status: 200, headers: { ...CORS_HEADERS, "Content-Type": "application/json", "Cache-Control": "private, max-age=300" } }) : learnJson({ ok: false, v: 1, error: "no_status_yet" }, 404); }
  /* ?players=1: what the missing players of the coming games are worth, made every hour (tools/players-job.mjs) */
  if (new URL(request.url).searchParams.get("players") === "1") { const p = env && env.BRAIN_BUCKET ? await env.BRAIN_BUCKET.get("bb-seasons/v1/players-play.json.gz") : null; return p ? new Response(p.body.pipeThrough(new DecompressionStream("gzip")), { status: 200, headers: { ...CORS_HEADERS, "Content-Type": "application/json", "Cache-Control": "private, max-age=600" } }) : learnJson({ ok: false, v: 1, error: "no_absences_yet" }, 404); }
  /* ?specials=1: the three stand-alone markets of the coming games, made every hour (tools/specials-job.mjs) */
  if (new URL(request.url).searchParams.get("specials") === "1") { const s = env && env.BRAIN_BUCKET ? await env.BRAIN_BUCKET.get("bb-seasons/v1/specials.json.gz") : null; return s ? new Response(s.body.pipeThrough(new DecompressionStream("gzip")), { status: 200, headers: { ...CORS_HEADERS, "Content-Type": "application/json", "Cache-Control": "private, max-age=600" } }) : learnJson({ ok: false, v: 1, error: "no_specials_yet" }, 404); }
  const obj = env && env.BRAIN_BUCKET ? await env.BRAIN_BUCKET.get("bb-seasons/v1/next.json.gz") : null;
  if (!obj) return learnJson({ ok: false, v: 1, error: "no_ratings_yet" }, 404);
  return new Response(obj.body, { status: 200, headers: { ...CORS_HEADERS, "Content-Type": "application/gzip", "Cache-Control": "private, max-age=10800" } });
}
__name(bbRatingsRoute, "bbRatingsRoute");

var HIST_V1_PREFIX = "hist/";
var HIST_MAX_BYTES = 24 * 1024 * 1024;
var HIST_KINDS = ["ledger", "repair", "picks", "samples", "configs", "probe"];
var HIST_REC_MAX_BYTES = 4 * 1024 * 1024;
var HIST_REC_KINDS = ["pick", "samples-batch", "config", "fixture", "score", "odds", "settlement", "experiment", "backtest", "champion", "approval", "rollback", "ledger-manifest", "probe"];
var HIST_KEY_RE = /^[A-Za-z0-9._:|-]{1,160}$/;
var HIST_SHA_RE = /^[0-9a-f]{64}$/;
function histJson(data, status = 200) {
  return jsonResponse(data, status, TRACKER_NO_STORE_HEADERS);
}
__name(histJson, "histJson");
async function histListAll(bucket, prefix, opts) {
  opts = opts || {};
  const maxPages = opts.maxPages || 50;
  const out = [];
  let cursor = undefined, truncated = false;
  for (let page = 0; page < maxPages; page++) {
    const arg = { prefix, limit: 1000 };
    if (cursor) arg.cursor = cursor;
    if (opts.include) arg.include = opts.include;
    const r = await bucket.list(arg);
    for (const o of (r && r.objects) || []) out.push(o);
    if (!r || !r.truncated) { truncated = false; break; }
    if (!r.cursor) { truncated = true; break; }
    cursor = r.cursor;
    truncated = true;
  }
  return { objects: out, truncated };
}
__name(histListAll, "histListAll");
function histListVersions(bucket, userKey, kind) {
  return histListAll(bucket, HIST_V1_PREFIX + userKey + "/" + kind + "/").then((r) => {
    const objs = r.objects.filter((o) => o && o.key && /\/\d{13}\.json$/.test(o.key));
    objs.sort((a, b) => a.key.localeCompare(b.key));
    return { objects: objs, truncated: !!r.truncated };
  });
}
__name(histListVersions, "histListVersions");
async function histPutVersion(bucket, base, makeText) {
  let ts = Date.now();
  for (let i = 0; i < 500; i++, ts++) {
    const text = makeText(ts);
    const put = await bucket.put(base + ts + ".json", text, { onlyIf: { etagDoesNotMatch: "*" } });
    if (put) return { ts, put, text };
  }
  throw new Error("version_key_exhausted");
}
__name(histPutVersion, "histPutVersion");
async function histReadBodyText(request, maxBytes) {
  const limit = Number(maxBytes) > 0 ? Number(maxBytes) : HIST_MAX_BYTES;
  const tooLarge = () => ({ error: histJson({ ok: false, v: 1, error: "body_too_large", maxBytes: limit }, 413) });
  const encHeader = (request.headers.get("Content-Encoding") || "").toLowerCase();
  const gz = encHeader.indexOf("gzip") !== -1;
  if (gz && typeof DecompressionStream !== "function")
    return { error: histJson({ ok: false, v: 1, error: "compression_unsupported" }, 400) };
  if (!request.body) return { text: "" };
  let reader = null;
  try {
    const src = gz ? request.body.pipeThrough(new DecompressionStream("gzip")) : request.body;
    reader = src.getReader();
  } catch (_se) {
    return { error: histJson({ ok: false, v: 1, error: gz ? "bad_gzip" : "bad_body" }, 400) };
  }
  const chunks = [];
  let n = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      n += value.length;
      if (n > limit) {
        try { await reader.cancel(); } catch (_c) {}
        return tooLarge();
      }
      chunks.push(value);
    }
  } catch (_re) {
    return { error: histJson({ ok: false, v: 1, error: gz ? "bad_gzip" : "bad_body" }, 400) };
  }
  const buf = new Uint8Array(n);
  let o = 0;
  for (const c of chunks) { buf.set(c, o); o += c.length; }
  return { text: new TextDecoder().decode(buf), byteLength: n };
}
__name(histReadBodyText, "histReadBodyText");

/* the pointer to the newest copy: only a copy that is not older moves it */
async function histPutLatest(bucket, key, latest) {
  for (let i = 0; i < 5; i++) {
    const o = await bucket.get(key);
    let cur = null; try { cur = o ? JSON.parse(await o.text()) : null; } catch (_e) { cur = null; }
    if (cur && String(cur.savedAt || "") > String(latest.savedAt || "")) return false;
    if (await bucket.put(key, JSON.stringify(latest), { onlyIf: o ? (o.etag ? { etagMatches: o.etag } : undefined) : { etagDoesNotMatch: "*" } }) !== null) return true;
  }
  throw new Error("latest_busy");
}
async function histHandlePut(request, env, userKey, sub) {
  const len = Number(request.headers.get("Content-Length") || 0);
  if (len > HIST_MAX_BYTES)
    return histJson({ ok: false, v: 1, error: "body_too_large", maxBytes: HIST_MAX_BYTES }, 413);
  const rb = await histReadBodyText(request, HIST_MAX_BYTES);
  if (rb.error) return rb.error;
  const text = rb.text;
  let body = null;
  try { body = JSON.parse(text); } catch (e) { return histJson({ ok: false, v: 1, error: "bad_json" }, 400); }
  if (!body || typeof body !== "object" || Array.isArray(body))
    return histJson({ ok: false, v: 1, error: "bad_body" }, 400);
  const bucket = env.BRAIN_BUCKET;
  const base = HIST_V1_PREFIX + userKey + "/" + sub + "/";
  const written = await histPutVersion(bucket, base, (ts) => JSON.stringify({ savedAt: new Date(ts).toISOString(), bytes: rb.byteLength, body }));
  const ts = written.ts;
  const savedAt = new Date(ts).toISOString();
  await histPutLatest(bucket, base + "latest.json", { savedAt, bytes: rb.byteLength, versionTs: ts, fingerprint: body.fingerprint != null ? String(body.fingerprint) : null });
  return histJson({ ok: true, v: 1, kind: sub, savedAt, bytes: rb.byteLength, versionTs: ts, r2: { etag: written.put.etag || null, size: bytesOf(written.text) } });
}
__name(histHandlePut, "histHandlePut");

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
