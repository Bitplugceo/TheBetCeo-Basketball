/* PART of new-worker.js. */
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
