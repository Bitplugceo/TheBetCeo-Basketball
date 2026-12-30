/* PART of new-worker.js. */
var worker_v3_default = {
  async scheduled(controller, env, ctx) {
    try { await sbGateCall(env, { op: "ensurealarm" }); } catch (_e) {}
    let page = null;
    try {
      const menu = await bbMenuTick(env, Date.now(), function (u, h) { return sbGateFetch(env, "menu", u, 25000, "list", h, 60000); }).catch(function (e) { console.log("menu", String(e && e.message || e)); return false; });
      const r = menu ? null : await bbSnapshotCron(env, function (p) { page = p; });
      if (r && r.job) { try { const m = (await bbReadJson(env.BRAIN_BUCKET, BBS.BBS_PREFIX + "meta.json")) || {}; m.lastCron = Object.assign({ at: Date.now() }, r); await env.BRAIN_BUCKET.put(BBS.BBS_PREFIX + "meta.json", JSON.stringify(m)); } catch (_m) {} }
    } catch (_s) {}
    try { const _pw = await pushWatchTick(env, BB_PUSH_CFG); if (_pw && _pw.read) console.log("push watch", JSON.stringify(_pw)); } catch (_pwE) {}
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

/* LOCKED NOTE #35: chosen by the owner, see LOCKED-NOTES.md. */
        /* the helper is only a quick store in front of the stats site: when it is down, this server reads that address itself, further below */
        const _own = request.method === "GET" && url.pathname === "/bb/c" && url.searchParams.get("url");
        if (_own && (upstream.status >= 500 || upstream.status === 404)) throw new Error("helper down");
        const newHeaders = new Headers(upstream.headers);
        newHeaders.set("Access-Control-Allow-Origin", "*");

        return new Response(upstream.body, {
          status: upstream.status,
          headers: newHeaders
        });
      } catch (err) {
        if (!(request.method === "GET" && url.pathname === "/bb/c" && url.searchParams.get("url"))) return jsonResponse({ ok: false, error: "bb_engine_unreachable" }, 502);
      }
    }
    if (url.pathname === "/sporty/prices") return await bbExtraPrices(request, url, env).catch(function () { return bbSportyJson({ ok: false, error: "prices_unavailable" }, 503, BB_SPORTY_CORS); });
    if (url.pathname === "/sporty/list" || url.pathname === "/sporty/event" || url.pathname === "/sporty/events" || url.pathname === "/sporty/book" || url.pathname === "/sporty/booking" || url.pathname === "/sporty/cache-status" || url.pathname === "/sporty/snapshot-status" || url.pathname === "/sporty/realid") {
      const _sporty = await bbSportyRoute(request, url, env, ctx);
      if (_sporty)
        return _sporty;
    }
    if (url.pathname === "/maintenance/v1")
      return await bbMaintRoute(request, env);
    if (url.pathname === "/inventory/v1")
      return await bbInventoryRoute(request, env);
    if (url.pathname === "/diag" && request.method === "GET") {
      const out = { ok: true, at: Date.now(), worker: BB_WORKER_VERSION };
      const listP = env.BRAIN_BUCKET && env.BRAIN_BUCKET.list ? env.BRAIN_BUCKET.list({ prefix: SB_CACHE_PREFIX, limit: 1000 }).then(function (l) { return { entries: ((l && l.objects) || []).length, more: !!(l && l.truncated) }; }).catch(function (e) { return { error: String(e && e.message || e) }; }) : Promise.resolve({ error: "no_bucket" });
      try {
        const g = await sbGateCall(env, { op: "diag" });
        out.cooldown = { remainingSec: Math.ceil(Math.max(0, Number(g.cooldownRemainingMs) || 0) / 1e3), until: g.cooldownUntil || 0, reason: g.cooldownReason || null };
        out.gateState = { activeKey: g.activeKey, activeAgeMs: g.activeAgeMs, nextAllowedAt: g.nextAllowedAt, nextAllowedInMs: g.nextAllowedInMs, gapMs: g.gapMs, eventNextAllowedAt: g.eventNextAllowedAt || 0, lastUpstreamStartAt: g.lastUpstreamStartAt, lastUpstreamEndAt: g.lastUpstreamEndAt, lastUpstreamRoute: g.lastUpstreamRoute, lastSincePreviousStartMs: g.lastSincePreviousStartMs, lastSincePreviousResponseEndMs: g.lastSincePreviousResponseEndMs, lastUpstreamTrace: g.lastUpstreamTrace || null, consecutive429: g.consecutive429, okStreak: g.okStreak };
        out.gate = g.stats || null;
        out.repair = g.repair || null;
        out.settle = g.settle || null;
      } catch (e) { out.cooldown = { error: String(e && e.message || e) }; out.gateState = { error: String(e && e.message || e) }; out.gate = { error: String(e && e.message || e) }; out.repair = { error: String(e && e.message || e) }; }
      try { out.cache = await listP; } catch (e) { out.cache = { error: String(e && e.message || e) }; }
      try { out.upstream = { active: sbUpstreamActive, queued: sbUpstreamQueue.length, inflight: sbInflight.size }; } catch (e) {}
      return jsonResponse(out, 200, { "Cache-Control": "no-store" });
    }
    if (url.pathname === "/sporty/live") {
      if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: Object.assign({ "Access-Control-Max-Age": "86400" }, LIVE_CORS, LIVE_NO_STORE) });
      return liveJson({ ok: false, error: "disabled", reason: "live scores come from Sportradar; SportyBet is read only for the line snapshot", games: [] }, 410);
    }
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS_HEADERS }); /* an answer without a text may not be given one, not even an empty one */
    }
    if (url.pathname.startsWith("/cloud-sync/v3/")) {
      const userKey = sanitizeTrackerUser(request.headers.get("X-Engine-User")) || sanitizeTrackerUser(url.searchParams.get("user"));
      if (!userKey)
        return tk3Err(400, "missing_user");
      const _frozenTk3 = await bbMaintGate(env, "tracker_sync");
      if (_frozenTk3) return _frozenTk3;
      const sub = url.pathname.slice("/cloud-sync/v3/".length);
      if (request.method === "GET")
        return tk3HandleGet(env, userKey, sub, url);
      if (request.method === "POST" && sub === "delta")
        return tk3HandleDelta(request, env, userKey);
      return tk3Err(405, "method_not_allowed");
    }
    if (url.pathname === "/budget/v1/automation")
      return await bbAutomationBudgetRoute(request, env);
    if (url.pathname === "/usage/v1")
      return await bbUsageRoute(env, function (o, st) { return jsonResponse(o, st || 200, { "Cache-Control": "no-store" }); });
    if (url.pathname === "/evidence/v1/base" || url.pathname === "/evidence/v1/pack")
      return await bbEvidenceBaseRoute(request, env, url);
    if (url.pathname === "/evidence/v1/ratings")
      return await bbRatingsRoute(request, env);
    if (url.pathname === "/evidence/v1/report" || url.pathname === "/evidence/v1/promotions")
      return await bbEvidenceRoute(request, env, url);
    if (url.pathname.startsWith("/learn-sync/v1/")) {
      if (!env || !env.BRAIN_BUCKET)
        return learnJson({ ok: false, v: 1, error: "no_bucket" }, 503);
      const userKey = sanitizeTrackerUser(request.headers.get("X-Engine-User")) || sanitizeTrackerUser(url.searchParams.get("user"));
      if (!userKey)
        return learnJson({ ok: false, v: 1, error: "missing_user" }, 400);
      const _mLearn = await bbMaintRead(env);
      if (_mLearn.state !== "disabled") return learnJson(Object.assign({ v: 1 }, bbMaintBlockedPayload("learn_sync", _mLearn.state)), 503);
      try {
        const nowArm = Date.now();
        if (!globalThis.__bbSettleAutoArmAt || nowArm - globalThis.__bbSettleAutoArmAt > 60000) {
          globalThis.__bbSettleAutoArmAt = nowArm;
          await sbGateCall(env, { op: "ensurealarm" });
        }
      } catch (_armE) {}
      const sub = url.pathname.slice("/learn-sync/v1/".length);
      if (request.method === "GET")
        return await learnHandleGet(env, userKey, sub, url);
      if (request.method === "POST")
        return await learnHandlePost(request, env, userKey, sub);
      return learnJson({ ok: false, v: 1, error: "method_not_allowed" }, 405);
    }
    if (url.pathname.startsWith("/lock/v1/"))
      return await bbLockRoute(request, env, url);
    if (url.pathname === "/purge/v1")
      return await bbPurgeV1Route(request, env);
    if (url.pathname.startsWith("/hist-sync/v1/")) {
      if (!env || !env.BRAIN_BUCKET)
        return histJson({ ok: false, v: 1, error: "no_bucket" }, 503);
      const userKey = sanitizeTrackerUser(request.headers.get("X-Engine-User")) || sanitizeTrackerUser(url.searchParams.get("user"));
      if (!userKey)
        return histJson({ ok: false, v: 1, error: "missing_user" }, 400);
      const _mHist = await bbMaintRead(env);
      if (_mHist.state !== "disabled") return histJson(Object.assign({ v: 1 }, bbMaintBlockedPayload("hist_sync", _mHist.state)), 503);
      const sub = url.pathname.slice("/hist-sync/v1/".length);
      if ((request.method === "POST" || request.method === "PUT") && sub.indexOf("records/") === 0) {
        const recKind = sub.slice("records/".length);
        if (recKind.indexOf("/") === -1) return await histHandleRecordPut(request, env, userKey, recKind);
        return histJson({ ok: false, v: 1, error: "bad_kind" }, 400);
      }
      if (request.method === "GET" && sub.indexOf("records/") === 0) {
        const recParts = sub.slice("records/".length).split("/");
        if (recParts.length === 1) return await histHandleRecordList(env, userKey, recParts[0], url.searchParams);
        if (recParts.length === 2) return await histHandleRecordGet(env, userKey, recParts[0], recParts[1]);
        return histJson({ ok: false, v: 1, error: "bad_kind" }, 400);
      }
      if ((request.method === "POST" || request.method === "PUT") && HIST_KINDS.indexOf(sub) !== -1)
        return await histHandlePut(request, env, userKey, sub);
      if ((request.method === "POST" || request.method === "PUT") && sub === "ledger-chunk")
        return await histHandleChunkPut(request, env, userKey);
      if (request.method === "POST" && sub === "picks-ingest")
        return await histHandleIngest(request, env, userKey);
      if (request.method === "GET" && sub === "ledger-chunk")
        return await histHandleChunkGet(env, userKey, url.searchParams);
      if (request.method === "GET")
        return await histHandleGet(env, userKey, sub);
      return histJson({ ok: false, v: 1, error: "method_not_allowed" }, 405);
    }
    if (url.pathname === "/cloud-sync") {
      const userKey = sanitizeTrackerUser(request.headers.get("X-Engine-User")) || sanitizeTrackerUser(url.searchParams.get("user"));
      if (!userKey) {
        return jsonResponse(
          { ok: false, error: "Missing or invalid X-Engine-User header" },
          400,
          TRACKER_NO_STORE_HEADERS
        );
      }
      const _frozenTk3Legacy = await bbMaintGate(env, "tracker_sync_legacy");
      if (_frozenTk3Legacy) return _frozenTk3Legacy;
      if (request.method === "GET") {
        return tk3LegacyGet(env, userKey);
      }
      if (request.method === "POST") {
        const _m = await r2KvAdapter(env.BRAIN_BUCKET, "kv/").get(tk3Key(userKey, "m"), { type: "stream" });
        if (_m) {
          try {
            await _m.cancel();
          } catch (_) {
          }
          return jsonResponse({ ok: false, error: "tracker_upgraded_v3", detail: "This app version is out of date. Reload the latest app to sync." }, 409, TRACKER_NO_STORE_HEADERS);
        }
        let body;
        try {
          body = await request.json();
        } catch {
          return jsonResponse({ ok: false, error: "Invalid JSON body" }, 400, TRACKER_NO_STORE_HEADERS);
        }
        let state;
        try {
          state = await writeTrackerState(env, userKey, body);
        } catch (_eW) {
          if (String(_eW && _eW.message || _eW) === "tk3_write_conflict")
            return jsonResponse({ ok: false, error: "tk3_write_conflict", retryable: true }, 503, TRACKER_NO_STORE_HEADERS);
          throw _eW;
        }
        return jsonResponse({ ok: true, state }, 200, TRACKER_NO_STORE_HEADERS);
      }
      return jsonResponse({ ok: false, error: "Method not allowed" }, 405, TRACKER_NO_STORE_HEADERS);
    }
    const target = url.searchParams.get("url");
    if (!target) {
      return textResponse("Missing url param", 400);
    }
    if (request.method !== "GET" || (url.pathname !== "/" && url.pathname !== "/bb/c")) return textResponse("not found", 404);
    const proxyConfig = getAllowedProxyConfig(target);
    if (!proxyConfig) {
      return textResponse("Blocked target host", 403);
    }
    try {
      const _ck = sbSrGetCacheKey(target);
      if (_ck) {
        try {
          const _c = await env.BRAIN_BUCKET.get(_ck.key);
          if (_c) {
            const _age = Date.now() - (Number(_c.customMetadata && _c.customMetadata.at) || 0);
            if (_age >= 0 && _age < _ck.ttl) {
              return new Response(await _c.text(), { status: 200, headers: { ...CORS_HEADERS, "Content-Type": (_c.customMetadata && _c.customMetadata.ct) || "application/json; charset=utf-8", "X-Sr-Cache": "hit", "X-Sr-Cache-Age": String(Math.round(_age / 1000)) } });
            }
          }
        } catch (_e) {}
      }
      const kbl = /api\.kbl\.or\.kr/i.test(target);
      const upstream = await fetch(target, {
        signal: AbortSignal.timeout(10000),
        method: "GET",
        headers: {
          "User-Agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
          Accept: "application/json, text/plain, */*",
          "Accept-Language": "en-US,en;q=0.9",
          "Cache-Control": "no-cache",
          Origin: proxyConfig.origin,
          Referer: proxyConfig.referer,
          "x-requested-with": "XMLHttpRequest",
          Cookie: proxyConfig.cookie,
          ...kbl ? { Channel: "WEB", TeamCode: "XX", lang: "ko", "X-Requested-With": "XMLHttpRequest" } : {}
        }
      });
      const data = await upstream.text();
      const contentType = upstream.headers.get("content-type") || "application/json; charset=utf-8";
      if (_ck && upstream.status === 200 && !/"event"\s*:\s*"exception"/.test(data)) {
              let good = false; try { good = Array.isArray(JSON.parse(data).doc); } catch (_e) {}
              if (good) try { await env.BRAIN_BUCKET.put(_ck.key, data, { customMetadata: { at: String(Date.now()), ct: contentType } }); } catch (_e) {}
      }
      return new Response(data, {
        status: upstream.status,
        headers: {
          ...CORS_HEADERS,
          "Content-Type": contentType,
          "X-Sr-Cache": _ck ? "miss" : "bypass"
        }
      });
    } catch (err) {
      return textResponse(String(err?.message || "Proxy fetch failed"), 500);
    }
  }
};
export {
  worker_v3_default as default
};

/* Design: The page is also served by this worker, so the Home Screen app updates without a VPN. */
const APP_MIRROR_ORIGIN = "https://bitplugceo.github.io";
const APP_MIRROR_TYPES = { html: "text/html; charset=utf-8", js: "text/javascript; charset=utf-8", json: "application/json", webmanifest: "application/manifest+json", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", svg: "image/svg+xml", css: "text/css; charset=utf-8" };
