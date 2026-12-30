/* PART of new-worker.js. */
async function pushRoute(request, url, env, cfg) {
  if (!url.pathname.startsWith("/push-v1/")) return null;
  const H = { "Content-Type": "application/json", "Cache-Control": "no-store", "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*", "Access-Control-Allow-Methods": "GET, POST, OPTIONS" };
  const out = (o, s) => new Response(JSON.stringify(o), { status: s || 200, headers: H });
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: H });
  if (!pushBucket(env)) return out({ ok: false, error: "no_store" }, 503);
  const op = url.pathname.slice("/push-v1/".length);
  let body = {}; if (request.method === "POST") {
    /* the cap is bytes, counted while reading: a body over it is refused without being buffered whole */
    const parts = []; let n = 0, tooLarge = false;
    try { const rd = request.body && request.body.getReader ? request.body.getReader() : null;
      if (rd) { for (;;) { const c = await rd.read(); if (c.done) break; n += c.value.length; if (n > 200000) { tooLarge = true; try { await rd.cancel(); } catch (_c) {} break; } parts.push(c.value); } }
      else { const buf = new Uint8Array(await request.arrayBuffer()); n = buf.length; tooLarge = n > 200000; if (!tooLarge) parts.push(buf); }
    } catch (_e) { return out({ ok: false, error: "bad_json" }, 400); }
    if (tooLarge) return out({ ok: false, error: "too_large" }, 413);
    try { const buf = new Uint8Array(n); let at = 0; for (const p of parts) { buf.set(p, at); at += p.length; } const t = new TextDecoder().decode(buf); body = t ? JSON.parse(t) : {}; } catch (_e) { return out({ ok: false, error: "bad_json" }, 400); }
  }
  let st; try { st = await pushLoad(env); } catch (_e) { return out({ ok: false, error: "store_not_readable" }, 503); }
  if (op === "key") { const v = await pushVapid(env, st); return out({ ok: true, key: v.pub }); }
  if (op === "status") return out({ ok: true, subs: (st.subs || []).length, watch: Object.keys(st.watch || {}).length, sentAt: st.sentAt || 0, watchTickAt: st.watchTickAt || 0, log: (st.log || []).slice(0, 5) });
  if (request.method !== "POST") return out({ ok: false, error: "method_not_allowed" }, 405);
  if (op === "subscribe") {
    const s = body && body.sub; let host = "";
    try { const u = new URL(String(s && s.endpoint || "")); host = u.protocol === "https:" && !u.port && !u.username && !u.password && !u.hash ? u.hostname : ""; /* no other door, name or mark in it */ } catch (_e) { host = ""; }
    if (!PUSH_HOSTS.test(host)) return out({ ok: false, error: "endpoint_not_a_push_service" }, 400); if (String(s.endpoint).length > 4000) return out({ ok: false, error: "endpoint_too_long" }, 400); /* a cut address could never be reached and never be taken off */
    const keys = s.keys || {}; let pk = null, au = null; try { pk = pushUnb64u(keys.p256dh); au = pushUnb64u(keys.auth); if (pk.length !== 65 || au.length !== 16) throw 0; await crypto.subtle.importKey("raw", pk, { name: "ECDH", namedCurve: "P-256" }, false, []); /* a key that is none could never be written to */ } catch (_e) { return out({ ok: false, error: "bad_keys" }, 400); }
    const rec = { endpoint: String(s.endpoint), keys: { p256dh: pushB64u(pk), auth: pushB64u(au) }, at: Date.now(), off: body.settled === false };
    let full = false; await pushVapid(env, st); st = await pushChange(env, (x) => { const others = (x.subs || []).filter((s) => s.endpoint !== rec.endpoint); full = others.length >= PUSH_MAX_SUBS; if (!full) x.subs = [rec].concat(others); });
    if (full) return out({ ok: false, error: "subscriptions_full", max: PUSH_MAX_SUBS }, 409);
    return out({ ok: true, subs: st.subs.length });
  }
  if (op === "unsubscribe") { const e = String(body && body.endpoint || ""); st = await pushChange(env, (y) => { y.subs = (y.subs || []).filter((x) => x.endpoint !== e); }); return out({ ok: true, subs: st.subs.length }); }
  if (op === "test") { const r = await pushSendAll(env, st, cfg, { title: cfg.name, body: "Notifications are working, even with the app closed.", tag: cfg.engine + "-test" }); return out(Object.assign({ ok: r.sent > 0 }, r)); }
  if (op === "watch") {
    if (!cfg.watch) return out({ ok: false, error: "settled_on_worker" }, 400);
    if (!Array.isArray(body && body.picks)) return out({ ok: false, error: "picks_not_a_list" }, 400);
    let next = {};
    await pushChange(env, (y) => { const old = y.watch || {}, done = y.done || {}; next = {};
    Object.keys(done).forEach((k) => { if (Date.now() - done[k] > 4 * 864e5) delete done[k]; });
    (Array.isArray(body && body.picks) ? body.picks : []).slice(0, PUSH_MAX_WATCH).forEach((p) => { const w = pushCleanWatch(p); if (w && !done[w.k]) next[w.k] = Object.assign(w, old[w.k] && old[w.k].ev === w.ev ? { chk: old[w.k].chk || 0, late: old[w.k].late || 0 } : {}); });
    y.watch = next; });
    return out({ ok: true, watch: Object.keys(next).length });
  }
  return out({ ok: false, error: "not_found" }, 404);
}
const BB_PUSH_CFG = { engine: "bb", name: "Basketball", subject: "https://bitplugceo.github.io/TheBetCeo-Basketball/", watch: true, endAfterMs: 2.25 * 3600e3 };
