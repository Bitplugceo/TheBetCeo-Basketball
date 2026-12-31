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
