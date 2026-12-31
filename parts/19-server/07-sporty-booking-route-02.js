/* PART of new-worker.js. */
/* LOCKED INPUT sbFetchWithBackoff: owner order, do not change. */
async function sbFetchWithBackoff(upstream, headers, ms, maxRetries, init) {
  const max = maxRetries == null ? 0 : maxRetries;
  let attempt = 0, lastErr = null, timedOut = false;
  const attempts = [];
  const requestInit = init && typeof init === "object" ? init : {};
  const method = String(requestInit.method || "GET").toUpperCase();
  while (attempt <= max) {
    const ctl = new AbortController();
    const requestStartEpochMs = Date.now();
    const timer = setTimeout(function () { try { ctl.abort(); } catch (_e) {} }, ms);
    try {
      const requestUrl = (method === "GET" || method === "HEAD") ? (upstream + (upstream.indexOf("?") >= 0 ? "&" : "?") + "_t=" + sbCacheBuster()) : upstream;
      const opts = Object.assign({}, requestInit, { headers: headers, cf: { cacheTtl: 0 }, signal: ctl.signal });
      const res = await fetch(requestUrl, opts);
      const text = await sbReadText(res, ms);
      const responseEndEpochMs = Date.now();
      const contentType = res.headers.get("content-type") || "";
      attempts.push({ attempt: attempt + 1, requestStartEpochMs: requestStartEpochMs, responseEndEpochMs: responseEndEpochMs, durationMs: responseEndEpochMs - requestStartEpochMs, httpStatus: res.status });
      const result = { res: res, text: text, contentType: contentType, status: res.status, retries: attempt, error: null, timedOut: false,
        upstreamRequestStartEpochMs: attempts[0].requestStartEpochMs, upstreamResponseEndEpochMs: responseEndEpochMs,
        upstreamDurationMs: responseEndEpochMs - attempts[0].requestStartEpochMs, upstreamAttempts: attempts.length, upstreamAttemptDetails: attempts };
      let biz = null;
      try { biz = text ? JSON.parse(text).bizCode : null; } catch (_e) {}
      const rateLimited = res.status === 429 || Number(biz) === 19411 || /rate limit exceeded/i.test(text || "");
      const retryable = !rateLimited && res.status >= 500;
      if (retryable && attempt < max) {
        attempt++;
        await sbSleep(1000);
        continue;
      }
      return result;
    } catch (e) {
      lastErr = String(e && e.message || e);
      timedOut = /abort|timeout/i.test(lastErr);
      const responseEndEpochMs = Date.now();
      attempts.push({ attempt: attempt + 1, requestStartEpochMs: requestStartEpochMs, responseEndEpochMs: responseEndEpochMs, durationMs: responseEndEpochMs - requestStartEpochMs, httpStatus: 0, error: lastErr });
      if (attempt < max) {
        attempt++;
        await sbSleep(1000);
        continue;
      }
      return { res: null, text: "", contentType: null, status: 0, retries: attempt, error: lastErr, timedOut: timedOut,
        upstreamRequestStartEpochMs: attempts[0].requestStartEpochMs, upstreamResponseEndEpochMs: responseEndEpochMs,
        upstreamDurationMs: responseEndEpochMs - attempts[0].requestStartEpochMs, upstreamAttempts: attempts.length, upstreamAttemptDetails: attempts };
    } finally {
      clearTimeout(timer);
    }
  }
  return { res: null, text: "", contentType: null, status: 0, retries: attempt, error: lastErr, timedOut: timedOut,
    upstreamRequestStartEpochMs: attempts.length ? attempts[0].requestStartEpochMs : null,
    upstreamResponseEndEpochMs: attempts.length ? attempts[attempts.length - 1].responseEndEpochMs : null,
    upstreamDurationMs: attempts.length ? attempts[attempts.length - 1].responseEndEpochMs - attempts[0].requestStartEpochMs : null,
    upstreamAttempts: attempts.length, upstreamAttemptDetails: attempts };
}
/* END LOCKED INPUT */

var BB_WORKER_VERSION = "bb-v4.7.0-settle-autoarm";
async function sbCacheStatusRoute(request, url, env) {
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: BB_SPORTY_CORS });
  if (request.method !== "GET") return bbSportyJson({ ok: false, error: "method_not_allowed" }, 405);
  let st;
  try { st = await sbGateCall(env, { op: "state" }); }
  catch (e) { return bbSportyJson({ ok: false, error: "gate_unavailable", detail: String(e && e.message || e), version: BB_WORKER_VERSION }, 503); }
  const remaining = Math.max(0, Number(st.cooldownUntil) - Date.now());
  let entries = 0, truncated = false, entriesError = null;
  try {
    if (env && env.BRAIN_BUCKET) { const l = await histListAll(env.BRAIN_BUCKET, SB_CACHE_PREFIX, { maxPages: 5 }); entries = l.objects.length; truncated = l.truncated; }
  } catch (e) { entries = null; entriesError = String(e && e.message || e); }
  return bbSportyJson({
    ok: true,
    version: BB_WORKER_VERSION,
    cooldownUntil: remaining > 0 ? Date.now() + remaining : 0,
    cooldownRemainingSec: Math.ceil(remaining / 1000),
    entries: entries, truncated: truncated, entriesError: entriesError,
    listFreshMs: SB_LIST_FRESH_MS,
    eventFreshMs: SB_EVENT_FRESH_MS,
    staleMs: SB_STALE_MS,
    gate: st && st.stats ? st.stats : null,
    gateState: st ? { cooldownUntil: st.cooldownUntil, cooldownRemainingMs: st.cooldownRemainingMs, cooldownReason: st.cooldownReason, activeKey: st.activeKey, activeAgeMs: st.activeAgeMs, nextAllowedAt: st.nextAllowedAt, nextAllowedInMs: st.nextAllowedInMs, gapMs: st.gapMs, lastUpstreamStartAt: st.lastUpstreamStartAt, lastUpstreamEndAt: st.lastUpstreamEndAt, lastUpstreamRoute: st.lastUpstreamRoute, lastSincePreviousStartMs: st.lastSincePreviousStartMs, lastSincePreviousResponseEndMs: st.lastSincePreviousResponseEndMs, lastUpstreamTrace: st.lastUpstreamTrace || null, consecutive429: st.consecutive429, okStreak: st.okStreak } : null,
    at: Date.now()
  }, 200, sbCacheHeaders("miss", 0, { "X-Request-Id": sbReqId() }));
}
__name(sbCacheStatusRoute, "sbCacheStatusRoute");
