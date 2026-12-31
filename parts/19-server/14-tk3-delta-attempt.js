/* PART of new-worker.js. */
__name(writeTrackerState, "writeTrackerState");
var TK3_RMW_ATTEMPTS = 5;
var TK3_CONFLICT = { tk3Conflict: true };
var TK3_MAX_BODY = 150 * 1024;
var TK3_MAX_PICKS = 30;
var TK3_MAX_DAYS_PER_POST = 2;
var TK3_MAX_IDS_PER_GET = 40;
var TK3_LEGACY_GET_ENABLED = true;
var TK3_JSON_HEADERS = { ...CORS_HEADERS, "Content-Type": "application/json; charset=utf-8", ...TRACKER_NO_STORE_HEADERS };
function tk3Text(body, status = 200) {
  return new Response(body, { status, headers: TK3_JSON_HEADERS });
}
__name(tk3Text, "tk3Text");
function tk3Err(status, error, extra = {}) {
  return tk3Text(JSON.stringify({ ok: false, v: 3, error, ...extra }), status);
}
__name(tk3Err, "tk3Err");
async function tk3HasV2(env, userKey) {
  const s = await r2KvAdapter(env.BRAIN_BUCKET, "kv/").get(getTrackerStateKey(userKey), { type: "stream" });
  if (!s)
    return false;
  try {
    await s.cancel();
  } catch (_) {
  }
  return true;
}
__name(tk3HasV2, "tk3HasV2");
function tk3IdList(raw, re, max) {
  const ids = [...new Set(String(raw || "").split(",").map((s) => s.trim()).filter(Boolean))];
  if (!ids.length || ids.length > max || !ids.every((id) => re.test(id)))
    return null;
  return ids;
}
__name(tk3IdList, "tk3IdList");
function tk3Whole(text, list) { try { const v = JSON.parse(text); return v && typeof v === "object" && Array.isArray(v) === list; } catch (_e) { return false; } }
async function tk3HandleGet(env, userKey, sub, url) {
  const r2Store = r2KvAdapter(env.BRAIN_BUCKET, "kv/");
  if (sub === "manifest") {
    const m = await r2Store.get(tk3Key(userKey, "m"));
    if (m != null)
      return tk3Whole(m, false) ? tk3Text(m) : tk3Err(503, "manifest_unreadable", { retryable: true });
    if (await tk3HasV2(env, userKey))
      return tk3Text('{"v":3,"notMigrated":true}');
    return tk3Text(JSON.stringify(tk3EmptyManifest()));
  }
  if (sub === "chunks" || sub === "snaps") {
    const isChunk = sub === "chunks";
    const ids = tk3IdList(url.searchParams.get(isChunk ? "ids" : "days"), isChunk ? TK3_CHUNK_ID_RE : TK3_DAY_RE, TK3_MAX_IDS_PER_GET);
    if (!ids)
      return tk3Err(400, "bad_ids");
    const texts = await Promise.all(ids.map((id) => r2Store.get(tk3Key(userKey, (isChunk ? "c:" : "s:") + id))));
    const broken = ids.filter((id, i) => texts[i] != null && !tk3Whole(texts[i], isChunk));
    if (broken.length)
      return tk3Err(503, "unreadable", { ids: broken, retryable: true });
    if (texts.some((t) => t == null)) {
      const m = await r2Store.get(tk3Key(userKey, "m"));
      if (m != null && !tk3Whole(m, false)) return tk3Err(503, "manifest_unreadable", { retryable: true });
      const known = m == null ? {} : JSON.parse(m)[isChunk ? "chunks" : "snaps"] || {}, gone = ids.filter((id, i) => texts[i] == null && known[id] && Number(known[id].n) > 0);
      if (gone.length) return tk3Err(503, "unreadable", { ids: gone, retryable: true });
    }
    const parts = ids.map((id, i) => JSON.stringify(id) + ":" + (texts[i] || (isChunk ? "[]" : "{}")));
    return tk3Text('{"ok":true,"v":3,"' + sub + '":{' + parts.join(",") + "}}");
  }
  return tk3Err(404, "unknown_endpoint");
}
__name(tk3HandleGet, "tk3HandleGet");
async function tk3HandleDelta(request, env, userKey) {
  const len = Number(request.headers.get("Content-Length") || 0);
  if (len > TK3_MAX_BODY)
    return tk3Err(413, "delta_too_large", { maxBytes: TK3_MAX_BODY });
  const text = await request.text();
  if (new TextEncoder().encode(text).length > TK3_MAX_BODY)
    return tk3Err(413, "delta_too_large", { maxBytes: TK3_MAX_BODY });
  let body;
  try {
    body = JSON.parse(text);
  } catch {
      return tk3Err(400, "invalid_json");
    }
    if (!body || typeof body !== "object" || Array.isArray(body))
      return tk3Err(400, "bad_body");
    const badList = (v, ok) => v != null && !(Array.isArray(v) && v.every((x) => x && typeof x === "object" && !Array.isArray(x) && ok(x)));
    if (badList(body.picks, () => true) || badList(body.deletes, (d) => (typeof d.key === "string" || typeof d.key === "number") && String(d.key).trim() !== "" && (d.day == null || d.day === "" || TK3_DAY_RE.test(String(d.day)))))
      return tk3Err(400, "bad_body");
    const picks = Array.isArray(body?.picks) ? body.picks.filter((p) => p && typeof p === "object") : [];
  const deletes = Array.isArray(body?.deletes) ? body.deletes.filter((d) => d && d.key) : [];
  if (picks.length > TK3_MAX_PICKS)
    return tk3Err(413, "too_many_picks", { maxPicks: TK3_MAX_PICKS });
  for (let attempt = 0; attempt < TK3_RMW_ATTEMPTS; attempt++) {
    const res = await tk3DeltaAttempt(env, userKey, body, picks, deletes);
    if (res !== TK3_CONFLICT)
      return res;
  }
  return tk3Err(503, "tk3_write_conflict", { retryable: true });
}
__name(tk3HandleDelta, "tk3HandleDelta");
