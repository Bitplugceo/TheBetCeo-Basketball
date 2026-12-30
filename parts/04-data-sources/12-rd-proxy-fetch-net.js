/* PART of index.html. */
/* LOCKED INPUT _proxyFetchCacheEvictIfNeeded: owner order, do not change. */
function _proxyFetchCacheEvictIfNeeded() {
const now = Date.now();
for (const [k, v] of _proxyFetchCache) {
const ttl = (() => {
const s = String(k || "");
if (/\/injuries/i.test(s)) return 3 * 60 * 1e3;
if (/\/scoreboard|\/summary\?event=/i.test(s)) return 10 * 1e3;
return 15 * 60 * 1e3;
})();
if (!v || now - (v.timestamp || 0) >= ttl) _proxyFetchCache.delete(k);
}
if (_proxyFetchCache.size <= PROXY_FETCH_CACHE_MAX) return;
const entries = Array.from(_proxyFetchCache.entries()).sort((a, b) => (a[1].timestamp || 0) - (b[1].timestamp || 0));
const overflow = _proxyFetchCache.size - PROXY_FETCH_CACHE_MAX;
for (let i = 0; i < overflow && i < entries.length; i++) {
_proxyFetchCache.delete(entries[i][0]);
}
}
/* END LOCKED INPUT */
/* LOCKED INPUT proxyFetch: owner order, do not change. */
function proxyFetch(url, timeoutMs = 12e3) {
const key = String(url == null ? "" : url);
try {
const _pn = typeof bbPackNetGet === "function" ? bbPackNetGet(url) : null;
if (_pn) return Promise.resolve(_pn.d);
} catch (_pn0) {}
const hit = key && _bbRdInflight.get(key);
if (hit && !(hit.__bbSig && hit.__bbSig.aborted)) {
/* the same question is asked once, but each asker keeps its own patience */
const mine = Date.now() + (Number(timeoutMs) || 12e3), ends = Number(hit.__bbEnds) || mine;
if (Math.abs(ends - mine) < 1e3) return hit;
if (ends < mine) return hit.catch(e => {
const rest = mine - Date.now();
if (rest < 250 || !/timeout|abort/i.test(String(e && e.name) + " " + String(e && e.message)) || window.__abortSignal && window.__abortSignal.aborted) throw e;
return proxyFetch(url, rest);
});
let t = null;
return Promise.race([ hit, new Promise((_, no) => { t = setTimeout(() => { const late = new Error("proxy fetch Timeout after " + (Number(timeoutMs) || 12e3) / 1e3 + "s"); late.name = "TimeoutError"; no(late); }, Number(timeoutMs) || 12e3); }) ]).finally(() => clearTimeout(t));
}
const p = _bbRdProxyFetchNet(url, timeoutMs);
if (!key) return p;
try {
p.__bbSig = window.__abortSignal || null;
p.__bbEnds = Date.now() + (Number(timeoutMs) || 12e3);
} catch (_e) {}
_bbRdInflight.set(key, p);
const clear = () => {
if (_bbRdInflight.get(key) === p) _bbRdInflight.delete(key);
};
p.then(clear, clear);
return p;
}
/* END LOCKED INPUT */
function bbRdCacheable(url, data) {
try {
if (/\/teams\/[^/]+\/schedule\?/i.test(String(url))) {
const n = (data && data.events || []).length + (data && data.team && data.team.schedule && data.team.schedule.events || []).length;
if (!(n > 0)) return false;
}
} catch (_e) {}
return true;
}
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
workerTimeoutMs: workerTimeoutMs
});
}
} catch (_noteErr) {
if (typeof reportSoftFailure === "function") reportSoftFailure("empty-catch", _noteErr);
}
try {
const workerData = await fetchJson(WORKER_URL + "?url=" + encodeURIComponent(url), "Worker", undefined, Math.min(workerTimeoutMs, _left()));
try {
if (directErr && directErr.name === "TypeError" && !directErr.bbRdSkip) _bbRdDirectBlocked.set(_host, Date.now());
} catch (_rd4) {}
if (String(url).includes("/summary?event=")) {
trackerDebug("summary fetch ok via worker", {
event: String(url).split("event=")[1]?.split("&")[0] || "",
source: "worker"
});
}
if (bbRdCacheable(url, workerData)) _proxyFetchCache.set(cacheKey, {
data: workerData,
timestamp: Date.now()
});
_proxyFetchCacheEvictIfNeeded();
return workerData;
} catch (workerErr) {
engineDebug("Direct allowlisted fetch failed — no unverified public proxy fallback", {
request: fetchLabel,
error: directErr?.message || String(directErr),
workerError: workerErr?.message || String(workerErr)
});
const _workerMsg = workerErr && workerErr.message ? workerErr.message : String(workerErr);
const _directMsg = directErr ? directErr && directErr.message ? directErr.message : String(directErr) : "";
const _finalErr = new Error("proxy fetch failed: " + _workerMsg + (_directMsg ? " (direct: " + _directMsg + ")" : ""));
try {
_finalErr.cause = workerErr;
} catch (_pfCause) {}
if (workerErr && workerErr.name) {
try {
_finalErr.bbRdWorkerErrorName = workerErr.name;
} catch (_pfName) {}
}
throw _finalErr;
}
}
} catch (outerErr) {
throw outerErr;
}
}
/* END LOCKED INPUT */
