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
