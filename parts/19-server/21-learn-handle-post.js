/* PART of new-worker.js. */
async function learnHandlePost(request, env, userKey, sub) {
  const frozen = await bbMaintGate(env, "learner_sync"); if (frozen) return frozen;
  const maxBytes = sub === "meta" ? LEARN_META_MAX_BYTES : LEARN_POST_MAX_BYTES;
  const len = Number(request.headers.get("Content-Length") || 0);
  if (len > maxBytes)
    return learnJson({ ok: false, v: 1, error: "body_too_large", maxBytes }, 413);
  const text = await request.text();
  if (bytesOf(text) > maxBytes)
    return learnJson({ ok: false, v: 1, error: "body_too_large", maxBytes }, 413);
  const body = learnParseJsonCap(text, LEARN_POST_MAX_BYTES);
  if (!body || typeof body !== "object")
    return learnJson({ ok: false, v: 1, error: "bad_json" }, 400);
  const r2Store = r2KvAdapter(env.BRAIN_BUCKET, LEARN_V1_PREFIX);
  if (sub === "meta") {
    const meta = body.meta;
    if (!meta || typeof meta !== "object" || Array.isArray(meta))
      return learnJson({ ok: false, v: 1, error: "bad_meta" }, 400);
    for (let turn = 0; turn < 5; turn++) {
    const atHand = await r2Store.getVersioned(userKey + "/meta.json"), rawStored = atHand ? atHand.text : null;
    const stored = learnParseJsonCap(rawStored, LEARN_META_MAX_BYTES);
    const storedMeta = stored && typeof stored === "object" ? stored.meta : null;
    if (!body.force && storedMeta && typeof storedMeta === "object" && learnMetaTs(storedMeta) > learnMetaTs(meta)) {
      return learnJson({ ok: false, v: 1, error: "stale_meta", meta: storedMeta, savedAt: stored.savedAt || null, rev: Number(stored.rev) || 0 }, 409);
    }
    const wrapper = {
      rev: ((stored && Number(stored.rev)) || 0) + 1,
      savedAt: new Date().toISOString(),
      meta
    };
    if (await r2Store.putIf(userKey + "/meta.json", JSON.stringify(wrapper), atHand && atHand.etag))
    return learnJson({ ok: true, v: 1, rev: wrapper.rev, savedAt: wrapper.savedAt });
    }
    return learnJson({ ok: false, v: 1, error: "meta_busy", retryable: true }, 503);
  }
  /* Design: Deleted learner records stay deleted; an upload of one is refused. */
  if (sub === "delete") {
    const asked = [...new Set(Array.isArray(body.ids) ? body.ids.map(String) : [])], ids = asked.filter((id) => LEARN_BATCH_ID_RE.test(id));
    if (asked.length > 200) return learnJson({ ok: false, v: 1, error: "too_many_ids", maxIds: 200 }, 400);
    if (!ids.length) return learnJson({ ok: false, v: 1, error: "no_ids" }, 400);
    const noted = await learnTombsAdd(env, userKey, ids), failed = [];
    for (const id of ids) {
      for (const kind of ["b", "r"]) { try { await env.BRAIN_BUCKET.delete(LEARN_V1_PREFIX + userKey + "/" + kind + "/" + id); } catch (_d) { if (!failed.includes(id)) failed.push(id); } }
    }
    if (failed.length) return learnJson({ ok: false, v: 1, error: "delete_failed", failed, tombstones: noted.size }, 502);
    return learnJson({ ok: true, v: 1, deleted: noted.added, failed: 0, bad: asked.length - ids.length, tombstones: noted.size });
  }
  if (sub === "batches") {
    const rows = Array.isArray(body.rows) ? body.rows : [];
    if (!rows.length)
      return learnJson({ ok: false, v: 1, error: "no_rows" }, 400);
    if (rows.length > LEARN_POST_MAX_ROWS)
      return learnJson({ ok: false, v: 1, error: "too_many_rows", maxRows: LEARN_POST_MAX_ROWS }, 400);
    const prefix = learnBatchKeyPrefix(userKey);
    let stored = 0, skipped = 0;
    const indexedShadowRows = [];
    const tombsForPost = await learnTombsLoad(env, userKey);
    const retiredForPost = await learnRetiredLoad(env, userKey);
    const queue = [], slot = new Map();
    for (const row of rows) {
      const id = row && typeof row === "object" && row.id ? String(row.id) : "", had = slot.get(id);
      if (!id || !LEARN_BATCH_ID_RE.test(id) || !had) { const one = { row, small: [] }; queue.push(one); if (id) slot.set(id, one); }
      else if (row.compact) had.small.push(row);
      else { had.row = row; had.small = []; }
    }
    for (let i = 0; i < queue.length; i += 40) {
      const part = queue.slice(i, i + 40);
      const outs = [];
      for (const one of part) {
        const row = one.row;
        if (!row || typeof row !== "object" || !row.id || !LEARN_BATCH_ID_RE.test(String(row.id))) {
          skipped++;
          continue;
        }
        if (tombsForPost.has(String(row.id)) || retiredForPost.has(String(row.id))) { skipped++; continue; }
        if (row.compact) {
          const full = learnParseJsonCap(await r2Store.get(prefix + String(row.id)), LEARN_POST_MAX_BYTES);
          const added = full ? [row].concat(one.small).filter((s) => BBCompact.mergeInto(full, s)).length : 0, merged = added ? JSON.stringify(full) : "";
          if (!added || bytesOf(merged) > LEARN_POST_MAX_BYTES) { skipped++; continue; }
          outs.push([prefix + String(row.id), merged]);
          continue;
        }
        let text;
        try {
          text = JSON.stringify(row);
        } catch (_) {
          skipped++;
          continue;
        }
        if (text && one.small.length) { const whole = JSON.parse(text); one.small.forEach((s) => BBCompact.mergeInto(whole, s)); text = JSON.stringify(whole); }
        if (!text || bytesOf(text) > LEARN_POST_MAX_BYTES) {
          skipped++;
          continue;
        }
        if (tombsForPost.has(String(row.id)) || retiredForPost.has(String(row.id))) {
          skipped++;
          continue;
        }
        outs.push([prefix + String(row.id), text]);
        if (row.shadowSlate === true) indexedShadowRows.push(row);
      }
      if (outs.length) {
        await Promise.all(outs.map(([k, v]) => r2Store.put(k, v)));
        stored += outs.length;
      }
    }
    const shadowIndexed = indexedShadowRows.length ? await learnShadowIndexWrite(env, userKey, indexedShadowRows) : 0;
    return learnJson({ ok: true, v: 1, stored, skipped, shadowIndexed });
  }
  if (sub === "repair") {
    const enabled = body.enabled == null ? true : !!body.enabled;
    try {
      const r = await sbGateCall(env, { op: "repaircfg", enabled: enabled, userKey: userKey });
      return learnJson({ ok: true, v: 1, repair: r && r.repair ? r.repair : r });
    } catch (e) {
      return learnJson({ ok: false, v: 1, error: String(e && e.message || e) }, 503);
    }
  }
  if (sub === "settle") {
    const enabled = body.enabled == null ? true : !!body.enabled;
    try {
      const r = await sbGateCall(env, { op: "settlecfg", enabled: enabled, userKey: userKey });
      return learnJson({ ok: true, v: 1, settle: r && r.settle ? r.settle : r });
    } catch (e) {
      return learnJson({ ok: false, v: 1, error: String(e && e.message || e) }, 503);
    }
  }
  if (sub === "settleack") {
    const asked = Array.isArray(body.ids) ? body.ids.map(String) : [], ids = [...new Set(asked.filter((id) => LEARN_BATCH_ID_RE.test(id)))];
    if (!ids.length)
      return learnJson({ ok: false, v: 1, error: "no_ids" }, 400);
    if (ids.length > SB_SETTLE_ACK_MAX_IDS)
      return learnJson({ ok: false, v: 1, error: "too_many_ids", maxIds: SB_SETTLE_ACK_MAX_IDS }, 400);
    const r2Store = r2KvAdapter(env.BRAIN_BUCKET, LEARN_V1_PREFIX);
    let deleted = 0;
    for (let i = 0; i < ids.length; i += 40)
      await Promise.all(ids.slice(i, i + 40).map(async (id) => { if (await r2Store.get(userKey + "/settle/" + id) == null) return; await r2Store.delete(userKey + "/settle/" + id); deleted++; }));
    return learnJson({ ok: true, v: 1, deleted, unusable: asked.filter((id) => !LEARN_BATCH_ID_RE.test(id)).length });
  }
  return learnJson({ ok: false, v: 1, error: "unknown_endpoint" }, 404);
}
__name(learnHandlePost, "learnHandlePost");


async function bbCbLines(env, path) {
  const key = String(env.CLOUDBET_API_KEY || "").trim(); if (!key) return { error: "missing_cloudbet_key" };
  const r = await fetch(CB_BASE + path, { headers: { "X-API-Key": key, accept: "application/json" }, signal: AbortSignal.timeout(20000) });
  return r.ok ? { text: await r.text() } : { error: "cloudbet_http_" + r.status };
}
async function bbDayScores(day) {
  const r = await fetch(SB_SR_GISMO_BASE + "sport_matches/2/" + day + "/1", { signal: AbortSignal.timeout(20000), headers: { Accept: "application/json", Origin: "https://www.sportradar.com", Referer: "https://www.sportradar.com/", "User-Agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1" } });
  if (!r.ok) throw new Error("sr_http_" + r.status);
  return await r.json();
}
var BB_OWN_PAGE_RE = /^https:\/\/(([a-z0-9-]+\.)?thebetceo-(basketball|ice-hockey|american-football|tennis|baseball|football)\.pages\.dev|bitplugceo\.github\.io)$|^http:\/\/127\.0\.0\.1(:\d+)?$/; /* 127.0.0.1: the hourly robots open the page on their own machine */
function bbOwnPagesOnly(request, res) {
  const from = request.headers.get("Origin");
  if (!from || res.headers.get("Access-Control-Allow-Origin") !== "*") return res;
  const own = BB_OWN_PAGE_RE.test(from) || from === new URL(request.url).origin;
  const put = (r) => { if (own) r.headers.set("Access-Control-Allow-Origin", from); else r.headers.delete("Access-Control-Allow-Origin"); r.headers.append("Vary", "Origin"); return r; };
  try { return put(res); } catch (_e) { return put(new Response(res.body, res)); } /* an answer handed on as it came can not be changed in place */
}
