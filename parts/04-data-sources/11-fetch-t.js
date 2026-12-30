/* PART of index.html. */
var BB_SP_EVENT_CACHE_MAX = 400;
function bbSpListQuality(entry) {
if (!entry || !Array.isArray(entry.events)) return -1;
return (entry.complete ? 2 : entry.capped ? 0 : 1) * 1e13 + (Number(entry.at) || 0);
}
try {
localStorage.removeItem("BB_SP_LIST_CACHE_V2");
} catch (_spBootE) {}
function bbSpListStore(next) {
try {
if (bbSpListQuality(next) >= bbSpListQuality(typeof _bbSpListCache !== "undefined" ? _bbSpListCache : null)) _bbSpListCache = next;
} catch (_spQ) {
try {
_bbSpListCache = next;
} catch (_spQ2) {}
}
try {
localStorage.removeItem("BB_SP_LIST_CACHE_V2");
} catch (_spPersistE) {}
return next;
}
function bbSpEventStore(key, entry) {
try {
_bbSpEventCache[String(key)] = entry;
var _keys = Object.keys(_bbSpEventCache);
if (_keys.length > BB_SP_EVENT_CACHE_MAX) {
_keys.sort(function(a, b) {
return (Number(_bbSpEventCache[a] && _bbSpEventCache[a].at) || 0) - (Number(_bbSpEventCache[b] && _bbSpEventCache[b].at) || 0);
});
while (_keys.length > BB_SP_EVENT_CACHE_MAX) {
var _oldKey = _keys.shift();
try {
delete _bbSpEventCache[_oldKey];
} catch (_spDel) {}
}
}
} catch (_spEv) {}
}
/* LOCKED INPUT bbFetchT: owner order, do not change. */
function bbFetchT(url, opts, ms) {
var ctrl = typeof AbortController !== "undefined" ? new AbortController : null;
var timeoutMs = Number(ms) || 15e3;
var t = ctrl ? setTimeout(function() {
ctrl.abort();
}, timeoutMs) : null;
var o = Object.assign({}, opts || {});
if (ctrl) o.signal = ctrl.signal;
function _timeoutError() {
var te = new Error("Line feed request timed out (" + Math.round(timeoutMs / 1e3) + "s) - check your connection");
te.bbExpectedNetwork = true;
return te;
}
function _timedBodyReader(res, name) {
var orig = res[name];
if (typeof orig !== "function") return orig;
return function() {
return Promise.resolve().then(function() {
return orig.apply(res, arguments);
}).catch(function(e) {
if (e && e.name === "AbortError") throw _timeoutError();
throw e;
}).finally(function() {
if (t) {
clearTimeout(t);
t = null;
}
});
};
}
return fetch(url, o).then(function(res) {
res.json = _timedBodyReader(res, "json");
res.text = _timedBodyReader(res, "text");
return res;
}).catch(function(e) {
if (t) {
clearTimeout(t);
t = null;
}
if (e && e.name === "AbortError") throw _timeoutError();
throw e;
});
}
/* END LOCKED INPUT */
var __bbSpRateStore = typeof window !== "undefined" ? window : typeof globalThis !== "undefined" ? globalThis : {};
if (!__bbSpRateStore.__bbSpRateGate) __bbSpRateStore.__bbSpRateGate = {
hits: 0,
lastAt: 0,
lastStatus: "",
until: 0
};
