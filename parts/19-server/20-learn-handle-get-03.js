/* PART of new-worker.js. */
async function learnHandleGet(env, userKey, sub, url) {
  /* a deleted record is in no answer, whether its file is gone or not */
  const alive = async (ids) => { const t = await learnTombsLoad(env, userKey); return ids.some((id) => t.has(id)) ? Object.assign(ids.filter((id) => !t.has(id)), { truncated: ids.truncated, up: ids.up }) : ids; };
  if (sub === "meta") {
    const r2Store = r2KvAdapter(env.BRAIN_BUCKET, LEARN_V1_PREFIX);
    const raw = await r2Store.get(userKey + "/meta.json");
    const w = learnParseJsonCap(raw, LEARN_META_MAX_BYTES);
    if (!w || typeof w !== "object" || !w.meta || typeof w.meta !== "object")
      return learnJson({ ok: true, v: 1, meta: null, savedAt: null });
    return learnJson({ ok: true, v: 1, meta: w.meta, savedAt: w.savedAt || null, rev: Number(w.rev) || 0 });
  }
  if (sub === "shadow") return await learnShadowFastGet(env, userKey, url);
  /* Design: the ready predictions of the games to come, one finished file (tools/ready-job.mjs writes it after every background run). It is only handed out, so it
     takes no computing time however many games it holds; a device that has this very file already is told so, and one that has a file of the last three hours gets
     only what changed since (ready/step/<tag>). With again=1: which games the background run is to
     predict once more, and which it has just tried without success. */
  if (sub === "ready") {
    if (url.searchParams.get("again")) {
      const list = await env.BRAIN_BUCKET.get(LEARN_V1_PREFIX + userKey + "/ready/again.json");
      return list ? new Response(list.body, { status: 200, headers: { ...CORS_HEADERS, "Content-Type": "application/json", "Cache-Control": "no-store" } }) : learnJson({ ok: false, v: 1, error: "nothing_ready" }, 404);
    }
    const id = String(url.searchParams.get("id") || ""), have = String(url.searchParams.get("have") || "");
    if (id && !LEARN_BATCH_ID_RE.test(id)) return learnJson({ ok: false, v: 1, error: "bad_id" }, 400);
    const key = LEARN_V1_PREFIX + userKey + "/ready/" + (id ? "in/" + id : "all") + ".json.gz";
    if (!id && /^[0-9a-f]{32}$/.test(have)) {
      const top = await env.BRAIN_BUCKET.head(key), step = top && top.etag !== have ? await env.BRAIN_BUCKET.get(LEARN_V1_PREFIX + userKey + "/ready/step/" + have + ".json.gz") : null;
      if (top && top.etag === have) return learnJson({ ok: true, v: 1, same: true });
      if (step) return new Response(step.body, { status: 200, headers: { ...CORS_HEADERS, "Content-Type": "application/gzip", "Cache-Control": "no-store" } });
    }
    const obj = await env.BRAIN_BUCKET.get(key);
    if (!obj) return learnJson({ ok: false, v: 1, error: "nothing_ready" }, 404);
    return new Response(obj.body, { status: 200, headers: { ...CORS_HEADERS, "Content-Type": "application/gzip", "Cache-Control": "no-store", "X-Ready-Tag": String(obj.etag || ""), "Access-Control-Expose-Headers": "X-Ready-Tag" } });
  }
  if (sub === "repair") {
    let repair = { error: "gate_unavailable" };
    try { const r = await sbGateCall(env, { op: "repair" }); repair = r && r.repair ? r.repair : r; } catch (e) { repair = { error: String(e && e.message || e) }; }
    if (!repair || typeof repair !== "object" || repair.error) return learnJson({ ok: false, v: 1, error: "repair_unavailable", repair: repair || null }, 503);
    return learnJson({ ok: true, v: 1, repair: repair });
  }
  if (sub === "settle") {
    const idsParam = url.searchParams.get("ids");
    if (idsParam) {
      const ids = tk3IdList(idsParam, LEARN_BATCH_ID_RE, 25);
      if (!ids)
        return learnJson({ ok: false, v: 1, error: "bad_ids" }, 400);
      const r2Store = r2KvAdapter(env.BRAIN_BUCKET, LEARN_V1_PREFIX);
      const texts = await Promise.all(ids.map((id) => r2Store.get(userKey + "/settle/" + id)));
      const rows = [];
      for (let i = 0; i < ids.length; i++) {
        const row = learnParseJsonCap(texts[i], LEARN_POST_MAX_BYTES);
        if (row && typeof row === "object" && String(row.eventId) === String(ids[i]) && row.payload)
          rows.push(row);
      }
      return learnJson({ ok: true, v: 1, rows });
    }
    const stagedIds = await sbRepListIds(env.BRAIN_BUCKET, LEARN_V1_PREFIX + userKey + "/settle/");
    return learnJson({ ok: true, v: 1, ids: stagedIds.slice(0, 200), truncated: stagedIds.length > 200 });
  }
  if (sub === "batches") {
    if (url.searchParams.get("repaired")) {
      const idsParam = url.searchParams.get("ids");
      const ids = await alive(idsParam
        ? String(idsParam).split(",").map((s) => String(s || "").trim()).filter((id) => LEARN_BATCH_ID_RE.test(id)).slice(0, 200)
        : await learnListBatchIds(env, userKey, LEARN_ALL_MAX, "r"));
      let rows = await learnFetchRows(env, userKey, ids, LEARN_ALL_MAX, "r");
      if (url.searchParams.get("compact")) rows = rows.map((r) => ({ id: r.id, markets: (Array.isArray(r.markets) ? r.markets : []).filter((m) => m && m.repairedInputs).map((m) => ({ id: m.id, repairedInputs: m.repairedInputs })) }));
      return learnJson({ ok: true, v: 1, repaired: true, rows, truncated: ids.length > rows.length || !!ids.truncated });
    }
    if (url.searchParams.get("repairedids")) {
      const ids = await alive(await learnListBatchIds(env, userKey, LEARN_ALL_MAX, "r"));
      return learnJson({ ok: true, v: 1, repairedIds: ids, truncated: !!ids.truncated });
    }
    if (url.searchParams.get("list") === "part") return await learnListPart(env, userKey, url.searchParams.get("cursor"), url.searchParams.get("pages"));
    if (url.searchParams.get("list")) {
      const ids = await learnListBatchIds(env, userKey, LEARN_LIST_MAX);
      const tombs = await learnTombsLoad(env, userKey);
      const kept = ids.filter((id) => !tombs.has(id));
      const extra = {};
      if (url.searchParams.get("meta")) { const up = {}; kept.forEach((id) => { if (ids.up && ids.up[id]) up[id] = ids.up[id]; }); extra.up = up; }
      return learnJson(Object.assign({ ok: true, v: 1, ids: kept, truncated: !!ids.truncated, tombs: Array.from(tombs) }, extra));
    }
    if (url.searchParams.get("all")) {
      const ids = await alive(await learnListBatchIds(env, userKey, LEARN_ALL_MAX));
      const rows = await learnFetchRows(env, userKey, ids, LEARN_ALL_MAX);
      return learnJson({ ok: true, v: 1, rows, truncated: ids.length > rows.length || !!ids.truncated });
    }
    const small = !!url.searchParams.get("compact");
    const ids = tk3IdList(url.searchParams.get("ids"), LEARN_BATCH_ID_RE, small ? LEARN_IDS_MAX : LEARN_RAW_IDS_MAX);
    if (!ids)
      return learnJson({ ok: false, v: 1, error: "bad_ids" }, 400);
    const kept = await alive(ids);
    if (!small) return learnRawRows(env, userKey, kept);
    const rows = await learnFetchRows(env, userKey, kept, LEARN_IDS_MAX);
    return learnJson({ ok: true, v: 1, rows: rows.map((r) => BBCompact.compact(r, null, Date.now())) });
  }
  return learnJson({ ok: false, v: 1, error: "unknown_endpoint" }, 404);
}
__name(learnHandleGet, "learnHandleGet");
