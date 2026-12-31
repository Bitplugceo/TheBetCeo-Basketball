/* PART of new-worker.js. */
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
