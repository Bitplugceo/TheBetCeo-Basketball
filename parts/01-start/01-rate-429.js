/* PART of index.html. */
(function bbRate429Guard() {
"use strict";
var nf = typeof window.fetch === "function" ? window.fetch.bind(window) : null;
if (!nf) return;
var st = window.__bbRate429 = { until: 0, strikes: 0, last429At: 0 };
function isWorker(u) { return /^https?:\/\/[^\/]*\.workers\.dev\//i.test(String(u || "")); }
window.bbRate429RemainingMs = function () {
try { return st.until > Date.now() ? st.until - Date.now() : 0; } catch (_e) { return 0; }
};
window.bbRate429Note = function (prefix) {
try {
var rem = window.bbRate429RemainingMs();
if (rem <= 0) return "";
return (prefix ? prefix + " " : "") + "server cooling down (rate limited) \u2014 retry in " + Math.ceil(rem / 1000) + "s";
} catch (_e) { return ""; }
};
window.fetch = function (input, init) {
var url = "";
try { url = typeof input === "string" ? input : input && input.url ? String(input.url) : ""; } catch (_u) { url = ""; }
var sentAt = Date.now(), p = nf.apply(this, arguments);
if (!isWorker(url)) return p;
p.then(function (res) {
try {
if (res && Number(res.status) === 429) {
st.last429At = Date.now();
if (st.until > Date.now()) return;
st.strikes = Math.min(6, (st.strikes || 0) + 1);
st.until = Date.now() + Math.min(180000, 15000 * Math.pow(2, st.strikes - 1));
} else if (res && res.ok && !(sentAt < st.last429At)) {
st.strikes = 0;
st.until = 0;
}
} catch (_sE) {}
}).catch(function () {});
return p;
};
})();
