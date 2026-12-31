/* PART of new-worker.js. */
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
