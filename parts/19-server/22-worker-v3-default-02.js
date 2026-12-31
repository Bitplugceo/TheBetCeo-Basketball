/* PART of new-worker.js. */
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
