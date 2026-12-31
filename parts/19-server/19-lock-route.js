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
