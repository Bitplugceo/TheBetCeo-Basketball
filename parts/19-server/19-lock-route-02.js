/* PART of new-worker.js. */
async function bbPurgeV1Route(request, env) {
  if (request.method === "OPTIONS")
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  const auth = bbAdminAuth(request, env); /* like the other two maintenance routes */
  if (!auth.ok) return jsonResponse({ ok: false, error: "admin_unauthorized", reason: auth.reason }, 401);
  if (!env || !env.BRAIN_BUCKET)
    return jsonResponse({ ok: false, error: "no_bucket" }, 503);
  const url = new URL(request.url);
  const userKey = sanitizeTrackerUser(request.headers.get("X-Engine-User")) || sanitizeTrackerUser(url.searchParams.get("user"));
  if (!userKey)
    return jsonResponse({ ok: false, error: "missing_user" }, 400);
  const prefixes = bbPurgePrefixes(userKey);
  if (request.method === "GET") {
    const counts = {};
    for (const p of prefixes) {
      try { counts[p] = (await bbPurgeListAll(env.BRAIN_BUCKET, p)).length; }
      catch (e) { counts[p] = "error: " + String(e && e.message || e); }
    }
    return jsonResponse({ ok: true, dryRun: true, user: userKey, counts }, 200, TRACKER_NO_STORE_HEADERS);
  }
  if (request.method !== "POST")
    return jsonResponse({ ok: false, error: "method_not_allowed" }, 405);
  if (env.BB_PURGE_REENABLE_ONCE !== "yes-really-once")
    return jsonResponse({ ok: false, error: "purge_retired", detail: "The one-time Step 4 purge already ran on 2026-12-12. Repeating it would destroy data saved since, so this route no longer deletes anything." }, 410, TRACKER_NO_STORE_HEADERS);
  let body = null;
  try { body = await request.json(); } catch (_e) { body = null; }
  if (!body || body.confirm !== BB_PURGE_CONFIRM)
    return jsonResponse({ ok: false, error: "confirm_required" }, 403);
  const deleted = {}, remaining = {}; let clean = true;
  for (const p of prefixes) {
    let total = null, lastError = null;
    try {
      for (let pass = 0; pass < 3; pass++) {
        const keys = await bbPurgeListAll(env.BRAIN_BUCKET, p);
        if (total === null) total = keys.length;
        if (!keys.length) break;
        for (let i = 0; i < keys.length; i += 500)
          await env.BRAIN_BUCKET.delete(keys.slice(i, i + 500));
      }
    } catch (e) { lastError = String(e && e.message || e); }
    try { remaining[p] = (await bbPurgeListAll(env.BRAIN_BUCKET, p)).length; } catch (e) { remaining[p] = null; lastError = lastError || String(e && e.message || e); }
    deleted[p] = lastError ? "error: " + lastError : Math.max(0, total - remaining[p]);
    if (lastError || remaining[p] !== 0) clean = false;
  }
  return jsonResponse({ ok: clean, user: userKey, deleted, remaining }, clean ? 200 : 500, TRACKER_NO_STORE_HEADERS);
}
__name(bbPurgeV1Route, "bbPurgeV1Route");
async function learnTombsLoad(env, userKey) {
  /* Design: a read that fails is an error, never an empty list, or deleted records would come back. */
  const o = await env.BRAIN_BUCKET.get(LEARN_V1_PREFIX + userKey + "/tombstones.json"); if (!o) return new Set();
  let j = null; const text = await o.text(); try { j = JSON.parse(text); } catch (_e) {}
    if (!Array.isArray(j)) throw new Error("tombstones_unreadable");
    const set = new Set(j.map(String)); set.etag = o.etag;
  return set;
}
async function learnTombsAdd(env, userKey, ids) {
  for (let i = 0; i < 6; i++) {
    const set = await learnTombsLoad(env, userKey), before = set.size; ids.forEach((id) => set.add(id));
    if (await env.BRAIN_BUCKET.put(LEARN_V1_PREFIX + userKey + "/tombstones.json", JSON.stringify(Array.from(set)), { onlyIf: set.etag ? { etagMatches: set.etag } : { etagDoesNotMatch: "*" } }) !== null) return { added: set.size - before, size: set.size };
  }
  throw new Error("tombstones_busy");
}
/* Design: Learner records are kept at most 120 days; what was learnt from them stays. */
async function learnRetiredLoad(env, userKey) {
  const o = await env.BRAIN_BUCKET.get(LEARN_V1_PREFIX + userKey + "/retired.json"); if (!o) return new Set(); let j = null; const text = await o.text(); try { j = JSON.parse(text); } catch (_e) {} if (!Array.isArray(j) && !(j && Array.isArray(j.ids))) throw new Error("retired_unreadable"); const a = Array.isArray(j) ? j : j && Array.isArray(j.ids) ? j.ids : []; return new Set(a.map(String));
}
function learnBatchKeyPrefix(userKey) {
  return userKey + "/b/";
}
__name(learnBatchKeyPrefix, "learnBatchKeyPrefix");
function learnParseJsonCap(text, maxBytes) {
  if (!text || bytesOf(text) > maxBytes)
    return null;
  try {
    return JSON.parse(text);
  } catch (_) {
    return null;
  }
}
__name(learnParseJsonCap, "learnParseJsonCap");
function learnMetaTs(meta) {
  const v = meta && typeof meta === "object" ? Date.parse(String(meta.lastTrainingAt || "")) : NaN;
  return Number.isFinite(v) ? v : -1;
}
__name(learnMetaTs, "learnMetaTs");
/* the limits are bytes, and a letter can be more than one */
/* a slip is read once and never further than its limit, before anything is looked up for it */
async function readSlip(request, max) {
  const parts = []; let n = 0; const rd = request.body && request.body.getReader ? request.body.getReader() : null; if (!rd) { const t = await request.text(); return bytesOf(t) > max ? null : t; }
  for (;;) { const c = await rd.read(); if (c.done) break; n += c.value.length; if (n > max) { try { await rd.cancel(); } catch (_e) {} return null; } parts.push(c.value); }
  const all = new Uint8Array(n); let at = 0; for (const p of parts) { all.set(p, at); at += p.length; } return new TextDecoder().decode(all);
}
function bytesOf(t) { return new TextEncoder().encode(String(t)).length; }
