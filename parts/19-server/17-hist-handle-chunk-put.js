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
