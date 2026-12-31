/* PART of new-worker.js. */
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

