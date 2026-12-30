/* PART of index.html. */
/* LOCKED INPUT bbSportyFindPayload: owner order, do not change. */
function bbSportyFindPayload(js, routeKind) {
if (!js || typeof js !== "object") return null;
var queue = [ {
value: js,
depth: 0
} ], seen = [];
while (queue.length) {
var item = queue.shift(), value = item.value;
if (!value || typeof value !== "object" || seen.indexOf(value) >= 0 || item.depth > 4) continue;
seen.push(value);
if (routeKind === "list" && Array.isArray(value.tournaments)) return value;
if (routeKind === "event" && Array.isArray(value.markets)) return value;
[ "data", "result", "payload", "response", "body" ].forEach(function(key) {
var child = value[key];
if (child && typeof child === "object") queue.push({
value: child,
depth: item.depth + 1
});
});
}
return null;
}
/* END LOCKED INPUT */
/* LOCKED INPUT bbSportyResponseDiagnostic: owner order, do not change. */
function bbSportyResponseDiagnostic(js, res, url) {
var keys = [];
try {
keys = js && typeof js === "object" ? Object.keys(js).slice(0, 12) : [];
} catch (_e) {}
var code = js && (js.bizCode != null ? js.bizCode : js.code != null ? js.code : js.status);
var message = js && (js.message || js.msg || js.innerMsg || js.error || js.errMsg || js.reason || js.detail);
var route = /\/sporty\/list(?:\?|$)/i.test(String(url)) ? "fixture-list" : /\/sporty\/event(?:\?|$)/i.test(String(url)) ? "event-detail" : "SportyBet";
return route + " response schema not recognised; HTTP " + Number(res && res.status || 0) + "; keys=" + (keys.join(",") || "none") + (code != null ? "; code=" + String(code).slice(0, 40) : "") + (message != null ? "; message=" + String(message).slice(0, 140) : "");
}
/* END LOCKED INPUT */
var BB_SPORTY_RATE_LIMIT_MSG = "market lines temporarily unavailable — retry shortly";
function bbLinesLog(level,msg,data){try{if(typeof AFDB!=="undefined"&&AFDB&&typeof AFDB.log==="function")AFDB.log(level,"LINES",String(msg||""),data===undefined?null:data)}catch(_linesLogE){}}
/* LOCKED INPUT bbSportyEventFlags: owner order, do not change. */
function bbSportyEventFlags(js) {
js = js && typeof js === "object" ? js : null;
var _data = js && js.data && typeof js.data === "object" ? js.data : null;
var _markets = Array.isArray(js && js.markets) ? js.markets : Array.isArray(_data && _data.markets) ? _data.markets : null;
var _count = js && js.marketCount != null ? Number(js.marketCount) : _markets ? _markets.length : NaN;
return {
unavailable: !!(js && js.marketsUnavailable === true),
partial: !!(js && js.marketsPartial === true),
stale: !!(js && js.stale === true),
source: String(js && js.source || ""),
count: Number.isFinite(_count) ? _count : _markets ? _markets.length : 0
};
}
/* END LOCKED INPUT */
/* LOCKED INPUT bbSportySelectionSnapshot: owner order, do not change. */
function bbSportySelectionSnapshot() {
try {
var fs = document.getElementById("fixtureSelect"), ls = document.getElementById("leagueSelect");
return { gen: Number(window.__bbMatchGen || 0), fixture: String(fs && fs.value || ""), league: String(ls && ls.value || "") };
} catch (_e) { return { gen: Number(window.__bbMatchGen || 0), fixture: "", league: "" }; }
}
/* END LOCKED INPUT */
/* LOCKED INPUT bbSportySelectionStillCurrent: owner order, do not change. */
function bbSportySelectionStillCurrent(snapshot) {
if (!snapshot) return true;
try {
var fs = document.getElementById("fixtureSelect"), ls = document.getElementById("leagueSelect");
return Number(window.__bbMatchGen || 0) === snapshot.gen && String(fs && fs.value || "") === snapshot.fixture && String(ls && ls.value || "") === snapshot.league;
} catch (_e) { return Number(window.__bbMatchGen || 0) === snapshot.gen; }
}
/* END LOCKED INPUT */
/* LOCKED INPUT bbSportyTimingStart: owner order, do not change. */
function bbSportyTimingStart(route, url, attempt) {
var state = window.__bbSportyReqTiming = window.__bbSportyReqTiming || { seq: 0, lastStartAt: 0, lastDoneAt: 0, inFlight: 0 };
var now = Date.now(), previousStart = Number(state.lastStartAt || 0), previousDone = Number(state.lastDoneAt || 0);
var mark = { id: ++state.seq, route: route, url: String(url || ""), startAt: now, sincePrevStartMs: previousStart ? now - previousStart : null, sincePrevResponseMs: previousDone ? now - previousDone : null, attempt: attempt };
state.lastStartAt = now;
state.inFlight++;
bbLinesLog("TIMING", "worker request start → " + route, { requestId: mark.id, attempt: attempt, requestStartEpochMs: now, sincePrevStartMs: mark.sincePrevStartMs, sincePrevResponseMs: mark.sincePrevResponseMs, inFlight: state.inFlight, url: mark.url, measurement: "engine page → Worker; not upstream SportyBet timing" });
return mark;
}
/* END LOCKED INPUT */
/* LOCKED INPUT bbSportyTimingFinish: owner order, do not change. */
function bbSportyTimingFinish(mark, response, error) {
if (!mark || mark.finished) return; /* a question ends once */
mark.finished = true;
var state = window.__bbSportyReqTiming = window.__bbSportyReqTiming || { seq: 0, lastStartAt: 0, lastDoneAt: 0, inFlight: 0 };
var now = Date.now(), status = response && Number(response.status) || 0, headers = response && response.headers;
state.inFlight = Math.max(0, Number(state.inFlight || 1) - 1);
state.lastDoneAt = Math.max(Number(state.lastDoneAt || 0), now);
var header = function(name) { try { return headers && headers.get ? headers.get(name) : null; } catch (_e) { return null; } };
bbLinesLog("TIMING", "worker response ← " + mark.route, { requestId: mark.id, requestStartEpochMs: mark.startAt, responseEpochMs: now, workerRoundTripMs: now - mark.startAt, httpStatus: status, sincePrevStartMs: mark.sincePrevStartMs, sincePrevResponseMs: mark.sincePrevResponseMs, inFlight: state.inFlight, xSportyUpstream: header("X-Sporty-Upstream"), upstreamHttpStatus: header("X-Sporty-Upstream-Status"), upstreamRequestStartEpochMs: Number(header("X-Sporty-Request-Start")) || null, upstreamResponseEndEpochMs: Number(header("X-Sporty-Response-End")) || null, upstreamDurationMs: Number(header("X-Sporty-Duration-Ms")) || null, upstreamAttempts: Number(header("X-Sporty-Attempts")) || null, cacheStatus: header("X-Cache"), serverTiming: header("Server-Timing"), error: error ? String(error && error.message || error).slice(0, 160) : null, measurement: "engine page → Worker plus Worker-reported upstream SportyBet timing when present" });
}
/* END LOCKED INPUT */
/* LOCKED INPUT bbSportyJson: owner order, do not change. */
async function bbSportyJson(url, opts) {
opts = opts || {};
var _url = String(url || "");
var _isMarketRoute = /\/sporty\/(?:list|event)(?:\?|$)/i.test(_url);
var _routeKind = /\/sporty\/list(?:\?|$)/i.test(_url) ? "list" : /\/sporty\/event(?:\?|$)/i.test(_url) ? "event" : "";
var _callSite = String(opts && opts.callSite || "").slice(0, 80) || null;
var tries = _isMarketRoute ? 1 : Math.max(1, Number(opts.tries) || 1);
if(_routeKind)bbLinesLog("FETCH","request → "+_routeKind,{url:_url,tries:tries,callSite:_callSite});
/* the feed asked for quiet about this very question: it is not asked again before that time is over. Other games and pages are asked as always, their lines may be ready on the server */
var _quiet = window.__bbSpQuiet = window.__bbSpQuiet || new Map, _quietKey = _url.replace(/[?&](?:_|fresh|t)=[^&]*/g, ""), _quietLeft = Number(_quiet.get(_quietKey)) - Date.now();
if (_isMarketRoute && _quietLeft > 0) { var _qe = new Error(BB_SPORTY_RATE_LIMIT_MSG + " (asked for quiet; again in " + Math.ceil(_quietLeft / 1000) + "s)"); _qe.bbRateLimited = true; _qe.retryAfterSeconds = Math.ceil(_quietLeft / 1000); throw _qe; }
/* Design: a line request is never held or queued on the phone. A refused request fails at once and the page says so. */
var lastErr = null, needData = opts.needData !== false;
for (var i = 0; i < tries; i++) {
try {
var u = _url + (_url.indexOf("?") >= 0 ? "&" : "?") + "_=" + Date.now() + "x" + i;
var _timingMark = bbSportyTimingStart(_routeKind || "other", _url, i + 1), res;
try {
res = await bbFetchT(u, {
headers: (function() { var _h = { Accept: "application/json" }; if (_routeKind && _callSite) _h["X-Engine-Call-Site"] = _callSite; return _h; })(),
cache: "no-store"
}, Number(opts.timeout) || 2e4);
bbSportyTimingFinish(_timingMark, res, null);
} catch (_fetchTimingError) {
bbSportyTimingFinish(_timingMark, null, _fetchTimingError);
throw _fetchTimingError;
}
var js = await res.json().catch(function(_je) {
if (_je && _je.bbExpectedNetwork) throw _je;
return null;
});
var _status = Number(res.status);
var _biz = js && js.bizCode != null ? Number(js.bizCode) : null;
var _rateText = String(js && (js.error || js.message || js.msg || js.innerMsg || js.errMsg || js.reason || js.detail) || "");
if (_status === 429 || _biz === 42900 || js && js.error === "rate_limited" || _biz === 19411 || !(res.ok && (_biz === 1e4 || js && js.ok === true)) && /rate.?limit/i.test(_rateText)) {
var _rateState = __bbSpRateStore.__bbSpRateGate = __bbSpRateStore.__bbSpRateGate || {
hits: 0,
lastAt: 0,
lastStatus: ""
};
var _raHeader = 0;
try {
_raHeader = Number(res.headers && typeof res.headers.get === "function" ? res.headers.get("Retry-After") : 0) || 0;
} catch (_raE) {
_raHeader = 0;
}
var _retryAfter = _raHeader > 0 ? _raHeader : Number(js && js.retryAfter) || 0;
_rateState.until = Date.now() + Math.min(Math.max(_retryAfter > 0 ? _retryAfter : 30, 5), 120) * 1000;
_rateState.hits = Number(_rateState.hits || 0) + 1;
_rateState.lastAt = Date.now();
_rateState.lastStatus = "HTTP " + _status + (_biz != null ? ", bizCode " + _biz : "") + (js && js.reason ? ", reason " + js.reason : "");
bbLinesLog("ERROR","rate limit hit — "+_routeKind,{url:_url,httpStatus:_status,bizCode:_biz,workerError:String(_rateText||"").slice(0,200),retryAfterHeaderSec:_raHeader,retryAfterBodySec:Number(js && js.retryAfter) || 0,gateHits:Number(_rateState.hits || 0),cooldownUntilSec:Math.max(0,Math.ceil((Number(_rateState.until || 0) - Date.now()) / 1000)),source:String(js && js.source || "") || null});
lastErr = new Error(BB_SPORTY_RATE_LIMIT_MSG + " (" + _rateState.lastStatus + (_retryAfter > 0 ? "; retry after " + _retryAfter + "s" : "") + ")");
lastErr.bbRateLimited = true;
lastErr.retryAfterSeconds = _retryAfter;
if (_isMarketRoute && _retryAfter > 0) { if (_quiet.size > 300) _quiet.clear(); _quiet.set(_quietKey, Date.now() + Math.min(_retryAfter, 120) * 1000); }
break;
}
if (_status === 404 || _biz === 40400 || js && js.error === "event_unavailable") {
lastErr = new Error("Skipped — line feed event closed or not found (genuine absence)");
lastErr.bbEventUnavailable = true;
bbLinesLog("WARN","event unavailable — "+_routeKind,{url:_url,httpStatus:_status,bizCode:_biz,workerError:String(_rateText||"").slice(0,200)});
break;
}
if (_status === 502 || _biz === 50200 || js && js.error === "upstream_unrecognized_envelope") {
lastErr = new Error("Line feed upstream response unreadable — logged and skipped (HTTP " + _status + (js && js.upstreamStatus != null ? "; upstreamStatus " + js.upstreamStatus : "") + (js && js.contentType ? "; contentType " + js.contentType : "") + (js && js.topLevelKeys != null ? "; topLevelKeys " + String(js.topLevelKeys).slice(0, 120) : "") + (js && js.responseBytes != null ? "; responseBytes " + js.responseBytes : "") + (js && js.reason ? "; reason " + js.reason : "") + ")");
lastErr.bbUpstreamUnrecognized = true;
bbLinesLog("WARN","upstream response unreadable — "+_routeKind,{url:_url,httpStatus:_status,bizCode:_biz,reason:js && js.reason || null,upstreamStatus:js && js.upstreamStatus || null});
break;
}
var _strictEnvelope = !!(js && (_biz === 1e4 || js.ok === true && js.data != null));
var _routePayload = _routeKind ? bbSportyFindPayload(js, _routeKind) : null;
var _canNormalize = !!(_routePayload && _biz == null && js && js.ok !== false && js.success !== false && !/rate.?limit/i.test(_rateText));
if (res.ok && _routeKind === "event" && js && _biz === 1e4 && js.ok === true && (Array.isArray(js.markets) || js.marketsUnavailable === true)) {
if (!js.data || typeof js.data !== "object") js.data = js;
if (Array.isArray(js.markets) && !Array.isArray(js.data.markets)) {
try {
js.data.markets = js.markets;
} catch (_dmE) {}
}
bbLinesLog("FETCH","event markets ok",{url:_url,markets:Number(bbSportyEventFlags(js).count)});
return js;
}
if (res.ok && _routeKind && _routePayload && (_strictEnvelope || _canNormalize)) {
if (!_strictEnvelope || !js.data || _routeKind === "list" && !Array.isArray(js.data.tournaments) || _routeKind === "event" && !Array.isArray(js.data.markets)) {
var _normal = {};
try {
Object.keys(js || {}).forEach(function(k) {
_normal[k] = js[k];
});
} catch (_copy) {}
_normal.bizCode = 1e4;
_normal.data = _routePayload;
js = _normal;
}
return js;
}
var _acceptedEnvelope = !!(js && (_biz === 1e4 || js.ok === true && js.data != null));
var _hasRequiredData = !needData || js && js.data != null;
if (res.ok && _acceptedEnvelope && _hasRequiredData) {
if(_routeKind==="list")bbLinesLog("FETCH","list page ok",{url:_url});
return js;
}
if (_biz != null && _biz !== 1e4) {
lastErr = new Error(_rateText || "Line feed rejected the request (bizCode " + _biz + ")");
} else if (Number(res.status) === 200 && !js) {
lastErr = new Error("HTTP 200 returned an empty or non-JSON response from the line feed service");
} else if (Number(res.status) === 200 && _routeKind && !_routePayload) {
lastErr = new Error(bbSportyResponseDiagnostic(js, res, _url) + "; expected " + (_routeKind === "list" ? "tournaments[]" : "markets[]"));
} else if (Number(res.status) === 200 && !_acceptedEnvelope) {
lastErr = new Error(bbSportyResponseDiagnostic(js, res, _url) + "; valid data envelope missing");
} else if (Number(res.status) === 200 && !_hasRequiredData) {
lastErr = new Error("HTTP 200 line feed response did not contain the required data object");
} else {
lastErr = new Error(_rateText || "Line feed HTTP " + res.status + (res.statusText ? " " + res.statusText : ""));
}
if (res.status >= 400 && res.status < 500 && res.status !== 408 && res.status !== 429) break;
} catch (e) {
lastErr = e;
if (e && (e.bbRateLimited || e.bbEventUnavailable || e.bbUpstreamUnrecognized || e.bbMarketsUnavailable || e.bbRequestSuperseded)) break;
}
if (i < tries - 1) await new Promise(function(r) {
setTimeout(r, 700 * (i + 1));
});
}
if (lastErr && !(lastErr.bbRateLimited || lastErr.bbEventUnavailable || lastErr.bbUpstreamUnrecognized || lastErr.bbMarketsUnavailable)) bbLinesLog("WARN","request failed — "+(_routeKind||"sporty"),{url:_url,message:String(lastErr && lastErr.message || lastErr).slice(0,300)});
throw lastErr || new Error("Line feed request failed");
}
/* END LOCKED INPUT */
