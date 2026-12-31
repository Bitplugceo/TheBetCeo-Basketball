/* PART of index.html. */
function withTrackerCacheBust(url) {
try {
const u = new URL(url, window.location.href);
u.searchParams.set("_build", APP_BUILD_VERSION);
u.searchParams.set("_ts", String(Date.now()));
return u.toString();
} catch (err) {
const joiner = String(url).includes("?") ? "&" : "?";
return String(url) + joiner + "_build=" + encodeURIComponent(APP_BUILD_VERSION) + "&_ts=" + Date.now();
}
}
async function fetchTrackerJson(url, options = {}, timeoutMs = TRACKER_NETWORK_TIMEOUT_MS) {
const _budget = Number.isFinite(Number(timeoutMs)) && Number(timeoutMs) > 0 ? Number(timeoutMs) : TRACKER_NETWORK_TIMEOUT_MS;
const _deadline = Date.now() + _budget;
const method = String(options?.method || "GET").toUpperCase();
const joiner = url.includes("?") ? "&" : "?";
let finalUrl = url + `${joiner}user=${encodeURIComponent(getTrackerUserKey())}`;
if (method === "GET") {
finalUrl = withTrackerCacheBust(finalUrl);
}
function _armedFetch() {
const remaining = _deadline - Date.now();
const ctrl = new AbortController;
if (remaining <= 0) {
ctrl.abort();
return {
ctrl: ctrl,
timer: null,
promise: fetch(finalUrl, {
...options,
cache: "no-store",
signal: ctrl.signal
})
};
}
const timer = setTimeout(() => ctrl.abort(), remaining);
return {
ctrl: ctrl,
timer: timer,
promise: fetch(finalUrl, {
...options,
cache: "no-store",
signal: ctrl.signal
})
};
}
let _attempt = _armedFetch();
try {
let res;
try {
res = await _attempt.promise;
} catch (fetchErr) {
if (fetchErr.name === "DataCloneError" || String(fetchErr).includes("clone")) {
clearTimeout(_attempt.timer);
_attempt = _armedFetch();
res = await _attempt.promise;
} else {
throw fetchErr;
}
}
const text = await res.text();
let data = null;
try {
data = text ? JSON.parse(text) : null;
} catch (err) {
if (res.ok) throw new Error("Tracker returned invalid JSON");
}
return {
res: res,
data: data
};
} finally {
clearTimeout(_attempt.timer);
}
}
