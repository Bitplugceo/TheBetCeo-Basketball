/* PART of index.html. */
function bbRdDirectBlocked(host) {
const t = _bbRdDirectBlocked.get(host);
if (!t) return false;
if (Date.now() - t > 10 * 60 * 1e3) {
_bbRdDirectBlocked.delete(host);
return false;
}
return true;
}
/* LOCKED INPUT _bbRdProxyFetchNet: owner order, do not change. */
async function _bbRdProxyFetchNet(url, timeoutMs = 12e3) {
if (url == null || url === "" || String(url).includes("/undefined") || String(url).includes("/null/")) {
const err = new Error("proxyFetch blocked — invalid URL (undefined/null path segment)");
engineDebug("proxyFetch blocked invalid URL", {
request: String(url)
});
throw err;
}
const fetchLabel = getEngineFetchLabel(url);
/* all ways together get the time that was allowed; a part of it is kept for the way through the server */
const _allowed = Math.max(1, Number(timeoutMs) || 12e3), _until = Date.now() + _allowed, _left = () => Math.max(1, _until - Date.now());
const _keep = /feeds\.incrowdsports\.com.*\/(games|clubs)/i.test(String(url)) ? _allowed / 2 : Math.min(4e3, _allowed * .3);
const cacheKey = url;
function proxyFetchCacheTtlMs(requestUrl) {
const s = String(requestUrl || "");
if (/\/injuries/i.test(s)) return 3 * 60 * 1e3;
if (/\/scoreboard|\/summary\?event=/i.test(s)) return 10 * 1e3;
if (/feeds\.incrowdsports\.com.*\/games/i.test(s)) return 10 * 1e3;
if (/api-live\.euroleague\.net.*\/games/i.test(s)) return 10 * 1e3;
if (/live\.euroleague\.net\/api\/Header/i.test(s)) return 8 * 1e3;
if (/api\.kbl\.or\.kr\/match\/list\/today/i.test(s)) return 10 * 1e3;
if (/api\.kbl\.or\.kr\/match\/[A-Za-z0-9]+$/i.test(s)) return 10 * 1e3;
if (/api\.kbl\.or\.kr\/match\/[A-Za-z0-9]+\/text-cast$/i.test(s)) return 8 * 1e3;
if (/\/teams\/[^/]+\/schedule\?/i.test(s)) return 60 * 1e3;
return 15 * 60 * 1e3;
}
if (_proxyFetchCache.has(cacheKey)) {
const {data: data, timestamp: timestamp} = _proxyFetchCache.get(cacheKey);
if (Date.now() - timestamp < proxyFetchCacheTtlMs(url)) {
engineDebug("fetch cache hit", {
request: fetchLabel,
ttlMs: proxyFetchCacheTtlMs(url)
});
return data;
} else {
_proxyFetchCache.delete(cacheKey);
}
}
_proxyFetchCacheEvictIfNeeded();
engineDebug("fetch start", {
request: fetchLabel,
timeoutMs: timeoutMs
});
function proxyFetchDirectLabel(requestUrl) {
const u = String(requestUrl || "");
if (/site\.api\.espn\.com|site\.web\.api\.espn\.com|sports\.core\.api\.espn\.com/i.test(u)) {
return "DirectESPN";
}
if (/feeds\.incrowdsports\.com|api-live\.euroleague\.net|live\.euroleague\.net/i.test(u)) {
if (/\/competitions\/U(?:\/|$|\?)/i.test(u) || /\/seasons\/U\d+/i.test(u) || /[?&]competition=U\b/i.test(u)) {
return "DirectEurocup";
}
return "DirectEuroleague";
}
if (/api\.kbl\.or\.kr/i.test(u)) return "DirectKBL";
return "Direct";
}
async function fetchJson(requestUrl, label, extraHeaders, callTimeoutMs) {
const effectiveTimeout = bbStrictFinite(callTimeoutMs) ? Number(callTimeoutMs) : timeoutMs;
const ctrl = new AbortController;
let timedOut = false;
const timer = setTimeout(() => {
timedOut = true;
ctrl.abort();
}, effectiveTimeout);
let _proxyAbortHandler = null;
if (window.__abortSignal && !window.__abortSignal.aborted) {
_proxyAbortHandler = () => ctrl.abort();
window.__abortSignal.addEventListener("abort", _proxyAbortHandler, {
once: true
});
}
if (window.__abortSignal && window.__abortSignal.aborted) {
clearTimeout(timer);
const _ae = new Error(label + " aborted");
_ae.name = "AbortError";
throw _ae;
}
try {
const res = await fetch(requestUrl, {
signal: ctrl.signal,
cache: "no-store",
headers: extraHeaders || undefined
});
if (!res.ok) throw new Error(`${label} HTTP ${res.status}: ${res.statusText}`);
const text = await res.text();
try {
return JSON.parse(text);
} catch (e) {
throw new Error(`${label} bad JSON (Length: ${text.length})`);
