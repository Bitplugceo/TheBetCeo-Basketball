/* PART of new-worker.js. */
__name(learnListPart, "learnListPart");

const LEARN_SHADOW_FAST_MAX_ROWS = 300;
function learnShadowEntry(row) {
  if (!row || typeof row !== "object" || row.shadowSlate !== true) return null;
  const id = String(row.id || "").trim();
  if (!id || !LEARN_BATCH_ID_RE.test(id)) return null;
  const eventDateMs = Number(row.eventDateMs) || Date.parse(String(row.eventDate || ""));
  const capturedAtMs = Number(row.capturedAtMs) || Date.parse(String(row.capturedAt || ""));
  const fm = row.fixtureMeta && typeof row.fixtureMeta === "object" ? row.fixtureMeta : {};
  const homeTeam = String(row.homeTeam || fm.homeTeam || fm.homeTeamName || "").trim();
  const awayTeam = String(row.awayTeam || fm.awayTeam || fm.awayTeamName || "").trim();
  const league = String(row.league || "").trim();
  if (!(Number.isFinite(eventDateMs) && eventDateMs > 0 && Number.isFinite(capturedAtMs) && capturedAtMs > 0 && capturedAtMs < eventDateMs)) return null;
  if (!league || !homeTeam || !awayTeam || homeTeam === awayTeam) return null;
  return {
    id,
    eventId: String(row.eventId || fm.eventId || ""),
    cloudbetEventId: String(fm.cloudbetEventId || fm.cloudbetId || ""),
    league,
    homeTeam,
    awayTeam,
    eventDateMs,
    capturedAtMs,
    hasLine: BBCompact.hasLine(row),
    broken: BBCompact.broken(row)
  };
}
async function learnShadowIndexWrite(env, userKey, rows) {
  const byDay = new Map();
  for (const row of rows || []) {
    const entry = learnShadowEntry(row);
    if (!entry) continue;
    if (!byDay.has(new Date(entry.eventDateMs).toISOString().slice(0, 10))) byDay.set(new Date(entry.eventDateMs).toISOString().slice(0, 10), new Map());
    byDay.get(new Date(entry.eventDateMs).toISOString().slice(0, 10)).set(entry.id, entry);
  }
  let written = 0;
  for (const [day, map] of byDay) {
    const entries = Array.from(map.values()).sort((a, b) => a.eventDateMs - b.eventDateMs || a.id.localeCompare(b.id));
    if (!entries.length) continue;
    await Promise.all(entries.map(async entry => {
      const key = LEARN_V1_PREFIX + userKey + "/shadow-index/" + day + "/" + encodeURIComponent(entry.id) + ".json";
      await env.BRAIN_BUCKET.put(key, "{}", { customMetadata: {
        v: "1", id: entry.id, eventId: entry.eventId,
        league: entry.league, homeTeam: entry.homeTeam, awayTeam: entry.awayTeam,
        eventDateMs: String(entry.eventDateMs), capturedAtMs: String(entry.capturedAtMs), line: !entry.hasLine ? "0" : entry.broken ? "2" : "1"
      } });
      written++;
    }));
  }
  return written;
}
function learnShadowEntryOk(e, day) {
  const at = Number(e.eventDateMs), seen = Number(e.capturedAtMs), a = String(e.homeTeam || "").trim(), b = String(e.awayTeam || "").trim();
  return at > 0 && at < 8e15 && seen > 0 && seen < at && !!String(e.league || "").trim() && !!a && !!b && a !== b && new Date(at).toISOString().slice(0, 10) === day;
}
async function learnShadowIndexReadDay(env, userKey, day) {
  const prefix = LEARN_V1_PREFIX + userKey + "/shadow-index/" + day + "/";
  const rows = new Map();
  let cursor = null, pages = 0, cut = false;
  while (pages++ < 8) {
    const page = await env.BRAIN_BUCKET.list(cursor ? { prefix, cursor, limit: 1000, include: ["customMetadata"] } : { prefix, limit: 1000, include: ["customMetadata"] });
    for (const obj of page && page.objects || []) {
      const key = String(obj.key || "");
      if (!key.startsWith(prefix) || key.endsWith("/_backfill.json")) continue;
      let data = null;
      const cm = obj.customMetadata && typeof obj.customMetadata === "object" ? obj.customMetadata : null;
      if (cm && cm.id && LEARN_BATCH_ID_RE.test(String(cm.id)) && cm.eventDateMs != null) {
        if (learnShadowEntryOk(cm, day)) rows.set(String(cm.id), {
          id: String(cm.id), eventId: String(cm.eventId || ""), league: String(cm.league || ""),
          homeTeam: String(cm.homeTeam || ""), awayTeam: String(cm.awayTeam || ""),
          eventDateMs: Number(cm.eventDateMs), capturedAtMs: Number(cm.capturedAtMs), hasLine: cm.line == null ? null : cm.line !== "0", broken: cm.line === "2"
        });
      } else {
        const raw = await env.BRAIN_BUCKET.get(key);
        if (!raw) continue;
        try { data = JSON.parse(await raw.text()); } catch (_e) {}
        (data && Array.isArray(data.rows) ? data.rows : []).forEach(entry => {
          if (entry && entry.id && LEARN_BATCH_ID_RE.test(String(entry.id)) && learnShadowEntryOk(entry, day)) rows.set(String(entry.id), entry);
        });
      }
    }
    if (!page || !page.truncated) break;
    if (!page.cursor || pages >= 8) { cut = true; break; }
    cursor = page.cursor;
  }
  return { rows: Array.from(rows.values()), truncated: cut };
}
async function learnFetchRowsFast(env, userKey, ids, cap) {
  const r2Store = r2KvAdapter(env.BRAIN_BUCKET, LEARN_V1_PREFIX);
  const prefix = userKey + "/b/";
  const wanted = Array.from(new Set((ids || []).map(String).filter(id => LEARN_BATCH_ID_RE.test(id)))).slice(0, cap == null ? LEARN_SHADOW_FAST_MAX_ROWS : Math.max(0, Math.floor(Number(cap) || 0)));
  const chunks = [];
  for (let i = 0; i < wanted.length; i += 40) chunks.push(wanted.slice(i, i + 40));
  const rowsById = new Map();
  let next = 0;
  const workers = Array.from({ length: Math.min(4, chunks.length) }, async () => {
    while (true) {
      const index = next++;
      if (index >= chunks.length) return;
      const part = chunks[index];
      const texts = await Promise.all(part.map(id => r2Store.get(prefix + id)));
      for (let i = 0; i < texts.length; i++) {
        const row = learnParseJsonCap(texts[i], LEARN_POST_MAX_BYTES);
        if (row && typeof row === "object" && row.id && LEARN_BATCH_ID_RE.test(String(row.id))) rowsById.set(String(row.id), row);
      }
    }
  });
  await Promise.all(workers);
  return wanted.map(id => rowsById.get(id)).filter(Boolean);
}
function learnShadowUtcDays(fromMs, toMs) {
  const out = [];
  let t = Date.UTC(new Date(fromMs).getUTCFullYear(), new Date(fromMs).getUTCMonth(), new Date(fromMs).getUTCDate());
  while (t < toMs && out.length < 4) {
    out.push(new Date(t).toISOString().slice(0, 10));
    t += 86400000;
  }
  return out;
}
async function learnShadowFastGet(env, userKey, url) {
  const fromMs = Number(url.searchParams.get("from"));
  const toMs = Number(url.searchParams.get("to"));
  if (!Number.isSafeInteger(fromMs) || !Number.isSafeInteger(toMs) || fromMs < 1e12 || toMs <= fromMs || toMs - fromMs > 72 * 3600000) {
    return learnJson({ ok: false, v: 1, error: "bad_shadow_window" }, 400);
  }
  const days = learnShadowUtcDays(fromMs, toMs);
  if (!days.length || new Date(fromMs).getTime() >= toMs) return learnJson({ ok: true, v: 1, rows: [], count: 0, truncated: false });
  const dayResults = await Promise.all(days.map(day => learnShadowIndexReadDay(env, userKey, day)));
  /* one entry per record: a game moved to another day leaves its old entry behind */
  const byId = new Map();
  dayResults.flatMap(x => x.rows || []).forEach(e => { const had = byId.get(String(e.id)); if (!had || Number(e.capturedAtMs) > Number(had.capturedAtMs)) byId.set(String(e.id), e); });
  const entries = Array.from(byId.values());
  const tombs = await learnTombsLoad(env, userKey);
  const retired = await learnRetiredLoad(env, userKey);
  const leagueParam = String(url.searchParams.get("leagues") || "").trim().toLowerCase();
  const wantedLeagues = leagueParam ? new Set(leagueParam.split(",").map(x => x.trim()).filter(Boolean)) : null;
  const selected = entries.filter(e => e && e.id && !tombs.has(String(e.id)) && !retired.has(String(e.id)) &&
    Number(e.eventDateMs) >= fromMs && Number(e.eventDateMs) < toMs &&
    (!wantedLeagues || wantedLeagues.has(String(e.league || "").trim().toLowerCase())))
    .sort((a, b) => Number(a.eventDateMs) - Number(b.eventDateMs) || String(a.id).localeCompare(String(b.id)));
  if (url.searchParams.get("fields") === "index") return learnJson({ ok: true, v: 1, entries: selected, count: selected.length, truncated: dayResults.some(x => x.truncated) });
  const capped = selected.slice(0, LEARN_SHADOW_FAST_MAX_ROWS);
  const rows = await learnFetchRowsFast(env, userKey, capped.map(e => e.id), LEARN_SHADOW_FAST_MAX_ROWS);
  const verifiedRows = rows.filter(row => {
    const entry = learnShadowEntry(row);
    const ofLeague = !wantedLeagues || !!entry && wantedLeagues.has(entry.league.toLowerCase());
    return ofLeague && !!entry && entry.eventDateMs >= fromMs && entry.eventDateMs < toMs && !tombs.has(String(row.id)) && !retired.has(String(row.id));
  }).sort((a, b) => Number(a.eventDateMs || 0) - Number(b.eventDateMs || 0));
  return learnJson({
    ok: true, v: 1, rows: url.searchParams.get("compact") ? verifiedRows.map(r => BBCompact.compact(r, null, Date.now())) : verifiedRows, count: verifiedRows.length,
    indexedCount: selected.length, truncated: selected.length > capped.length || dayResults.some(x => x.truncated)
  });
}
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
