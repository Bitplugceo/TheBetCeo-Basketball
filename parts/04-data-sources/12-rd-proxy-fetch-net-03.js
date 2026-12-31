/* PART of index.html. */
}
} catch (e) {
if (e?.name === "AbortError" && timedOut) {
const timeoutError = new Error(`${label} Timeout after ${effectiveTimeout / 1e3}s`);
timeoutError.name = "TimeoutError";
timeoutError.cause = e;
throw timeoutError;
}
throw e;
} finally {
clearTimeout(timer);
if (window.__abortSignal && _proxyAbortHandler) {
window.__abortSignal.removeEventListener("abort", _proxyAbortHandler);
_proxyAbortHandler = null;
}
}
}
try {
const _uCheck = String(url || "").trim();
if (!/^https:\/\//i.test(_uCheck) && !/^http:\/\//i.test(_uCheck)) {
engineDebug("proxyFetch blocked non-absolute URL", {
request: fetchLabel,
url: _uCheck.slice(0, 120)
});
throw new Error("proxyFetch: URL must be absolute http(s)");
}
let _host = "";
try {
_host = new URL(_uCheck).hostname || "";
} catch (_ue) {
engineDebug("proxyFetch blocked unparseable URL", {
request: fetchLabel
});
throw new Error("proxyFetch: URL unparseable");
}
const _allowedHost = /^(?:site\.api\.espn\.com|site\.web\.api\.espn\.com|sports\.core\.api\.espn\.com|feeds\.incrowdsports\.com|api-live\.euroleague\.net|live\.euroleague\.net|api\.kbl\.or\.kr|ncaa-api\.henrygd\.me)$/i.test(_host);
if (!_allowedHost) {
engineDebug("proxyFetch blocked non-allowlisted host", {
request: fetchLabel,
host: _host
});
throw new Error("proxyFetch: target host not allowlisted");
}
const _directLabel = proxyFetchDirectLabel(url);
const _kblHeaders = /api\.kbl\.or\.kr/i.test(_host) ? {
Channel: "WEB",
TeamCode: "XX",
lang: "ko",
"X-Requested-With": "XMLHttpRequest"
} : undefined;
if (/^(?:site\.api\.espn\.com|site\.web\.api\.espn\.com|sports\.core\.api\.espn\.com)$/i.test(_host) && bbWorkerCacheOn()) {
try {
const _wc = await fetchJson(WORKER_BASE_URL + "/bb/c?url=" + encodeURIComponent(url), "WorkerCache", undefined, Math.min(1500, _allowed / 2));
if (_wc && typeof _wc === "object") {
__bbCacheFails = 0;
if (bbRdCacheable(url, _wc)) _proxyFetchCache.set(cacheKey, {
data: _wc,
timestamp: Date.now()
});
_proxyFetchCacheEvictIfNeeded();
return _wc;
}
} catch (_wcErr) {
const _m = String(_wcErr && _wcErr.message || "");
if (!/HTTP 424/.test(_m) && !(window.__abortSignal && window.__abortSignal.aborted)) {
if (++__bbCacheFails >= 2) {
__bbCacheDownUntil = Date.now() + 12e4;
__bbCacheFails = 0;
}
}
}
}
try {
if (bbRdDirectBlocked(_host)) {
const _sk = new TypeError("direct skipped (CORS-blocked earlier this session)");
_sk.bbRdSkip = true;
throw _sk;
}
const directData = await fetchJson(url, _directLabel, _kblHeaders, Math.max(1, _left() - _keep));
if (String(url).includes("/summary?event=")) {
trackerDebug("summary fetch ok via direct", {
event: String(url).split("event=")[1]?.split("&")[0] || "",
source: "direct"
});
}
if (bbRdCacheable(url, directData)) _proxyFetchCache.set(cacheKey, {
data: directData,
timestamp: Date.now()
});
_proxyFetchCacheEvictIfNeeded();
return directData;
} catch (directErr) {
const _bigEuroFeed = /feeds\.incrowdsports\.com.*\/(games|clubs)/i.test(String(url));
const workerTimeoutMs = Math.min(_bigEuroFeed ? 25e3 : 4e3, Math.max(1, Number(timeoutMs) || 4e3));
try {
if (!window.__BB_WORKER_FALLBACK_NOTED__) {
window.__BB_WORKER_FALLBACK_NOTED__ = true;
engineDebug("Direct path miss; using short Worker fallback for allowlisted hosts (normal fallback)", {
sampleRequest: fetchLabel,
note: "Further Worker misses this session are silent unless direct allowlisted hosts also fail",
