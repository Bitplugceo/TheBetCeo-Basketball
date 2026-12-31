/* PART of new-worker.js. */

async function histHandleChunkGet(env, userKey, searchParams) {
  const runId = String(searchParams.get("run") || "");
  const seq = Number(searchParams.get("seq"));
  if (!HIST_CHUNK_RUN_RE.test(runId) || !Number.isInteger(seq) || seq < 0 || seq >= HIST_CHUNK_MAX_PARTS)
    return histJson({ ok: false, v: 1, error: "bad_chunk_id" }, 400);
  const bucket = env.BRAIN_BUCKET;
  const obj = await bucket.get(HIST_V1_PREFIX + userKey + "/ledger-chunks/" + runId + "/" + String(seq).padStart(4, "0") + ".json");
  if (!obj) return histJson({ ok: false, v: 1, error: "no_chunk" }, 404);
  let wrapper = null;
  try { wrapper = JSON.parse(await obj.text()); } catch (e) { wrapper = null; }
  if (!wrapper || !wrapper.body) return histJson({ ok: false, v: 1, error: "bad_chunk" }, 500);
  const wb = wrapper.body, whole = wrapper.seq === seq && Number.isInteger(wrapper.total) && seq < wrapper.total && wrapper.total <= HIST_CHUNK_MAX_PARTS && HIST_SHA_RE.test(String(wrapper.sha256 || ""))
    && String(wb.runId || "") === runId && Number(wb.seq) === seq && Number(wb.total) === wrapper.total
    && (wrapper.bodySha == null || wrapper.bodySha === await histSha256Hex(new TextEncoder().encode(JSON.stringify(wb))));
  if (!whole) return histJson({ ok: false, v: 1, error: "stored_corrupt" }, 500);
  return histJson({ ok: true, v: 1, kind: "ledger-chunk", seq: wrapper.seq, total: wrapper.total,
    savedAt: wrapper.savedAt, bytes: wrapper.bytes, sha256: wrapper.sha256 || null, body: wrapper.body, r2: { etag: obj.etag || null } });
}
__name(histHandleChunkGet, "histHandleChunkGet");
var HIST_INGEST_MAX_BYTES = 30 * 1024 * 1024;
var HIST_INGEST_SOURCE_RE = /^https:\/\/(raw\.githubusercontent\.com\/|github\.com\/[^/]+\/[^/]+\/releases\/download\/|objects\.githubusercontent\.com\/)/;
function histIngestJson(data, status = 200) {
  return jsonResponse(data, status, TRACKER_NO_STORE_HEADERS);
}
__name(histIngestJson, "histIngestJson");
async function histSha256Hex(buf) {
  const d = await crypto.subtle.digest("SHA-256", buf);
  return Array.from(new Uint8Array(d)).map((b) => b.toString(16).padStart(2, "0")).join("");
}
__name(histSha256Hex, "histSha256Hex");
async function histHandleIngest(request, env, userKey) {
  let reqBody = null;
  try { reqBody = await request.json(); } catch (_e) { return histIngestJson({ ok: false, v: 1, error: "bad_json" }, 400); }
  const url = reqBody && typeof reqBody.url === "string" ? reqBody.url : "";
  const wantSha = reqBody && typeof reqBody.sha256 === "string" ? reqBody.sha256.toLowerCase() : "";
  if (!HIST_INGEST_SOURCE_RE.test(url) || !/^[0-9a-f]{64}$/.test(wantSha))
    return histIngestJson({ ok: false, v: 1, error: "bad_source" }, 400);
  let resp = null;
  try {
    let at = url;
    for (let hop = 0; ; hop++) {
      resp = await fetch(at, { redirect: "manual" });
      const to = resp && resp.status >= 300 && resp.status < 400 && resp.headers ? resp.headers.get("Location") : null;
      if (!to) break;
      at = new URL(to, at).href;
      if (hop >= 3 || !(HIST_INGEST_SOURCE_RE.test(at) || /^https:\/\/release-assets\.githubusercontent\.com\//.test(at))) return histIngestJson({ ok: false, v: 1, error: "bad_redirect" }, 400);
    }
  }
  catch (_fe) { return histIngestJson({ ok: false, v: 1, error: "source_unreachable" }, 502); }
  if (!resp || !resp.ok) return histIngestJson({ ok: false, v: 1, error: "source_http_" + (resp && resp.status || "unknown") }, 502);
  const declaredLen = Number(resp.headers.get("Content-Length") || 0);
  if (declaredLen > HIST_INGEST_MAX_BYTES) return histIngestJson({ ok: false, v: 1, error: "source_too_large" }, 413);
  let raw = null;
    try {
      const parts = [], rd = resp.body ? resp.body.getReader() : null; let n = 0;
      while (rd) { const c = await rd.read(); if (c.done) break; n += c.value.length; if (n > HIST_INGEST_MAX_BYTES) { try { await rd.cancel(); } catch (_c) {} return histIngestJson({ ok: false, v: 1, error: "source_too_large" }, 413); } parts.push(c.value); }
      raw = new Uint8Array(n); let at = 0; for (const p of parts) { raw.set(p, at); at += p.length; }
    } catch (_re) { return histIngestJson({ ok: false, v: 1, error: "source_unreachable" }, 502); }
    if (!raw.length) return histIngestJson({ ok: false, v: 1, error: "source_empty" }, 400);
    if (raw.length > HIST_INGEST_MAX_BYTES) return histIngestJson({ ok: false, v: 1, error: "source_too_large" }, 413);
  const gotSha = await histSha256Hex(raw);
  if (gotSha !== wantSha) return histIngestJson({ ok: false, v: 1, error: "sha_mismatch" }, 400);
  let b64 = "";
  try { b64 = new TextDecoder().decode(raw).trim(); } catch (_td) { return histIngestJson({ ok: false, v: 1, error: "bad_encoding" }, 400); }
  let bin = null;
  try { bin = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)); } catch (_be) { return histIngestJson({ ok: false, v: 1, error: "bad_base64" }, 400); }
  if (!bin || bin.length < 12 + 16) return histIngestJson({ ok: false, v: 1, error: "blob_too_small" }, 400);
  const iv = bin.slice(0, 12);
  let encKeyMaterial = null;
  try { encKeyMaterial = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(userKey)); } catch (_ke) { return histIngestJson({ ok: false, v: 1, error: "key_derive_failed" }, 500); }
  let plainBuf = null;
  try {
    const key = await crypto.subtle.importKey("raw", encKeyMaterial, "AES-GCM", false, ["decrypt"]);
    plainBuf = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, bin.slice(12));
  } catch (_de) { return histIngestJson({ ok: false, v: 1, error: "decrypt_failed_wrong_key" }, 403); }
  const text = new TextDecoder().decode(plainBuf);
  if (plainBuf.byteLength > HIST_MAX_BYTES) return histIngestJson({ ok: false, v: 1, error: "body_too_large", maxBytes: HIST_MAX_BYTES }, 413);
  let body = null;
  try { body = JSON.parse(text); } catch (_pe) { return histIngestJson({ ok: false, v: 1, error: "bad_json" }, 400); }
  if (!body || typeof body !== "object" || Array.isArray(body))
    return histIngestJson({ ok: false, v: 1, error: "bad_body" }, 400);
  if (body.schema !== "bb-tracker-export-v1-repaired" && body.schema !== "bb-tracker-export-v1")
    return histIngestJson({ ok: false, v: 1, error: "bad_schema" }, 400);
  if (!Array.isArray(body.activePicks) || !Array.isArray(body.archivedPicks))
    return histIngestJson({ ok: false, v: 1, error: "bad_schema" }, 400);
  const bucket = env.BRAIN_BUCKET;
  if (!bucket) return histIngestJson({ ok: false, v: 1, error: "no_bucket" }, 503);
  const base = HIST_V1_PREFIX + userKey + "/picks/";
  const written = await histPutVersion(bucket, base, (ts) => JSON.stringify({ savedAt: new Date(ts).toISOString(), bytes: plainBuf.byteLength, body }));
  const savedAtIng = new Date(written.ts).toISOString();
  await histPutLatest(bucket, base + "latest.json", { savedAt: savedAtIng, bytes: plainBuf.byteLength, versionTs: written.ts, fingerprint: null });
  return histIngestJson({ ok: true, v: 1, kind: "picks", savedAt: savedAtIng, bytes: plainBuf.byteLength, picks: body.activePicks.length + body.archivedPicks.length });
}
__name(histHandleIngest, "histHandleIngest");
var BB_MAINT_KEY = "maintenance/v1/flag.json";
var BB_MAINT_SCHEMA = "bb-maintenance-v1";
var BB_INV_SAFETY_CAP = 1000000;
