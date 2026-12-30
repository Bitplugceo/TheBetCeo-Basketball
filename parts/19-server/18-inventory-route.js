/* PART of new-worker.js. */
__name(bbMaintRead, "bbMaintRead");
function bbMaintBlockedPayload(scope, state, reason) {
  const code = state === "frozen" ? "maintenance_freeze" : "maintenance_state_unavailable";
  const base = code === "maintenance_freeze" ? "Data writers and cloud restore are frozen by the owner (Phase C1)." : "Maintenance state could not be verified; writers stay blocked (fail closed).";
  const detail = reason ? base + " [" + String(reason).slice(0, 80) + "]" : base;
  return { ok: false, error: code, detail: detail, scope: String(scope || "sync"), at: Date.now() };
}
__name(bbMaintBlockedPayload, "bbMaintBlockedPayload");
function bbMaintBlockedResponse(scope, state, reason) {
  return jsonResponse(Object.assign({ v: 2 }, bbMaintBlockedPayload(scope, state, reason)), 503, TRACKER_NO_STORE_HEADERS);
}
__name(bbMaintBlockedResponse, "bbMaintBlockedResponse");
async function bbMaintGate(env, scope) {
  const m = await bbMaintRead(env);
  if (m.state === "disabled") return null;
  return bbMaintBlockedResponse(scope, m.state, m.reason);
}
__name(bbMaintGate, "bbMaintGate");
async function bbMaintRoute(request, env) {
  if (request.method === "OPTIONS")
    return new Response(null, { status: 204, headers: { "Allow": "GET, POST" } });
  const auth = bbAdminAuth(request, env);
  if (!auth.ok)
    return jsonResponse({ ok: false, error: "admin_unauthorized", reason: auth.reason }, 401);
  if (!env || !env.BRAIN_BUCKET)
    return jsonResponse({ ok: false, error: "no_bucket" }, 503);
  if (request.method === "GET") {
    const m = await bbMaintRead(env, true);
    return jsonResponse({ ok: true, maintenance: { state: m.state, reason: m.flag && m.flag.reason || null, at: m.flag && m.flag.at || null, schema: m.flag && m.flag.schema || null }, unverifiable: m.state === "unavailable" ? { reason: m.reason, foundSchema: m.foundSchema || null } : null, flagKey: BB_MAINT_KEY }, 200);
  }
  if (request.method !== "POST")
    return jsonResponse({ ok: false, error: "method_not_allowed" }, 405);
  let body = null;
  try { body = await request.json(); } catch (_e) { body = null; }
  if (!body || typeof body !== "object" || typeof body.enabled !== "boolean")
    return jsonResponse({ ok: false, error: "bad_request", detail: "POST { enabled: true|false, reason } with the X-Admin-Token header" }, 400);
  const flag = { schema: BB_MAINT_SCHEMA, enabled: body.enabled, reason: String(body.reason || (body.enabled ? "Phase C1 owner-authorized writer freeze" : "Owner-authenticated resume")), at: Date.now(), by: "owner-authenticated" };
  try {
    await env.BRAIN_BUCKET.put(BB_MAINT_KEY, JSON.stringify(flag));
  } catch (e) {
    return jsonResponse({ ok: false, error: "flag_write_failed", detail: String(e && e.message || e) }, 500);
  }
  return jsonResponse({ ok: true, maintenance: { state: body.enabled ? "frozen" : "disabled", reason: flag.reason, at: flag.at, schema: flag.schema } }, 200);
}
__name(bbMaintRoute, "bbMaintRoute");
function bbInventoryNamespaceOf(key) {
  const k = String(key || "");
  const first = k.indexOf("/");
  if (first === -1) return "(root)";
  const top = k.slice(0, first + 1);
  if (top === "kv/") {
    const rest = k.slice(first + 1);
    if (rest.startsWith("tk3:")) return "kv/tk3:{user}";
    if (rest.startsWith("tracker_state_v2:")) return "kv/tracker_state_v2:{user}";
    const slash = rest.indexOf("/");
    return "kv/" + (slash === -1 ? rest : rest.slice(0, slash));
  }
  if (top === "hist/" || top === "learn/") {
    const rest = k.slice(first + 1);
    const uEnd = rest.indexOf("/");
    if (uEnd === -1) return top + "{user}";
    return top + "{user}/" + rest.slice(uEnd + 1).split("/")[0];
  }
  if (top === "evidence/") {
    const rest = k.slice(first + 1), uEnd = rest.indexOf("/");
    return uEnd === -1 ? "evidence/{user}" : "evidence/{user}/" + rest.slice(uEnd + 1).split("/")[0];
  }
  if (top === "maintenance/") return "maintenance/";
  const rest = k.slice(first + 1);
  const second = rest.indexOf("/");
  return top + (second === -1 ? "(objects)" : rest.slice(0, second) + "/");
}
__name(bbInventoryNamespaceOf, "bbInventoryNamespaceOf");
function bbRedactKeyForViewer(key, viewerUser) {
  const k = String(key || "");
  const tk3 = k.match(/^kv\/tk3:([^:]+):(.*)$/);
  if (tk3) return tk3[1] === viewerUser ? k : "kv/tk3:<other-user>:<redacted>";
  const tsv2 = k.match(/^kv\/tracker_state_v2:(.+)$/);
  if (tsv2) return tsv2[1] === viewerUser ? k : "kv/tracker_state_v2:<other-user>";
  const lu = k.match(/^(?:hist|learn|evidence)\/([^/]+)\/(.*)$/);
  if (lu) return lu[1] === viewerUser ? k : k.slice(0, k.indexOf("/") + 1) + "<other-user>/" + lu[2];
  return k;
}
__name(bbRedactKeyForViewer, "bbRedactKeyForViewer");
function bbInventoryClassify(ns) {
  const userScoped = ns.startsWith("hist/") || ns.startsWith("learn/") || ns.startsWith("evidence/") || ns.startsWith("kv/tk3:") || ns.startsWith("kv/tracker_state_v2:");
  const operational = ns === "maintenance/";
  return {
    scope: userScoped ? "user-scoped" : operational ? "operational" : "shared-or-provider",
    dataCategory: ns.startsWith("evidence/") ? "evidence reports" : ns.startsWith("learn/") ? "learning batches/twins/settlement acks" : ns.startsWith("hist/") ? "historical ledger, repair, samples, pick backups" : ns.startsWith("kv/tk3:") ? "tracker cloud-sync state" : ns.startsWith("kv/tracker_state_v2:") ? "tracker state (legacy pointer)" : ns.startsWith("sporty/") || ns.startsWith("cloudbet/") || ns.startsWith("srget/") ? "provider response cache (shared)" : operational ? "maintenance flag" : "unclassified",
    deletableSafely: userScoped ? "candidate (pending director authorization)" : operational ? "keep (operational)" : "DO NOT DELETE (shared/unverified)"
  };
}
__name(bbInventoryClassify, "bbInventoryClassify");
function bbInventorySummarize(keys) {
  const groups = new Map;
  for (const k of keys) {
    const ns = bbInventoryNamespaceOf(k);
    const g = groups.get(ns) || Object.assign({ namespace: ns, objects: 0 }, bbInventoryClassify(ns));
    g.objects++;
    groups.set(ns, g);
  }
  return Array.from(groups.values()).sort((a, b) => a.namespace.localeCompare(b.namespace));
}
__name(bbInventorySummarize, "bbInventorySummarize");
async function bbInventoryListAll(bucket, prefix, cap) {
  const keys = [];
  let cursor = undefined, pages = 0, truncated = false;
  do {
    const l = await bucket.list(cursor ? { prefix, cursor, limit: 1000 } : { prefix, limit: 1000 });
    pages++;
    for (const o of ((l && l.objects) || [])) keys.push(o.key);
    cursor = l && l.truncated ? l.cursor : undefined;
    if (cap && keys.length >= cap) { truncated = !!cursor || keys.length > cap; keys.length = cap; break; }
  } while (cursor);
  return { keys: keys, pages: pages, truncated: truncated, cap: cap || null };
}
__name(bbInventoryListAll, "bbInventoryListAll");
async function bbInventoryRoute(request, env) {
  if (request.method === "OPTIONS")
    return new Response(null, { status: 204, headers: { "Allow": "GET" } });
  const auth = bbAdminAuth(request, env);
  if (!auth.ok)
    return jsonResponse({ ok: false, error: "admin_unauthorized", reason: auth.reason }, 401);
  if (request.method !== "GET")
    return jsonResponse({ ok: false, error: "method_not_allowed" }, 405);
  if (!env || !env.BRAIN_BUCKET)
    return jsonResponse({ ok: false, error: "no_bucket" }, 503);
  const url = new URL(request.url);
  const userKey = sanitizeTrackerUser(url.searchParams.get("user")) || sanitizeTrackerUser(request.headers.get("X-Engine-User")) || "";
  const out = { ok: true, readOnly: true, at: Date.now(), maintenance: await bbMaintRead(env, true), bucket: "thebetceobrain", namespaces: [], ownership: {}, userDetail: null, durableObject: null, versioning: null, limitations: [] };
  try {
    const all = await bbInventoryListAll(env.BRAIN_BUCKET, "", BB_INV_SAFETY_CAP);
    out.totalObjects = all.keys.length;
    out.pagination = { pages: all.pages, truncated: all.truncated, cap: all.cap, complete: !all.truncated };
    out.namespaces = bbInventorySummarize(all.keys);
    if (userKey) {
      const detail = {};
      for (const p of ["hist/" + userKey + "/", "learn/" + userKey + "/b/", "learn/" + userKey + "/r/", "learn/" + userKey + "/settle/", "kv/tk3:" + userKey + ":", "kv/tracker_state_v2:" + userKey]) {
        const r = await bbInventoryListAll(env.BRAIN_BUCKET, p, BB_INV_SAFETY_CAP); if (bbIsLegacyTracker(p)) r.keys = r.keys.filter((k) => k === p);
        detail[p] = { count: r.keys.length, pages: r.pages, truncated: r.truncated, complete: !r.truncated };
      }
      out.userDetail = { user: userKey, counts: detail };
      const kvAll = await bbInventoryListAll(env.BRAIN_BUCKET, "kv/", BB_INV_SAFETY_CAP);
      const mine = kvAll.keys.filter(k => bbRedactKeyForViewer(k, userKey) === k);
      const other = kvAll.keys.filter(k => bbRedactKeyForViewer(k, userKey) !== k);
      out.kvKeys = { mine: mine, otherUsers: { count: other.length, note: "other tenants' key identities redacted; outside this owner's deletion scope" }, pagination: { pages: kvAll.pages, truncated: kvAll.truncated, complete: !kvAll.truncated } };
      const otherUserKeys = all.keys.filter(k => bbRedactKeyForViewer(k, userKey) !== k);
      out.otherTenantKeySummary = { count: otherUserKeys.length, namespaces: bbInventorySummarize(otherUserKeys.map(k => bbRedactKeyForViewer(k, userKey))) };
    }
    out.versioning = { bucketVersioning: "Cloudflare R2 has no S3-style object versioning; objects are single-version", lifecycleRules: "NOT VERIFIED FROM WORKER — actual bucket lifecycle rules must be read via the authenticated Cloudflare API/dashboard (see Phase C2 investigation report)" };
    try {
      out.durableObject = await sbGateCall(env, { op: "storageInventory", viewerUser: userKey });
    } catch (e) {
      out.durableObject = { ok: false, error: String(e && e.message || e) };
      out.limitations.push("durable_object_inventory_failed");
    }
    out.limitations.push("browser localStorage/sessionStorage/IndexedDB/service-worker caches are on-device only and cannot be counted from the Worker");
    out.limitations.push("the separate bb-engine Worker deployment is outside this repository; see the writer map for its status");
  } catch (e) {
    return jsonResponse({ ok: false, error: "inventory_failed", detail: String(e && e.message || e), pagination: out.pagination || null, note: "an enumeration error is never reported as a complete inventory" }, 500);
  }
  return jsonResponse(out, 200);
}
__name(bbInventoryRoute, "bbInventoryRoute");

var BB_PURGE_CONFIRM = "purge-everything-step4";
/* the saved state of the old tracker is one file; the name of another user can begin the same way */
function bbLegacyTrackerKey(userKey) { return "kv/tracker_state_v2:" + userKey; }
function bbIsLegacyTracker(prefix) { return prefix.startsWith("kv/tracker_state_v2:"); }
function bbPurgePrefixes(userKey) {
  return ["hist/" + userKey + "/", "learn/" + userKey + "/", "evidence/" + userKey + "/", "kv/tk3:" + userKey + ":", bbLegacyTrackerKey(userKey)];
}
async function bbPurgeListAll(bucket, prefix) {
  const keys = [];
  let cursor = undefined;
  do {
    const l = await bucket.list(cursor ? { prefix: prefix, cursor: cursor, limit: 1000 } : { prefix: prefix, limit: 1000 });
    for (const o of ((l && l.objects) || [])) keys.push(o.key);
    cursor = l && l.truncated ? l.cursor : undefined;
  } while (cursor);
  return bbIsLegacyTracker(prefix) ? keys.filter((k) => k === prefix) : keys;
}
var BB_LOCK_TTL_MS = 12 * 3600000;
var BB_LOCK_FREE_TRIES = 4;
var BB_LOCK_DAILY_WRONG_MAX = 20;
/* Design: Background jobs share one daily request allowance, so the account stays under Cloudflare's 100,000 a day. */
const BB_AUTOMATION_DAILY = 95000;
async function bbAutomationBudgetRoute(request, env) {
  const J = (o, s) => new Response(JSON.stringify(o), { status: s || 200, headers: { "Content-Type": "application/json", "Cache-Control": "no-store", "Access-Control-Allow-Origin": "*" } });
  if (!env || !env.BRAIN_BUCKET) return J({ ok: false, error: "no_bucket" }, 503);
  const day = new Date().toISOString().slice(0, 10), key = "budget/v1/automation-" + day + ".json";
  if (request.method !== "GET" && request.method !== "POST") return J({ ok: false, error: "method_not_allowed" }, 405);
  let cur = null, add = 0, job = "job";
  if (request.method === "POST") {
    const auth = bbAdminAuth(request, env); if (!auth.ok && auth.reason !== "admin_token_not_configured") return J({ ok: false, error: "admin_unauthorized" }, 401);
    let b = null; try { b = await request.json(); } catch (_e) {}
    add = Math.max(0, Math.min(20000, Math.round(Number(b && b.add) || 0)));
    job = String(b && b.job || "job").replace(/[^a-z0-9_-]/gi, "").slice(0, 30);
  }
  for (let i = 0; ; i++) {
    let o = null;
    try { o = await env.BRAIN_BUCKET.get(key); const j = o ? JSON.parse(await o.text()) : null; cur = j && j.day === day ? j : { day, used: 0, runs: [] }; } catch (_e) { return J({ ok: false, error: "budget_unreadable" }, 503); }
    if (request.method === "GET") break;
    cur.used = (Number(cur.used) || 0) + add; cur.runs = (Array.isArray(cur.runs) ? cur.runs : []).concat([{ job, add, at: Date.now() }]).slice(-200);
    if (await env.BRAIN_BUCKET.put(key, JSON.stringify(cur), o ? (o.etag ? { onlyIf: { etagMatches: o.etag } } : undefined) : { onlyIf: { etagDoesNotMatch: "*" } }) !== null) break;
    if (i >= 7) return J({ ok: false, error: "budget_busy" }, 503);
  }
  return J({ ok: true, day, used: cur.used || 0, cap: BB_AUTOMATION_DAILY, left: Math.max(0, BB_AUTOMATION_DAILY - (cur.used || 0)), runs: (cur.runs || []).length });
}
async function bbLockSha256Hex(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(String(text)));
  return Array.from(new Uint8Array(buf)).map(function (b) { return b.toString(16).padStart(2, "0"); }).join("");
}
async function bbLockHmacHex(keyText, msg) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(String(keyText)), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(String(msg)));
  return Array.from(new Uint8Array(sig)).map(function (b) { return b.toString(16).padStart(2, "0"); }).join("");
}
function bbLockSameHex(a, b) {
  a = String(a || ""); b = String(b || "");
  if (a.length !== b.length || !a.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
/* Design: The PIN lives only in the worker's secrets; the unlock token is signed with a random secret and never reveals
   it. */
/* the PIN of the engine, without spaces around it. A PIN is saved but it is no PIN (not 4 to 8 digits): the engine stays shut and says so, it never stands open without a word */
function bbPinOf(env) { const p = String(env && env.BB_ENGINE_PIN || "").trim(); return /^\d{4,8}$/.test(p) ? p : ""; }
function bbPinBad(env) { return !bbPinOf(env) && String(env && env.BB_ENGINE_PIN || "").trim() !== ""; }
function bbLockSigningKey(env) {
  const k = env && typeof env.BB_LOCK_SIGNING_KEY === "string" ? env.BB_LOCK_SIGNING_KEY.trim() : "";
  return k.length >= 32 ? k : "";
}
async function bbLockKeyText(env) {
  const k = bbLockSigningKey(env);
  if (!k) return "";
  return k + "|" + await bbLockSha256Hex("bb-pin|" + bbPinOf(env)) + "|bb-lock-v4";
}
async function bbLockMakeToken(env, nowMs) {
  const keyText = await bbLockKeyText(env);
  if (!keyText) return null;
  const exp = nowMs + BB_LOCK_TTL_MS;
  const body = "v4." + exp;
  return { token: body + "." + await bbLockHmacHex(keyText, body), exp: exp };
}
async function bbLockTokenValid(env, token, nowMs) {
  if (!bbPinOf(env)) return false;
  const m = /^v4\.(\d{10,16})\.([0-9a-f]{64})$/.exec(String(token || ""));
  if (!m) return false;
  const exp = Number(m[1]);
  if (!(exp > nowMs) || exp > nowMs + BB_LOCK_TTL_MS + 60000) return false;
  const keyText = await bbLockKeyText(env);
  if (!keyText) return false;
  return bbLockSameHex(m[2], await bbLockHmacHex(keyText, "v4." + m[1]));
}
/* the tests of the other parts run a server without a PIN. Only code inside the same process can set this mark; no setting, address or request can */
function lockTestMark(env) { return !bbPinOf(env) && !bbPinBad(env) && globalThis[Symbol.for("engine-lock.tests")] === true; }
