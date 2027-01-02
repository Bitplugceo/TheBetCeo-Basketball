/* PART of new-worker.js. */
var worker_v3_default = {
  async scheduled(controller, env, ctx) {
    /* settlement push first: slow menu/snapshot/books must never starve offline notifications */
    try { const _pw = await pushWatchTick(env, BB_PUSH_CFG); if (_pw && _pw.read) console.log("push watch", JSON.stringify(_pw)); } catch (_pwE) {}
    try { await sbGateCall(env, { op: "ensurealarm" }); } catch (_e) {}
    let page = null;
    try {
      const menu = await bbMenuTick(env, Date.now(), function (u, h) { return sbGateFetch(env, "menu", u, 25000, "list", h, 60000); }).catch(function (e) { console.log("menu", String(e && e.message || e)); return false; });
      const r = menu ? null : await bbSnapshotCron(env, function (p) { page = p; });
      if (r && r.job) { try { const m = (await bbReadJson(env.BRAIN_BUCKET, BBS.BBS_PREFIX + "meta.json")) || {}; m.lastCron = Object.assign({ at: Date.now() }, r); await env.BRAIN_BUCKET.put(BBS.BBS_PREFIX + "meta.json", JSON.stringify(m)); } catch (_m) {} }
    } catch (_s) {}
    /* Design: Lines and final scores are recorded last, so nothing else ever waits for it. */
    try {
      const _lh = await lhTick(env, { page: page, scores: bbDayScores }, Date.now());
      if (_lh && !_lh.ok) console.log("line history", JSON.stringify(_lh));
    } catch (_lhE) { console.log("line history", String(_lhE && _lhE.message || _lhE)); }
    /* Design: Bangbet and Superbet come after everything else: a slow one makes nothing wait. What they answered goes into the line history. */
    const _seen = [];
    try { await BOOKS.booksTick(env, { fetch: function (u, o) { return fetch(u, Object.assign({ signal: AbortSignal.timeout(12000) }, o)); }, kept: function (k, g) { _seen.push([k, g]); } }, Date.now()); } catch (_bk) { console.log("bookmakers", String(_bk && _bk.message || _bk)); }
    try { await lhBooks(env, _seen, Date.now()); } catch (_lb) { console.log("line history", String(_lb && _lb.message || _lb)); }
  },
  async fetch(request, env, ctx) {
    { const _mu = new URL(request.url); if (_mu.pathname.startsWith("/app-mirror/")) return await appMirrorRoute(request, _mu, "/TheBetCeo-Basketball/"); }
    try {
      return bbOwnPagesOnly(request, await worker_v3_default._fetchInner(request, env, ctx));
    } catch (e) {
      return bbOwnPagesOnly(request, new Response(JSON.stringify({ ok: false, error: "worker_exception", detail: String(e && e.message || e).slice(0, 200) }), {
        status: 500,
        headers: Object.assign({ "Content-Type": "application/json" }, CORS_HEADERS, { "Cache-Control": "no-store" })
      }));
    }
  },
  async _fetchInner(request, env, ctx) {
    const url = new URL(request.url);
    const _lk = url.searchParams.get("lk");
    if (_lk !== null) {
      url.searchParams.delete("lk");
      request = new Request(url.toString(), request);
    }
    { const _rn = await pushRenew(request, url, env); if (_rn) return _rn; } /* a phone with a new address: tells it with the app closed, proves itself with its old one */
    const _gate = await bbLockGate(request, env, url, _lk);
    if (_gate) return _gate;
    { const _pr = await pushRoute(request, url, env, BB_PUSH_CFG); if (_pr) return _pr; }
    if (url.pathname.startsWith("/bb/")) {
      if (request.method === "OPTIONS") {
        return new Response(null, {
          status: 204,
          headers: {
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
            "Access-Control-Allow-Headers": "Content-Type, Accept, X-Engine-User, X-Engine-Proxy-Token",
            "Access-Control-Max-Age": "86400"
          }
        });
      }

      const targetUrl = "https://bb-engine.ridwantunde636.workers.dev" + url.pathname + (url.search ? "?" + url.search.slice(1) : "");

      try {
        const headers = new Headers(request.headers);
        headers.delete("host");

        const upstream = await bbFetch(env, targetUrl, {
          method: request.method,
          headers: headers,
          body: ["GET", "HEAD"].includes(request.method) ? undefined : await request.arrayBuffer(),
          redirect: "follow"
        });

