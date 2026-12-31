/* PART of index.html. */
var BB_WORKER_BASE_URL = "https://thebetceo-engine.ridwantunde636.workers.dev";
function bbWorkerBase() {
return BB_WORKER_BASE_URL;
}
(function bbLockFetchGate() {
var nf = window.fetch;
if (typeof nf !== "function") return;
var base = String(BB_WORKER_BASE_URL || "").replace(/\/+$/, "");
if (!base) return;
window.__bbLockBlocked = 0;
function lockToken() {
var t = window.__bbLockTokenMem || null; if (t && t.kept) t = null; /* the stored one counts: locked in another tab is locked here too */
if (t && !(Number(t.exp) > Date.now() + 30000)) t = null;
if (!t) { try { t = JSON.parse(localStorage.getItem("BB_LOCK_TOKEN_V2") || "null"); } catch (_e) { t = null; } }
return t && t.token && Number(t.exp) > Date.now() + 30000 ? String(t.token) : "";
}
window.__bbLockTokenNow = lockToken;
/* a request of the page itself that has no limit of its own is given up after a minute and a half: one that hangs would hold up every later one of its kind */
function limited(input, init) {
if (init && init.signal || typeof input !== "string" || typeof AbortController !== "function") return init;
var c = new AbortController(); setTimeout(function () { var e = new Error("no answer in time"); e.name = "TimeoutError"; try { c.abort(e); } catch (_e) { } }, 90000);
return Object.assign({}, init, { signal: c.signal });
}
/* Design: Before a request that carries a header of our own, the browser first asks the server for permission, and that
   question counts against the day's limit like a request. So the user key travels in the address, as the lock token does,
   and text is sent as plain text. */
function plainRequest(u, init) {
var h = init && init.headers, user = "", keep = {}, changed = false;
if (!h || u.indexOf(base + "/bb/") === 0) return { url: u, init: init };
new Headers(h).forEach(function (v, k) {
if (k === "x-engine-user") { user = v; changed = true; }
else if (k === "x-engine-call-site" || k === "cache-control") changed = true;
else if (k === "content-type" && /^application\/json/i.test(v) && typeof init.body === "string") { keep[k] = "text/plain;charset=UTF-8"; changed = true; }
else keep[k] = v;
});
if (!changed) return { url: u, init: init };
if (user && !/[?&]user=/.test(u)) u += (u.indexOf("?") >= 0 ? "&" : "?") + "user=" + encodeURIComponent(user);
return { url: u, init: Object.assign({}, init, { headers: keep }) };
}
window.fetch = function (input, init) {
var url = "";
try { url = typeof input === "string" ? input : input && input.url ? String(input.url) : String(input || ""); } catch (_u) { url = ""; }
if (!url || url.indexOf(base + "/") !== 0 || url.indexOf(base + "/lock/v1/") === 0) return nf.apply(this, arguments);
var tok = lockToken();
if (!tok) {
window.__bbLockBlocked++;
return Promise.reject(new TypeError("Failed to fetch (engine locked: enter your PIN)"));
}
var hashAt = url.indexOf("#"), core = hashAt >= 0 ? url.slice(0, hashAt) : url, frag = hashAt >= 0 ? url.slice(hashAt) : "";
var plain = { url: core, init: init };
try { plain = plainRequest(core, init); } catch (_h) {}
var u2 = plain.url + (plain.url.indexOf("?") >= 0 ? "&" : "?") + "lk=" + encodeURIComponent(tok) + frag;
var req = typeof input === "string" || !input || !input.url ? u2 : new Request(u2, input);
return nf.call(this, req, limited(req, plain.init)).then(function (res) {
if (!res || res.status !== 401) return res;
return res.clone().json().catch(function () { return null; }).then(function (j) {
if (!j || j.error !== "pin_required") return res;
try { if (typeof window.__bbLockShow === "function") window.__bbLockShow("Your unlock expired — enter your PIN"); } catch (_s) {}
window.__bbLockBlocked++;
throw new TypeError("Failed to fetch (engine locked: enter your PIN)");
});
});
};
})();
