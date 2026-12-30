/* PART of new-worker.js. */

async function histHandleChunkPut(request, env, userKey) {
  const len = Number(request.headers.get("Content-Length") || 0);
  if (len > HIST_CHUNK_MAX_BYTES)
    return histJson({ ok: false, v: 1, error: "chunk_too_large", maxBytes: HIST_CHUNK_MAX_BYTES }, 413);
  const rb = await histReadBodyText(request, HIST_CHUNK_MAX_BYTES);
  if (rb.error) return rb.error.status === 413 ? histJson({ ok: false, v: 1, error: "chunk_too_large", maxBytes: HIST_CHUNK_MAX_BYTES }, 413) : rb.error;
  const sha = await histSha256Hex(new TextEncoder().encode(rb.text));
  const claimed = String(request.headers.get("X-Content-SHA256") || "").toLowerCase();
  if (!claimed) return histJson({ ok: false, v: 1, error: "checksum_required" }, 400);
  if (claimed !== sha) return histJson({ ok: false, v: 1, error: "checksum_mismatch", actual: sha }, 400);
  let body = null;
  try { body = JSON.parse(rb.text); } catch (e) { return histJson({ ok: false, v: 1, error: "bad_json" }, 400); }
  if (!body || typeof body !== "object" || Array.isArray(body) || body.chunkSchema !== HIST_CHUNK_SCHEMA)
    return histJson({ ok: false, v: 1, error: "bad_chunk_schema", expected: HIST_CHUNK_SCHEMA }, 400);
  const runId = String(body.runId || "");
  const seq = Number(body.seq), total = Number(body.total);
  if (!HIST_CHUNK_RUN_RE.test(runId) || !Number.isInteger(seq) || !Number.isInteger(total)
    || total < 1 || total > HIST_CHUNK_MAX_PARTS || seq < 0 || seq >= total)
    return histJson({ ok: false, v: 1, error: "bad_chunk_id" }, 400);
  if (seq > 0 && body.head != null)
    return histJson({ ok: false, v: 1, error: "head_only_on_seq_0" }, 400);
  if (body.games == null || typeof body.games !== "object" || Array.isArray(body.games))
    return histJson({ ok: false, v: 1, error: "bad_games" }, 400);
  const bucket = env.BRAIN_BUCKET;
  const userBase = HIST_V1_PREFIX + userKey + "/";
  const runBase = userBase + "ledger-chunks/" + runId + "/";
  const manifestKey = userBase + "ledger-manifests/" + runId + ".json";
  const sealed = await bucket.get(manifestKey);
  if (sealed) {
    const same = await bucket.get(runBase + String(seq).padStart(4, "0") + ".json");
    let prevSha = null;
    try { prevSha = same ? JSON.parse(await same.text()).sha256 : null; } catch (_pe) {}
    if (prevSha === sha) {
      /* the last write of this copy may have failed: the archive must point to it before it is called complete */
      try {
      const at = userBase + "ledger/latest.json", mf = JSON.parse(await sealed.text()), now = await bucket.get(at);
      if (!mf || !Array.isArray(mf.parts)) throw new SyntaxError("manifest");
      let cur = null;
      try { cur = now ? JSON.parse(await now.text()) : null; } catch (_ce) {}
      if (!cur || cur.runId !== runId && String(cur.savedAt || "") < String(mf.savedAt || ""))
        await bucket.put(at, JSON.stringify({ savedAt: mf.savedAt, bytes: mf.bytes, versionTs: Date.now(), chunked: true, runId, total: mf.total, fingerprint: mf.fingerprint, parts: mf.parts, manifest: manifestKey.slice(userBase.length) }));
      } catch (e) { if (e instanceof SyntaxError) return histJson({ ok: false, v: 1, error: "manifest_corrupt" }, 500); throw e; }
      return histJson({ ok: true, v: 1, kind: "ledger-chunk", seq, total, bytes: rb.byteLength, sha256: sha, chunkCompleted: true, created: false });
    }
    return histJson({ ok: false, v: 1, error: "run_sealed" }, 409);
  }
  const savedAt = typeof body.savedAt === "string" ? body.savedAt : new Date().toISOString();
  const partKey = runBase + String(seq).padStart(4, "0") + ".json";
  const partOf = (b) => JSON.stringify([Number(b.total), String(b.runId || ""), typeof b.savedAt === "string" ? b.savedAt : "", b.fingerprint == null ? "" : String(b.fingerprint)]).replace(/[^\x20-\x7e]/g, "?");
  const plain = JSON.stringify(body), bodySha = plain === rb.text ? sha : await histSha256Hex(new TextEncoder().encode(plain));
  await bucket.put(partKey, JSON.stringify({ savedAt, bytes: rb.byteLength, seq, total, sha256: sha, bodySha, body }), { customMetadata: { sha256: sha, bytes: String(rb.byteLength), of: partOf(body) } });
  const listed = await histListAll(bucket, runBase, { include: ["customMetadata"] });
  const have = new Map();
  for (const o of listed.objects) {
    const m = /\/(\d{4})\.json$/.exec(o.key || "");
    if (m) have.set(Number(m[1]), o);
  }
  let chunkCompleted = false;
  const missing = [];
  for (let i = 0; i < total; i++) if (!have.has(i)) missing.push(i);
  if (!missing.length) {
    const parts = [];
    for (let i = 0; i < total; i++) {
      const o = have.get(i);
      let psha = o.customMetadata && o.customMetadata.sha256 || null;
      let pbytes = o.customMetadata && o.customMetadata.bytes ? Number(o.customMetadata.bytes) : null;
      let of = o.customMetadata && o.customMetadata.of || null;
      if (!psha || pbytes == null || of == null) {
        const got = await bucket.get(o.key);
        let w = null;
        try { w = got ? JSON.parse(await got.text()) : null; } catch (_we) {}
        psha = w && w.sha256 || null;
        pbytes = w && w.bytes != null ? Number(w.bytes) : o.size;
        of = w && w.body ? partOf(w.body) : null;
      }
      if (of !== partOf(body)) return histJson({ ok: false, v: 1, error: "part_mismatch", seq: i }, 409);
      if (!psha || !HIST_SHA_RE.test(psha))
        return histJson({ ok: false, v: 1, error: "part_unverified", seq: i }, 500);
      parts.push({ seq: i, bytes: pbytes, sha256: psha });
    }
    const fingerprint = body.fingerprint != null ? String(body.fingerprint) : null;
    const partsTotalBytes = parts.reduce((n, p) => n + p.bytes, 0);
    const wrote = await bucket.put(manifestKey, JSON.stringify({ schema: "bb-hist-ledger-manifest-v1", runId, total, parts, fingerprint, savedAt, bytes: partsTotalBytes }), { onlyIf: { etagDoesNotMatch: "*" } });
    if (!wrote) {
      const there = await bucket.get(manifestKey); let mf = null;
      try { mf = there ? JSON.parse(await there.text()) : null; } catch (_me) {}
      const mark = (m) => JSON.stringify([Number(m.total), m.savedAt, m.fingerprint == null ? null : String(m.fingerprint), (Array.isArray(m.parts) ? m.parts : []).map((p) => p && [p.seq, p.bytes, p.sha256])]);
      if (!mf || mark(mf) !== mark({ total, savedAt, fingerprint, parts })) return histJson({ ok: false, v: 1, error: "run_sealed" }, 409);
    }
    const ts = Date.now();
    await histPutLatest(bucket, userBase + "ledger/latest.json", {
      savedAt, bytes: partsTotalBytes, versionTs: ts, chunked: true,
      runId, total, fingerprint, parts, manifest: "ledger-manifests/" + runId + ".json"
    });
    chunkCompleted = true;
  }
  return histJson({ ok: true, v: 1, kind: "ledger-chunk", seq, total, savedAt, bytes: rb.byteLength, sha256: sha, chunkCompleted, missing: chunkCompleted ? [] : missing, r2: { size: rb.byteLength } });
}
__name(histHandleChunkPut, "histHandleChunkPut");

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
function bbMaintTimingSafeEq(a, b) {
  const ab = String(a == null ? "" : a), bb = String(b == null ? "" : b);
  if (ab.length !== bb.length || ab.length === 0) return false;
  let diff = 0;
  for (let i = 0; i < ab.length; i++) diff |= ab.charCodeAt(i) ^ bb.charCodeAt(i);
  return diff === 0;
}
__name(bbMaintTimingSafeEq, "bbMaintTimingSafeEq");
function bbAdminTokenOk(provided, expected) {
  return bbMaintTimingSafeEq(provided, expected);
}
__name(bbAdminTokenOk, "bbAdminTokenOk");
function bbAdminAuth(request, env) {
  const expected = env && env.BB_ADMIN_TOKEN ? String(env.BB_ADMIN_TOKEN).trim() : "";
  if (!expected) return { ok: false, reason: "admin_token_not_configured" };
  let provided = request && request.headers ? request.headers.get("X-Admin-Token") : null;
  if (!provided) {
    const auth = request.headers.get("Authorization") || "";
    provided = /^Bearer\s+/i.test(auth) ? auth.replace(/^Bearer\s+/i, "").trim() : null;
  }
  if (!provided) return { ok: false, reason: "admin_token_missing" };
  return bbAdminTokenOk(provided, expected) ? { ok: true } : { ok: false, reason: "admin_token_invalid" };
}
__name(bbAdminAuth, "bbAdminAuth");
function bbMaintParseFlagText(text) {
  if (text == null) return { state: "unavailable", reason: "flag_missing" };
  let j = null;
  try { j = JSON.parse(text); } catch (_e) { return { state: "unavailable", reason: "flag_malformed" }; }
  if (!j || typeof j !== "object" || Array.isArray(j)) return { state: "unavailable", reason: "flag_malformed" };
  if (j.schema !== BB_MAINT_SCHEMA) return { state: "unavailable", reason: "flag_schema_unknown", foundSchema: j.schema == null ? null : String(j.schema).slice(0, 60), on: !!j.enabled };
  if (typeof j.enabled !== "boolean") return { state: "unavailable", reason: "flag_enabled_invalid" };
  return j.enabled ? { state: "frozen", flag: j } : { state: "disabled", flag: j };
}
__name(bbMaintParseFlagText, "bbMaintParseFlagText");
async function bbMaintRead(env, look) {
  if (!env || !env.BRAIN_BUCKET) return { state: "unavailable", reason: "no_bucket" };
  let text = null, etag = null;
  try {
    const o = await env.BRAIN_BUCKET.get(BB_MAINT_KEY);
    text = o ? await o.text() : null; etag = o && o.etag;
  } catch (e) {
    return { state: "unavailable", reason: "flag_read_failed", error: String(e && e.message || e) };
  }
  if (text == null && look) return { state: "unavailable", reason: "flag_missing" };
  if (text == null) {
    const seed = { schema: BB_MAINT_SCHEMA, enabled: false, reason: "bootstrap: fresh bucket seeded with the default disabled flag so writers are never permanently blocked (an owner freeze is always an existing written object, so absence can never mask one)", at: Date.now(), by: "bootstrap" };
    try {
      if (await env.BRAIN_BUCKET.put(BB_MAINT_KEY, JSON.stringify(seed), { onlyIf: { etagDoesNotMatch: "*" } }) === null) {
              const o = await env.BRAIN_BUCKET.get(BB_MAINT_KEY); return o ? bbMaintParseFlagText(await o.text()) : { state: "unavailable", reason: "flag_missing" };
            }
    } catch (_eSeed) {
      return { state: "unavailable", reason: "flag_missing_seed_failed" };
    }
    return { state: "disabled", flag: seed, bootstrapped: true };
  }
  const parsed = bbMaintParseFlagText(text);
  if (!look && parsed.state === "unavailable" && parsed.reason === "flag_schema_unknown" && !parsed.on) {
    const healed = { schema: BB_MAINT_SCHEMA, enabled: false, reason: "self-heal: unrecognised flag schema replaced with the default disabled flag (original backed up)", at: Date.now(), by: "self-heal" };
    try {
      await env.BRAIN_BUCKET.put("maintenance/v1/flag.unrecognised-" + Date.now() + ".json", text);
      if (await env.BRAIN_BUCKET.put(BB_MAINT_KEY, JSON.stringify(healed), etag ? { onlyIf: { etagMatches: etag } } : undefined) === null) {
              const o = await env.BRAIN_BUCKET.get(BB_MAINT_KEY); return o ? bbMaintParseFlagText(await o.text()) : { state: "unavailable", reason: "flag_missing" };
            }
    } catch (_eHeal) {
      return { state: "unavailable", reason: "flag_schema_unknown_heal_failed", foundSchema: parsed.foundSchema || null };
    }
    return { state: "disabled", flag: healed, healed: true, healedFrom: parsed.foundSchema || null };
  }
  return parsed;
}
