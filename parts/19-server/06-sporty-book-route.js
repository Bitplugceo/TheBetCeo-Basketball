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

