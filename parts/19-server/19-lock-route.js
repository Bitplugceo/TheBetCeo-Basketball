/* PART of new-worker.js. */
async function bbLockGate(request, env, url, lkParam) {
  /* LOCKED NOTE #69: chosen by the owner, see LOCKED-NOTES.md. */
  /* Owner's order (29 Dec 2026): without a PIN the engine locks itself. It never stands open because a PIN is gone. */
  if (lockTestMark(env)) return null;
  if (request.method === "OPTIONS" || url.pathname.indexOf("/lock/v1/") === 0) return null;
  const now = Date.now(), head = String(request.headers.get("X-Engine-Proxy-Token") || ""), tok = lkParam && (!head || await bbLockTokenValid(env, lkParam, now)) ? String(lkParam) : head; /* an old token in the address does not stand in the way of a good one beside it */
  const okCache = globalThis.__bbLockOk || (globalThis.__bbLockOk = new Map());
  const hit = okCache.get(tok);
  if (tok && hit && hit.exp > now && hit.pin === bbPinOf(env) && hit.key && hit.key === bbLockSigningKey(env)) return null;
  if (tok && await bbLockTokenValid(env, tok, now)) {
    if (okCache.size > 200) okCache.clear();
    okCache.set(tok, { exp: Number(tok.split(".")[1]) || 0, pin: bbPinOf(env), key: bbLockSigningKey(env) });
    return null;
  }
  return new Response(JSON.stringify({ ok: false, error: "pin_required", locked: true }), {
    status: 401,
    headers: Object.assign({ "Content-Type": "application/json", "Cache-Control": "no-store" }, CORS_HEADERS)
  });
}
/* no more of a question is read than a PIN can need, however long it is */
async function shortText(request, max) {
  const r = request.body && request.body.getReader ? request.body.getReader() : null; if (!r) return (await request.text()).slice(0, max);
  const d = new TextDecoder(); let t = ""; for (;;) { const x = await r.read(); if (x.done) break; t += d.decode(x.value, { stream: true }); if (t.length >= max) { r.cancel().catch(() => {}); break; } } return t.slice(0, max);
}
async function bbLockRoute(request, env, url) {
  const now = Date.now();
  const bad = bbPinBad(env), configured = bad || !!bbPinOf(env);
  const noStore = { "Cache-Control": "no-store" };
  if (url.pathname === "/lock/v1/check") {
    if (!configured) return jsonResponse({ ok: true, configured: false }, 200, noStore);
    return jsonResponse({ ok: true, configured: true, valid: !bad && await bbLockTokenValid(env, url.searchParams.get("token"), now) }, 200, noStore);
  }
  if (url.pathname !== "/lock/v1/unlock" || request.method !== "POST") return jsonResponse({ ok: false, error: "not_found" }, 404, noStore);
  /* the PIN can be typed on the engine's own page only (also on the copy of it that this server hands out): another website the owner visits can neither try PINs nor read an answer. Without an Origin it is one of our own jobs */
  /* LOCKED NOTE #12: chosen by the owner, see LOCKED-NOTES.md. */
  /* the engines are opened from Cloudflare Pages (thebetceo-<sport>.pages.dev) and from GitHub Pages: both are their own page */
  const OWN_PAGES = /^https:\/\/(?:bitplugceo\.github\.io|(?:[a-z0-9-]+\.)?thebetceo-(?:basketball|ice-hockey|american-football|baseball|tennis|football)\.pages\.dev)$/;
  const from = request.headers.get("Origin"); if (from && !OWN_PAGES.test(from) && from !== url.origin && !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(from)) return jsonResponse({ ok: false, configured: configured, error: "not_the_engines_page" }, 403, noStore);
  if (!configured) return jsonResponse({ ok: false, configured: false }, 200, noStore);
  if (bad) return jsonResponse({ ok: false, configured: true, error: "pin_not_4_to_8_digits" }, 503, noStore);
  let body = null;
  try { body = JSON.parse(await shortText(request, 200)); } catch (_e) { body = null; }
  const pin = String(body && body.pin || "");
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  const failKey = "lock/v1/fails/" + (await bbLockSha256Hex("bb-lock|" + callerOf(ip))).slice(0, 32);
  /* the try is counted before the PIN is looked at, and only one of several at the same moment gets its place */
  const B = env.BRAIN_BUCKET; let fails = { n: 0, until: 0 }, mine = !B;
  for (let i = 0; B && !mine && i < 5; i++) {
    let o = null; try { o = await B.get(failKey); fails = soundCount(o && JSON.parse(await o.text()), now); } catch (_e) { fails = { n: 0, until: 0 }; }
    if (Number(fails.until) > now) return jsonResponse({ ok: false, configured: true, locked: true, retryInMs: Number(fails.until) - now }, 429, noStore);
    fails.n = (Number(fails.n) || 0) + 1; fails.until = fails.n > BB_LOCK_FREE_TRIES ? now + Math.min(3600000, 30000 * Math.pow(2, fails.n - BB_LOCK_FREE_TRIES - 1)) : 0;
    try { mine = (await B.put(failKey, JSON.stringify(fails), { onlyIf: o ? { etagMatches: o.etag } : { etagDoesNotMatch: "*" } })) !== null; /* null: somebody else was first */ } catch (_e) { mine = false; }
  }
  if (!mine) return jsonResponse({ ok: false, configured: true, locked: true, retryInMs: 5000 }, 429, noStore);
  let guard = null;
  try { guard = await sbGateCall(env, { op: "pinguard", mode: "reserve", max: BB_LOCK_DAILY_WRONG_MAX, caller: failKey }); } catch (_g) { guard = null; }
  if (!guard) return jsonResponse({ ok: false, configured: true, error: "lock_guard_unavailable" }, 503, noStore);
  if (guard.allowed !== true) {
    const nextDay = Date.parse(new Date(now).toISOString().slice(0, 10) + "T00:00:00Z") + 86400000;
    return jsonResponse({ ok: false, configured: true, locked: true, retryInMs: nextDay - now }, 429, noStore);
  }
  const good = /^\d{4,8}$/.test(pin) && bbLockSameHex(await bbLockSha256Hex("bb-pin|" + pin), await bbLockSha256Hex("bb-pin|" + bbPinOf(env)));
  if (good) { try { await sbGateCall(env, { op: "pinguard", mode: "release", max: BB_LOCK_DAILY_WRONG_MAX, caller: failKey }); } catch (_r) { console.error("pinguard release failed", String(_r && _r.message || _r)); } }
  if (good) {
    if (B) { try { await B.delete(failKey); } catch (_e) {} }
    const t = await bbLockMakeToken(env, now);
    if (!t) return jsonResponse({ ok: false, configured: true, error: "signing_key_missing" }, 503, noStore);
    return jsonResponse({ ok: true, configured: true, token: t.token, exp: t.exp }, 200, noStore);
  }
  return jsonResponse({ ok: false, configured: true, wrong: true, triesLeft: Math.max(0, BB_LOCK_FREE_TRIES + 1 - fails.n), retryInMs: fails.until ? fails.until - now : 0 }, 403, noStore);
}
/* the callers of one home network count as one: of the new kind of address (IPv6) only the first half says which home it is, and one home has endlessly many. An IPv4 address counts as it is */
function callerOf(ip) {
  ip = String(ip || "unknown").toLowerCase(); if (ip.indexOf(":") < 0 || ip.indexOf(".") >= 0) return ip;
  const two = ip.split("::"), head = two[0] ? two[0].split(":") : [], tail = two[1] ? two[1].split(":") : [];
  const all = two.length > 1 ? head.concat(new Array(Math.max(0, 8 - head.length - tail.length)).fill("0"), tail) : head;
  return "v6:" + all.slice(0, 4).map((g) => (g || "0").replace(/^0+(?=.)/, "")).join(":");
}
/* a stored count that is damaged starts clean; no wait is ever longer than an hour */
function soundCount(v, now) {
  const o = v && typeof v === "object" && !Array.isArray(v) ? v : {}, num = (x) => (typeof x === "number" && Number.isFinite(x) && x > 0 ? x : 0), until = num(o.until), at = num(o.at);
  return { n: num(o.n), until: until > now + 3600e3 ? 0 : until, at: at > now ? 0 : at };
}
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
