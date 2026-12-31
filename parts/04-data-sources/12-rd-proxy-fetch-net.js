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
