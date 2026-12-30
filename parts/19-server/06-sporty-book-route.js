/* PART of new-worker.js. */
__name(sbGateFetch, "sbGateFetch");


function sbRetryAfterSecs(out) {
  let ra = null;
  try { ra = sbParseRetryAfter(out && out.res && out.res.headers ? out.res.headers.get("retry-after") : null); } catch (_e) { ra = null; }
  if (ra == null) {
    try {
      const j = out && out.text ? JSON.parse(out.text) : null;
      const v = j && (j.retryAfter != null ? j.retryAfter : j.retry_after);
      if (v != null) { const n = Number(v); if (isFinite(n) && n > 0) ra = n * 1000; }
    } catch (_e) {}
  }
  return ra == null ? SB_GATE_DEFAULT_COOLDOWN_MS / 1000 : Math.min(SB_GATE_MAX_COOLDOWN_MS / 1000, Math.max(1, Math.round(ra / 1000)));
}
__name(sbRetryAfterSecs, "sbRetryAfterSecs");

var sbUpstreamActive = 0;
var sbUpstreamQueue = [];

function sbSleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
__name(sbSleep, "sbSleep");
/* LOCKED INPUT sbParseUpstream: owner order, do not change. */
function sbParseUpstream(out) {
  let data = null, parseErr = null;
  try { data = out && out.text ? JSON.parse(out.text) : null; } catch (e) { parseErr = String(e && e.message || e); }
  data = sbNormalizeEnvelope(data);
  const biz = data && data.bizCode != null ? Number(data.bizCode) : null;
  const rateLimited = !!out && (out.status === 429 || biz === 19411 || /rate limit exceeded/i.test(out.text || ""));
  return { data: data, biz: biz, rateLimited: rateLimited, parseErr: parseErr };
}
/* END LOCKED INPUT */
function sbNormalizeEnvelope(d) {
  if (d && typeof d === "object" && !Array.isArray(d) && d.bizCode == null && d.ok === true && d.data != null) return d.data;
  return d;
}
__name(sbNormalizeEnvelope, "sbNormalizeEnvelope");


var BB_SPORTY_BASE = "https://www.sportybet.com/api/ng/factsCenter/";
function sbCacheBuster() { return Math.floor(Date.now() / 60000); }
var BB_SPORTY_HEADERS = {
  "User-Agent": "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0.0.0 Mobile Safari/537.36",
  "Accept": "application/json, text/plain, */*",
  "Accept-Language": "en-NG,en;q=0.9",
  "Referer": "https://www.sportybet.com/ng/sport/basketball",
  "Origin": "https://www.sportybet.com",
  "clientid": "web",
  "operid": "2",
  "platform": "web",
  "Sec-Fetch-Site": "same-origin",
  "Sec-Fetch-Mode": "cors",
  "Sec-Fetch-Dest": "empty"
};
var BB_TENNIS_READ_HEADERS = {
  "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36",
  "Accept": "application/json",
  "Referer": "https://www.sportybet.com/ng/",
  "clientid": "web",
  "operid": "2",
  "platform": "web"
};
var BB_SPORTY_CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Accept, X-Engine-Call-Site",
  "Access-Control-Max-Age": "86400",
  "Access-Control-Expose-Headers": "X-Sporty-Upstream, X-Sporty-Upstream-Reason, X-Sporty-Upstream-Status, X-Sporty-Upstream-Request-Start, X-Sporty-Upstream-Response-End, X-Sporty-Upstream-Duration, X-Sporty-Upstream-Attempts, X-Sporty-Since-Previous-Start-Ms, X-Sporty-Since-Previous-Response-End-Ms, X-Sporty-Biz-Code, X-Sporty-Gate-Status, X-Sporty-Gate-Wait-Ms, X-Sporty-Cache, X-Request-Id, Server-Timing"
};
var SB_UP_TIMEOUT_MS = 8e3;
var SB_BOOK_TIMEOUT_MS = 1e4;

var SB_LIST_FRESH_MS = 9e5;
var SB_EVENT_FRESH_MS = 6e5;
var SB_STALE_MS = 216e5;
var SB_CACHE_PREFIX = "sporty/v1/";
var sbInflight = new Map();

async function sbReadText(res, ms) {
  let timer = null;
  const guard = new Promise(function(_res, rej) {
    timer = setTimeout(function() {
      rej(new Error("body_read_timeout"));
    }, ms);
  });
  try {
    return await Promise.race([res.text(), guard]);
  } finally {
    if (timer)
      clearTimeout(timer);
  }
}
__name(sbReadText, "sbReadText");

/* a read that breaks off is tried again and then is an error: it is never an empty file, which the next save would write over the real one */
async function bbReadJson(B, key) {
  for (let i = 0; ; i++) {
    try { const o = await B.get(key), text = o ? await o.text() : ""; return text ? JSON.parse(text) : null; }
    catch (e) { if (i >= 2) throw e; }
  }
}
async function sbCacheGet(env, key) {
  if (!env || !env.BRAIN_BUCKET)
    return null;
  try {
    const o = await env.BRAIN_BUCKET.get(key);
    if (!o)
      return null;
    const text = await o.text();
    const at = Number(o.customMetadata && o.customMetadata.at || 0) || 0;
    const live = String(o.customMetadata && o.customMetadata.live || "0") === "1";
    return { text, at, live };
  } catch (_e) {
    return null;
  }
}
__name(sbCacheGet, "sbCacheGet");
async function sbCachePut(env, key, text, live) {
  if (!env || !env.BRAIN_BUCKET)
    return "no-env";
  try {
    await env.BRAIN_BUCKET.put(key, text, {
      httpMetadata: { contentType: "application/json; charset=utf-8" },
      customMetadata: { at: String(Date.now()), live: live ? "1" : "0" }
    });
    return "written";
  } catch (_e) {
    return "write-failed";
  }
}
__name(sbCachePut, "sbCachePut");
function sbCacheHeaders(state, ageMs, extra) {
  const h = {
    "X-Sporty-Cache": state,
    "X-BB-Cache": state === "hit" ? "HIT" : "MISS",
    "X-Sporty-Cache-Age": String(Math.max(0, Math.round((ageMs || 0) / 1e3))),
    "X-Cache": state === "hit" ? "HIT" : state === "stale" ? "STALE" : "MISS",
    "X-Cache-Age": String(Math.max(0, Math.round((ageMs || 0) / 1e3)))
  };
  if (state === "stale")
    h["X-Sporty-Stale"] = "1";
  return Object.assign(h, extra || {});
}
__name(sbCacheHeaders, "sbCacheHeaders");
function sbTimingHeaders(diag) {
  const d = diag || {};
  const h = {};
  const source = d.source || (d.cached ? "cache" : (d.gateStatus ? "worker_gate" : "sportybet"));
  h["X-Sporty-Upstream"] = String(source);
  if (d.reason != null) h["X-Sporty-Upstream-Reason"] = String(d.reason);
  if (d.upstreamHttpStatus != null || d.upstreamStatus != null) h["X-Sporty-Upstream-Status"] = String(d.upstreamHttpStatus != null ? d.upstreamHttpStatus : d.upstreamStatus);
  if (d.upstreamRequestStartEpochMs != null) h["X-Sporty-Upstream-Request-Start"] = String(d.upstreamRequestStartEpochMs);
  if (d.upstreamResponseEndEpochMs != null) h["X-Sporty-Upstream-Response-End"] = String(d.upstreamResponseEndEpochMs);
  if (d.upstreamDurationMs != null) h["X-Sporty-Upstream-Duration"] = String(d.upstreamDurationMs);
  if (d.upstreamAttempts != null) h["X-Sporty-Upstream-Attempts"] = String(d.upstreamAttempts);
  if (d.sincePreviousStartMs != null) h["X-Sporty-Since-Previous-Start-Ms"] = String(d.sincePreviousStartMs);
  if (d.sincePreviousResponseEndMs != null) h["X-Sporty-Since-Previous-Response-End-Ms"] = String(d.sincePreviousResponseEndMs);
  if (d.appCode != null) h["X-Sporty-Biz-Code"] = String(d.appCode);
  if (d.gateStatus != null) h["X-Sporty-Gate-Status"] = String(d.gateStatus);
  if (d.gateWaitMs != null) h["X-Sporty-Gate-Wait-Ms"] = String(d.gateWaitMs);
  if (d.cacheStatus != null) h["X-Sporty-Cache"] = String(d.cacheStatus);
  if (d.requestId) h["X-Request-Id"] = String(d.requestId);
  const timing = [];
  if (d.gateWaitMs != null && Number.isFinite(Number(d.gateWaitMs))) timing.push("gate;dur=" + Math.max(0, Number(d.gateWaitMs)));
  if (d.upstreamDurationMs != null && Number.isFinite(Number(d.upstreamDurationMs))) timing.push("sportybet;dur=" + Math.max(0, Number(d.upstreamDurationMs)));
  if (timing.length) h["Server-Timing"] = timing.join(", ");
  return h;
}
__name(sbTimingHeaders, "sbTimingHeaders");
function bbSportyJson(obj, status, extra) {
  const diagHeaders = obj && obj._diag ? sbTimingHeaders(obj._diag) : {};
  return new Response(JSON.stringify(obj), { status, headers: Object.assign({ "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }, BB_SPORTY_CORS, diagHeaders, extra || {}) });
}
__name(bbSportyJson, "bbSportyJson");
var SB_BOOK_URL = "https://www.sportybet.com/api/ng/orders/share";
var SB_BOOK_HEADERS = {
  "Content-Type": "application/json",
  "Accept": "application/json",
  "clientid": "web",
  "operid": "2",
  "platform": "web",
  "User-Agent": "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0.0.0 Mobile Safari/537.36"
};
function bbBookJson(obj, status, extra) {
  const diagHeaders = obj && obj._diag ? sbTimingHeaders(obj._diag) : {};
  return new Response(JSON.stringify(obj), { status, headers: Object.assign({
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Accept",
    "Access-Control-Expose-Headers": "X-Sporty-Upstream, X-Sporty-Upstream-Reason, X-Sporty-Upstream-Status, X-Sporty-Upstream-Request-Start, X-Sporty-Upstream-Response-End, X-Sporty-Upstream-Duration, X-Sporty-Upstream-Attempts, X-Sporty-Since-Previous-Start-Ms, X-Sporty-Since-Previous-Response-End-Ms, X-Sporty-Biz-Code, X-Sporty-Gate-Status, X-Sporty-Gate-Wait-Ms, X-Sporty-Cache, X-Request-Id, Server-Timing"
  }, diagHeaders, extra || {}) });
}
__name(bbBookJson, "bbBookJson");
function bbBookReason(bizCode, message) {
  const m = String(message || "").toLowerCase();
  if (bizCode === 1e4)
    return "ok";
  if (bizCode === 19411 || /too many (requests|attempts)|rate.?limit|too frequent|slow down/.test(m)) /* before the word "limit" of a stake */
    return "rate_limited";
  if (/login|auth|token|session/.test(m)) /* first: "invalid token" is no wrong selection */
    return "auth_required";
  if (/\bevent\b.*\bend(s|ed)?\b|finished|result/.test(m))
    return "event_finished";
  if (/odds|price|change/.test(m))
    return "odds_changed";
  if (/suspend|closed|not open|inactive/.test(m))
    return "market_suspended";
  if (/stake|amount|limit|maximum|minimum/.test(m))
    return "stake_limit";
  if (/not exist|invalid|not found|unknown/.test(m))
    return "selection_not_found";
  return "upstream_rejected";
}
__name(bbBookReason, "bbBookReason");
var MAX_BOOK_SELECTIONS = 50;
function bbBookField(v, max) { const s = typeof v === "string" ? v.trim() : typeof v === "number" && Number.isFinite(v) ? String(v) : ""; return s.length <= max && /^[\w:.=|&+\-]*$/.test(s) ? s : ""; }
async function bbSportyBookRoute(request, env) {
  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: {
      "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Accept",
      "Access-Control-Expose-Headers": "X-Sporty-Upstream, X-Sporty-Upstream-Reason, X-Sporty-Upstream-Status, X-Sporty-Upstream-Request-Start, X-Sporty-Upstream-Response-End, X-Sporty-Upstream-Duration, X-Sporty-Upstream-Attempts, X-Sporty-Since-Previous-Start-Ms, X-Sporty-Since-Previous-Response-End-Ms, X-Sporty-Biz-Code, X-Sporty-Gate-Status, X-Sporty-Gate-Wait-Ms, X-Sporty-Cache, X-Request-Id, Server-Timing"
    } });
  }
  if (request.method !== "POST") return bbBookJson({ error: "method_not_allowed" }, 405);
  if (Number(request.headers.get("Content-Length") || 0) > 65536) return bbBookJson({ error: "body_too_large" }, 413);
  let body;
  try { const t = await request.text(); if (t.length > 65536) return bbBookJson({ error: "body_too_large" }, 413); body = JSON.parse(t); } catch (_e) { return bbBookJson({ error: "invalid_json" }, 400); }
  if (!body || typeof body !== "object" || !Array.isArray(body.selections)) return bbBookJson({ error: "missing_selections" }, 400);
  const sels = body.selections;
  if (sels.length < 1 || sels.length > MAX_BOOK_SELECTIONS) return bbBookJson({ error: "selections_must_be_1_to_" + MAX_BOOK_SELECTIONS }, 400);
  const cleaned = [];
  for (let i = 0; i < sels.length; i++) {
    const s = sels[i];
    if (!s || typeof s !== "object") return bbBookJson({ error: "invalid_selection_at_index_" + i }, 400);
    let eventId = bbBookField(s.eventId, 60);
    const marketId = bbBookField(s.marketId, 40);
    const outcomeId = bbBookField(s.outcomeId, 80);
    const specifier = bbBookField(s.specifier, 200);
    if (s.specifier != null && String(s.specifier).trim() !== specifier) return bbBookJson({ error: "selection_" + i + "_bad_specifier" }, 400);
    if (!eventId || !marketId || !outcomeId) return bbBookJson({ error: "selection_" + i + "_missing_required_field" }, 400);
    if (/^\d+$/.test(eventId)) eventId = "sr:match:" + eventId;
    const sel = { eventId, marketId, outcomeId, specifier };
    if (s.productId != null && String(s.productId) !== "") { const pid = bbBookField(s.productId, 40); if (!pid || String(s.productId).trim() !== pid) return bbBookJson({ error: "selection_" + i + "_bad_product" }, 400); sel.productId = pid; }
    cleaned.push(sel);
  }
  const requestId = sbReqId();
  const payload = JSON.stringify({ selections: cleaned });
  const bookKey = "book:" + requestId;
  const out = await sbGateFetch(env, bookKey, SB_BOOK_URL, SB_BOOK_TIMEOUT_MS, "book", SB_BOOK_HEADERS, SB_USER_MAX_WAIT_MS, { method: "POST", body: payload });
  const diag = sbDiag({ route: "/sporty/book", upstream: SB_BOOK_URL, source: out.source || (out.gate === "unavailable" ? "worker_gate" : "sportybet"), upstreamStatus: out.status, upstreamHttpStatus: out.status, appCode: out.appCode, contentType: out.contentType, durationMs: out.upstreamDurationMs, upstreamRequestStartEpochMs: out.upstreamRequestStartEpochMs, upstreamResponseEndEpochMs: out.upstreamResponseEndEpochMs, upstreamDurationMs: out.upstreamDurationMs, upstreamAttempts: out.upstreamAttempts, previousUpstreamRequestStartEpochMs: out.previousUpstreamRequestStartEpochMs, previousUpstreamResponseEndEpochMs: out.previousUpstreamResponseEndEpochMs, previousUpstreamRoute: out.previousUpstreamRoute, sincePreviousStartMs: out.sincePreviousStartMs, sincePreviousResponseEndMs: out.sincePreviousResponseEndMs, upstreamAttemptDetails: out.upstreamAttemptDetails, gateStatus: out.gateStatus || out.gate, gateWaitMs: out.gateWaitMs, gateError: out.gateError, reportError: out.gateError, retryAfterSec: out.retryAfterSec, requestId: requestId, cacheStatus: "miss" });
  if (out.gate === "unavailable") { diag.reason = "gate_unavailable"; return bbBookJson({ ok: false, error: "gate_unavailable", detail: out.error, requestId: requestId, _diag: diag }, 503); }
  if (out.gate === "cooldown" || out.gate === "busy") { diag.reason = "gate_" + out.gate; return bbBookJson({ ok: false, error: "rate_limited", reason: out.gate, detail: out.gateReason || null, retryAfter: out.retryAfterSec, requestId: requestId, _diag: diag }, 429, { "Retry-After": String(out.retryAfterSec || 1) }); }
  if (!out.res) { diag.reason = "upstream_fetch_failed"; return bbBookJson({ ok: false, error: "upstream_fetch_failed", detail: out.error || "no_response", requestId: requestId, _diag: diag }, 502); }
  let data = null;
  try { data = JSON.parse(out.text); } catch (_e) {}
  if (!data) { diag.reason = "invalid_json"; return bbBookJson({ ok: false, error: "upstream_not_json", bizCode: null, requestId: requestId, _diag: diag }, 502); }
  const bizCode = data.bizCode != null ? Number(data.bizCode) : null;
  const message = data.message != null ? String(data.message) : "";
  if (out.status === 429 || bizCode === 19411 || bizCode !== 10000 && bbBookReason(bizCode, message) === "rate_limited" || /rate limit exceeded/i.test(out.text || "")) {
    diag.reason = "rate_limited";
    return bbBookJson({ ok: false, error: "rate_limited", reason: "upstream_19411", bizCode: data && data.bizCode != null ? Number(data.bizCode) : null, upstreamStatus: out.status, retryAfter: out.retryAfterSec, upstreamBody: String(out.text || "").slice(0, 200), requestId: requestId, _diag: diag }, 429, { "Retry-After": String(out.retryAfterSec || SB_GATE_DEFAULT_COOLDOWN_MS / 1000) });
  }
  if (bizCode === 10000 && data.data && typeof data.data.shareCode === "string" && data.data.shareCode.trim()) {
    return bbBookJson({ ok: true, bizCode: 10000, message: "Success", data: { shareCode: data.data.shareCode.trim(), shareURL: [data.data.shareURL, data.data.shareUrl].find((x) => typeof x === "string" && x) || "" }, requestId: requestId, _diag: diag }, 200);
  }
  const status = out.res.ok && bizCode !== 10000 ? 422 : 502;
  return bbBookJson({ ok: false, error: message || "upstream_error", reason: bizCode === 10000 ? "missing_share_code" : bbBookReason(bizCode, message), bizCode, selections: cleaned.length, requestId: requestId, _diag: diag }, status);
}
