/* PART of index.html. */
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
