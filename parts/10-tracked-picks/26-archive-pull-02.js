/* PART of index.html. */
async function bbArchiveFetch(url, init, timeoutMs) {
  const ctl = typeof AbortController === "function" ? new AbortController() : null;
  let to = null;
  if (ctl) {
    to = setTimeout(() => ctl.abort(), timeoutMs || 20000);
    init.signal = ctl.signal;
  }
  try {
    return await fetch(url, init);
  } finally {
    if (to) clearTimeout(to);
  }
}
function bbArchiveHexOf(checksum) {
  const m = /^sha256-([0-9a-f]{64})$/.exec(String(checksum || ""));
  return m ? m[1] : null;
}
let g_bbArchiveGzipBlocked = false;
async function bbArchivePush(kind, bodyObj) {
  const user = bbArchiveUser();
  if (!user) return { ok: false, reason: "no_user" };
  const payloadText = bbArchiveCanonical(bodyObj);
  if (payloadText.length > BB_ARCHIVE_MAX_BODY_BYTES) return { ok: false, reason: "body_too_large", bytes: payloadText.length };
  const checksum = await bbArchiveChecksum(bodyObj);
  const needsSha = kind === "ledger-chunk" || String(kind).indexOf("records/") === 0;
  const hex = bbArchiveHexOf(checksum);
  if (needsSha && !hex) return { ok: false, reason: "sha256_unavailable" };
  let gz = g_bbArchiveGzipBlocked ? { body: payloadText, encoding: "" } : await bbArchiveMaybeGzip(payloadText);
  const headers = { "X-Engine-User": user, "Content-Type": "text/plain" };
  if (gz.encoding) headers["Content-Encoding"] = "gzip";
  if (needsSha) headers["X-Content-SHA256"] = hex;
  let res = null, data = null, lastErr = "";
  for (let attempt = 0; attempt < 3; attempt++) {
    const sz = typeof gz.body === "string" ? gz.body.length : gz.body && gz.body.byteLength || 0;
    const tmo = Math.min(120000, 20000 + Math.ceil(sz / 25600) * 1000);
    try {
      res = await bbArchiveFetch(bbArchiveUrl(kind), { method: "POST", headers: headers, body: gz.body }, tmo);
      data = await res.json().catch(() => null);
    } catch (e) {
      lastErr = String(e && e.message || e);
      res = null;
      data = null;
      if (gz.encoding && e && e.name === "TypeError") {
        g_bbArchiveGzipBlocked = true;
        gz = { body: payloadText, encoding: "" };
        delete headers["Content-Encoding"];
      }
    }
    if (res && res.ok && data && data.ok === true) {
      return { ok: true, kind, savedAt: data && data.savedAt || null, bytes: data && data.bytes || null, checksum,
        recordId: data && data.recordId || null, created: data && typeof data.created === "boolean" ? data.created : null,
        r2: data && data.r2 || null, chunkCompleted: data && data.chunkCompleted === true };
    }
    const err = data && data.error ? String(data.error) : res && res.ok ? "invalid_success_payload" : "";
    const transient = !!res && (res.status === 502 || res.status === 503 || res.status === 504 || res.status === 429) && err.indexOf("maintenance_") !== 0;
    if (res && !transient) return { ok: false, reason: err || "http_" + res.status, status: res.status };
    lastErr = err || lastErr;
    if (attempt < 2) await new Promise(r => setTimeout(r, BB_ARCHIVE_RETRY_MS * (attempt + 1)));
  }
  return { ok: false, reason: lastErr || "transient_exhausted" };
}
