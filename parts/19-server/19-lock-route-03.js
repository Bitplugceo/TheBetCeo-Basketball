/* PART of new-worker.js. */
async function learnListBatchIds(env, userKey, cap, kind) {
  const prefix = LEARN_V1_PREFIX + userKey + "/" + (kind === "r" ? "r" : "b") + "/";
  const ids = [];
  const up = {};
  Object.defineProperty(ids, "up", { value: up, enumerable: false });
  let cursor;
  for (let page = 0; page < 40; page++) {
    const cur = await env.BRAIN_BUCKET.list(cursor ? { prefix, cursor, limit: 1000 } : { prefix, limit: 1000 });
    for (const o of cur && cur.objects || []) {
      const k = String(o.key || "");
      if (!k.startsWith(prefix))
        continue;
      const id = k.slice(prefix.length);
      if (id && LEARN_BATCH_ID_RE.test(id)) {
        if (ids.length >= cap) { ids.truncated = true; break; }
        ids.push(id);
        if (o.uploaded && o.uploaded.getTime) up[id] = o.uploaded.getTime();
      }
    }
    if (!cur || !cur.truncated || ids.length >= cap || page === 39) {
      if (cur && cur.truncated)
        ids.truncated = true;
      break;
    }
    cursor = cur.cursor;
  }
  return ids;
}
__name(learnListBatchIds, "learnListBatchIds");
async function learnFetchRows(env, userKey, ids, cap, kind) {
  const r2Store = r2KvAdapter(env.BRAIN_BUCKET, LEARN_V1_PREFIX);
  const prefix = userKey + "/" + (kind === "r" ? "r" : "b") + "/";
  const rows = [];
  for (let i = 0; i < ids.length && rows.length < cap; i += 40) {
    const part = ids.slice(i, i + 40);
    const texts = await Promise.all(part.map((id) => r2Store.get(prefix + id)));
    for (let k = 0; k < texts.length; k++) {
      const row = learnParseJsonCap(texts[k], LEARN_POST_MAX_BYTES);
      if (row && typeof row === "object" && String(row.id) === String(part[k]) && LEARN_BATCH_ID_RE.test(String(row.id)))
        rows.push(row);
      if (rows.length >= cap)
        break;
    }
  }
  return rows;
}
__name(learnFetchRows, "learnFetchRows");
/* Design: Full records leave exactly as they are stored. Reading and rewriting a page of them took more computing time than
   one request is given, so the learner's job got no answer however often it asked. */
function learnRawRows(env, userKey, ids) {
  const prefix = LEARN_V1_PREFIX + userKey + "/b/", enc = new TextEncoder(), ahead = [];
  let next = 0, sent = 0;
  const load = async (id) => { const o = await env.BRAIN_BUCKET.get(prefix + id).catch(() => env.BRAIN_BUCKET.get(prefix + id)); return o ? new Uint8Array(await o.arrayBuffer()) : null; };
  const fill = () => { while (ahead.length < 4 && next < ids.length) { const p = load(ids[next++]); p.catch(() => {}); ahead.push(p); } };
  const body = new ReadableStream({
    start(c) { fill(); c.enqueue(enc.encode('{"ok":true,"v":1,"rows":[')); },
    async pull(c) {
      while (ahead.length) {
        const b = await ahead.shift().catch(() => null); fill();
        if (!b || b.length < 3 || b[0] !== 123 || b[b.length - 1] !== 125) continue;
        if (sent++) c.enqueue(enc.encode(","));
        c.enqueue(b);
        return;
      }
      c.enqueue(enc.encode("]}")); c.close();
    }
  });
  return new Response(body, { status: 200, headers: { ...CORS_HEADERS, "Content-Type": "application/json; charset=utf-8", ...TRACKER_NO_STORE_HEADERS } });
}
__name(learnRawRows, "learnRawRows");
/* Design: Every record is listed, part by part (2,000 unless more are asked for), so the list never ends before the records do. */
async function learnListPart(env, userKey, cursor, pages) {
  const prefix = LEARN_V1_PREFIX + userKey + "/b/", tombs = await learnTombsLoad(env, userKey), ids = [], up = {};
  let cur = cursor || null;
  const many = Math.floor(Math.max(1, Math.min(5, Number(pages) || 2)));
  for (let page = 0; page < many; page++) {
    const r = await env.BRAIN_BUCKET.list(cur ? { prefix, cursor: cur, limit: 1000 } : { prefix, limit: 1000 });
    for (const o of r && r.objects || []) {
      const id = String(o.key || "").slice(prefix.length);
      if (!id || !LEARN_BATCH_ID_RE.test(id) || tombs.has(id)) continue;
      ids.push(id);
      if (o.uploaded && o.uploaded.getTime) up[id] = o.uploaded.getTime();
    }
    cur = r && r.truncated && r.cursor || null;
    if (!cur) break;
  }
  const out = { ok: true, v: 1, ids, up, next: cur };
  if (!cursor) out.tombs = Array.from(tombs);
  return learnJson(out);
}
