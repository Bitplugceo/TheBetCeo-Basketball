/* PART of new-worker.js. */
__name(bbSportyBookRoute, "bbSportyBookRoute");
var SB_BOOKING_URL = "https://www.sportybet.com/api/ng/orders/share/";
async function bbSportyBookingRoute(request, url, env) {
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: BB_SPORTY_CORS });
  if (request.method !== "GET") return bbSportyJson({ ok: false, error: "method_not_allowed" }, 405);
  const code = String(url.searchParams.get("code") || "").toUpperCase();
  if (!/^[A-Z0-9]{4,12}$/.test(code)) return bbSportyJson({ bizCode: 50200, error: "bad_code", hint: "code must be 4-12 alphanumeric chars" }, 400);
  const requestId = sbReqId();
  const upstream = SB_BOOKING_URL + encodeURIComponent(code);
  const out = await sbGateFetch(env, "booking:" + code, upstream, SB_UP_TIMEOUT_MS, "book", BB_SPORTY_HEADERS, SB_USER_MAX_WAIT_MS);
  const diag = sbDiag({ route: "/sporty/booking", upstream: upstream, source: out.source || (out.gate === "unavailable" ? "worker_gate" : "sportybet"), upstreamStatus: out.status, upstreamHttpStatus: out.status, appCode: out.appCode, contentType: out.contentType, durationMs: out.upstreamDurationMs, upstreamRequestStartEpochMs: out.upstreamRequestStartEpochMs, upstreamResponseEndEpochMs: out.upstreamResponseEndEpochMs, upstreamDurationMs: out.upstreamDurationMs, upstreamAttempts: out.upstreamAttempts, previousUpstreamRequestStartEpochMs: out.previousUpstreamRequestStartEpochMs, previousUpstreamResponseEndEpochMs: out.previousUpstreamResponseEndEpochMs, previousUpstreamRoute: out.previousUpstreamRoute, sincePreviousStartMs: out.sincePreviousStartMs, sincePreviousResponseEndMs: out.sincePreviousResponseEndMs, upstreamAttemptDetails: out.upstreamAttemptDetails, gateStatus: out.gateStatus || out.gate, gateWaitMs: out.gateWaitMs, gateError: out.gateError, reportError: out.gateError, retryAfterSec: out.retryAfterSec, requestId: requestId, cacheStatus: "miss" });
  if (out.gate === "unavailable") { diag.reason = "gate_unavailable"; return bbSportyJson({ ok: false, error: "gate_unavailable", detail: out.error, requestId: requestId, _diag: diag }, 503); }
  if (out.gate === "cooldown" || out.gate === "busy") { diag.reason = "gate_" + out.gate; return bbSportyJson({ ok: false, error: "rate_limited", reason: out.gate, retryAfter: out.retryAfterSec, requestId: requestId, _diag: diag }, 429, { "Retry-After": String(out.retryAfterSec || 1) }); }
  if (!out.res) { diag.reason = "upstream_fetch_failed"; return bbSportyJson({ bizCode: 50200, error: "upstream_fetch_failed: " + String(out.error || "no_response"), requestId: requestId, _diag: diag }, 502); }
  let data = null;
  try { data = JSON.parse(out.text); } catch (_e) {}
  const isRateLimited = out.status === 429 || (data && Number(data.bizCode) === 19411) || /rate limit exceeded/i.test(out.text || "");
  if (isRateLimited) {
    diag.reason = "rate_limited";
    return bbSportyJson({ ok: false, error: "rate_limited", reason: "upstream_19411", bizCode: data && data.bizCode != null ? Number(data.bizCode) : null, upstreamStatus: out.status, retryAfter: out.retryAfterSec, upstreamBody: String(out.text || "").slice(0, 200), requestId: requestId, _diag: diag }, 429, { "Retry-After": String(out.retryAfterSec || SB_GATE_DEFAULT_COOLDOWN_MS / 1000) });
  }
  if (!out.res.ok || !data) {
    diag.reason = !out.res.ok ? "upstream_http_" + out.status : "invalid_json";
    return bbSportyJson({ bizCode: 50200, error: "upstream " + out.status + ": " + String(out.text || "").slice(0, 300), requestId: requestId, _diag: diag }, 502);
  }
  return bbSportyJson(Object.assign({}, data, { requestId: requestId, _diag: diag }), 200);
}
__name(bbSportyBookingRoute, "bbSportyBookingRoute");

function sbReqId() {
  try { return crypto.randomUUID(); }
  catch (_e) { return "req-" + Date.now() + "-" + Math.random().toString(36).slice(2, 10); }
}
function sbDiag(o) {
  return {
    route: o.route,
    upstream: o.upstream,
    source: o.source == null ? null : o.source,
    upstreamStatus: o.upstreamStatus == null ? null : o.upstreamStatus,
    upstreamHttpStatus: o.upstreamHttpStatus == null ? (o.upstreamStatus == null ? null : o.upstreamStatus) : o.upstreamHttpStatus,
    appCode: o.appCode == null ? (o.upstreamAppCode == null ? null : o.upstreamAppCode) : o.appCode,
    contentType: o.contentType == null ? null : o.contentType,
    durationMs: o.durationMs == null ? null : o.durationMs,
    upstreamRequestStartEpochMs: o.upstreamRequestStartEpochMs == null ? null : o.upstreamRequestStartEpochMs,
    upstreamResponseEndEpochMs: o.upstreamResponseEndEpochMs == null ? null : o.upstreamResponseEndEpochMs,
    upstreamDurationMs: o.upstreamDurationMs == null ? null : o.upstreamDurationMs,
    upstreamAttempts: o.upstreamAttempts == null ? 0 : o.upstreamAttempts,
    previousUpstreamRequestStartEpochMs: o.previousUpstreamRequestStartEpochMs == null ? null : o.previousUpstreamRequestStartEpochMs,
    previousUpstreamResponseEndEpochMs: o.previousUpstreamResponseEndEpochMs == null ? null : o.previousUpstreamResponseEndEpochMs,
    previousUpstreamRoute: o.previousUpstreamRoute == null ? null : o.previousUpstreamRoute,
    sincePreviousStartMs: o.sincePreviousStartMs == null ? null : o.sincePreviousStartMs,
    sincePreviousResponseEndMs: o.sincePreviousResponseEndMs == null ? null : o.sincePreviousResponseEndMs,
    upstreamAttemptDetails: Array.isArray(o.upstreamAttemptDetails) ? o.upstreamAttemptDetails : [],
    gateStatus: o.gateStatus == null ? null : o.gateStatus,
    gateWaitMs: o.gateWaitMs == null ? null : o.gateWaitMs,
    gateError: o.gateError == null ? null : o.gateError,
    reportError: o.reportError == null ? null : o.reportError,
    cacheStatus: o.cacheStatus == null ? (o.cached ? (o.stale ? "stale" : "hit") : null) : o.cacheStatus,
    serverTiming: o.serverTiming == null ? ((o.gateWaitMs != null || o.upstreamDurationMs != null) ? [o.gateWaitMs != null ? "gate;dur=" + Math.max(0, Number(o.gateWaitMs) || 0) : null, o.upstreamDurationMs != null ? "sportybet;dur=" + Math.max(0, Number(o.upstreamDurationMs) || 0) : null].filter(Boolean).join(", ") : null) : o.serverTiming,
    retryAfterSec: o.retryAfterSec == null ? null : o.retryAfterSec,
    retries: o.retries || 0,
    requestId: o.requestId,
    requestTrace: o.requestTrace == null ? null : o.requestTrace,
    reason: o.reason == null ? null : o.reason,
    cached: !!o.cached,
    stale: !!o.stale,
    ageMs: o.ageMs == null ? 0 : o.ageMs,
    staleAgeMs: o.staleAgeMs == null ? null : o.staleAgeMs,
    upstreamBody: o.upstreamBody == null ? null : o.upstreamBody
  };
}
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


var CB_BASE = "https://sports-api.cloudbet.com/pub/v2/odds";
var CB_CACHE_PREFIX = "cloudbet/v1/";
var CB_LIST_FRESH_MS = 5 * 60 * 1000;
var CB_COMP_FRESH_MS = 3 * 60 * 1000;
var CB_EVENT_FRESH_MS = 60 * 1000;
var CB_FX_FRESH_MS = 3 * 60 * 1000;
var CB_STALE_MS = 24 * 60 * 60 * 1000;

/* LOCKED INPUT cbCacheKey: owner order, do not change. */
function cbCacheKey(kind, id) {
  return CB_CACHE_PREFIX + kind + "/" + id + ".json";
}
/* END LOCKED INPUT */
__name(cbCacheKey, "cbCacheKey");
/* LOCKED INPUT cbFetch: owner order, do not change. */
async function cbFetch(env, path, cacheKey, freshMs, staleMs, stop) {
  /* the saved copy, when it is younger than maxMs. A copy with a time in the future has no age and is not used (two server clocks may differ by a minute) */
  const saved = async function (maxMs, stale) {
    const cached = maxMs > 0 ? await sbCacheGet(env, cacheKey) : null, age = cached && cached.at ? Date.now() - cached.at : NaN;
    if (!(age > -6e4 && age < maxMs)) return null;
    let body = null;
    try { body = JSON.parse(cached.text); } catch (_e) {}
    return body && typeof body === "object" ? Object.assign({ body: body, cached: true, ageMs: Math.max(0, age) }, stale ? { stale: true } : null) : null;
  };
  /* "fresh" means at most 15 seconds old, never one more question this instant */
  const fresh = await saved(Math.max(freshMs, 15000), false);
  if (fresh) return fresh;
  const key = env && env.CLOUDBET_API_KEY ? String(env.CLOUDBET_API_KEY).trim() : "";
  if (!key) return (await saved(staleMs, true)) || { error: "missing_cloudbet_key" };
  let res = null, text = "";
  const t0 = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(function () { controller.abort(); }, 20000), ends = function () { controller.abort(); };
  if (stop) { if (stop.aborted) { clearTimeout(timer); return { error: "cloudbet_stopped" }; } stop.addEventListener("abort", ends, { once: true }); }
  try {
    res = await fetch(CB_BASE + path, { headers: { "X-API-Key": key, "accept": "application/json" }, signal: controller.signal });
    text = await sbReadText(res, 20000);
  } catch (e) {
    if (stop && stop.aborted) return { error: "cloudbet_stopped" };
    return (await saved(staleMs, true)) || { error: "cloudbet_fetch_failed", detail: String(e && e.message || e) };
  } finally {
    clearTimeout(timer); if (stop) stop.removeEventListener("abort", ends);
  }
  if (!res.ok) {
    return (await saved(staleMs, true)) || { error: "cloudbet_http_" + res.status, status: res.status, snippet: String(text || "").slice(0, 200) };
  }
  let data = null;
  try { data = JSON.parse(text); } catch (_e) {}
  if (!data || typeof data !== "object" || !Object.keys(data).length) return (await saved(staleMs, true)) || { error: "cloudbet_not_json" };
  if (freshMs > 0 || staleMs > 0) await sbCachePut(env, cacheKey, JSON.stringify(data), false); /* a copy nobody reads is not kept */
  return { body: data, cached: false, ageMs: 0, durationMs: Date.now() - t0, status: res.status };
}
/* END LOCKED INPUT */
__name(cbFetch, "cbFetch");
/* LOCKED INPUT cbParseKv: owner order, do not change. */
function cbParseKv(s) {
  const out = {};
  String(s || "").split("&").forEach(function (kv) {
    const i = kv.indexOf("=");
    if (i > 0) out[kv.slice(0, i)] = kv.slice(i + 1);
  });
  return out;
}
/* END LOCKED INPUT */
__name(cbParseKv, "cbParseKv");
/* the earliest game first, a game without a start last */
function cbByStart(a, b) { const t = function (e) { return e && Number(e.estimateStartTime) > 0 ? Number(e.estimateStartTime) : 9e15; }; return t(a) - t(b); }
/* LOCKED INPUT cbNum: owner order, do not change. */
function cbNum(v) { if (typeof v !== "number" && (typeof v !== "string" || v.trim() === "")) return null; const n = Number(v); return Number.isFinite(n) ? n : null; }
/* END LOCKED INPUT */
__name(cbNum, "cbNum");
var CB_MARKET_MAP = {
  "basketball.moneyline": { sbId: "219", name: "Money Line", group: "ml" },
  "basketball.handicap": { sbId: "223", name: "Handicap", group: "hcp" },
  "basketball.totals": { sbId: "225", name: "Total", group: "total" },
  "basketball.total_period_first_half": { sbId: "68", name: "1st half - total", group: "total" },
  "basketball.total_period_second_half": { sbId: "90", name: "2nd half - total", group: "total" },
  "basketball.2nd_half_total": { sbId: "90", name: "2nd half - total", group: "total" },
  "basketball.team_totals": { sbId: "tt", name: "Team Total", group: "team_total" },
  "basketball.1st_half_team_total": { sbId: "1htt", name: "1st half - team total", group: "team_total" },
  "basketball.quarter_totals": { sbId: "236", name: "Quarter total", group: "quarter_total" }
};
__name(CB_MARKET_MAP, "CB_MARKET_MAP");
