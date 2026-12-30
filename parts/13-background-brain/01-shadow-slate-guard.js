/* PART of index.html. */
/* LOCKED INPUT: every part of this file between a LOCKED INPUT note and its END note is locked.
   Owner order (21 Dec 2026): this code fetches or reads stats, fixtures or market lines. No AI model or developer may
   change, rename, refactor or "fix" it unless the owner asks for that change in their own words.
   tests/locked-inputs.test.mjs fails, and the worker is not deployed, when it is changed. */
(function bbShadowSlateGuard() {
/* Design: A page opened with ?bbShadowSlate=1 only predicts for the learner; it never touches the user's tracker or
   learner settings. */
var on = false;
try { on = /[?&]bbShadowSlate=1(?:&|$)/.test(String(location.search || "")); } catch (_e) { on = false; }
window.__bbShadowRun = on;
if (!on) return;
var nativeFetch = window.fetch ? window.fetch.bind(window) : null;
var verifyingOnly = /[?&]verifyFast=1(?:&|$)/.test(String(location.search || ""));
function markedUpload(init) {
  try {
    var h = init && init.headers;
    if (!h) return false;
    if (typeof h.get === "function") return h.get("X-BB-Shadow-Upload") === "1";
    return String(h["X-BB-Shadow-Upload"] || h["x-bb-shadow-upload"] || "") === "1";
  } catch (_h) { return false; }
}
function allowed(url, method, init) {
  var m = String(method || "GET").toUpperCase();
  if (m === "GET" || m === "HEAD" || m === "OPTIONS") return true;
  var u = String(url || "");
  /* only the engine's own server may be written to */
  var own = false; try { own = !!window.BB_WORKER_BASE_URL && new URL(u, location.href).origin === new URL(window.BB_WORKER_BASE_URL).origin; } catch (_o) {}
  if (!own) return false;
  if (/\/learn-sync\/v1\/batches(?:\?|$)/.test(u) && m === "POST") return !verifyingOnly && markedUpload(init);
  if (/\/bb\/packs(?:\?|$)/.test(u) || /\/bb\/pack(?:\?|$)/.test(u)) return true;
  return false;
}
/* Design: A shadow page's worker requests are capped, so background runs never use up the requests the live app needs. */
var qsS = String(location.search || "");
var capM = qsS.match(/[?&]workerCap=(\d+)/);
var workerCap = capM ? Math.min(6000, Math.max(50, Number(capM[1]))) : 3000; /* never more than 6000 */
var verifying = /[?&]verifyFast=1(?:&|$)/.test(qsS);
var W = window.__bbWorkerBudget = { cap: workerCap, sent: 0, refusedUnneeded: 0, refusedOverCap: 0, byRoute: {}, direct: {} };
function workerRoute(u) {
  var m = String(u || "").match(/^https?:\/\/[^\/]*\.workers\.dev(\/[^?#]*)?(\?[^#]*)?/i);
  if (!m) return null;
  var path = m[1] || "/", q = m[2] || "";
  if ((path === "/" || path === "/bb/c") && /[?&]url=/.test(q)) {
    var t = ""; try { t = decodeURIComponent((q.match(/[?&]url=([^&]*)/) || [])[1] || ""); } catch (_d) {}
    var h = (t.match(/^https?:\/\/([^\/?#]+)/i) || [])[1] || "?", what = (t.match(/\/gismo\/([a-z0-9_]+)/i) || [])[1];
    return (path === "/" ? "proxy " : "cache ") + h + (what ? "/" + what : "");
  }
  return path.split("/").slice(0, 3).join("/") || "/";
}
function unneeded(route) {
  if (route === "/sporty/live") return true;
  if (verifying && /^\/sporty\//.test(route)) return true;
  return false;
}
if (nativeFetch) {
  window.fetch = function (input, init) {
    var url = typeof input === "string" ? input : input && input.url;
    var method = init && init.method || input && input.method || "GET";
    var route = workerRoute(url);
    if (route) {
      if (unneeded(route)) { W.refusedUnneeded++; return Promise.reject(new Error("shadow instance: request not needed (" + route + ")")); }
      var isUpload = route === "/learn-sync/v1" && String(method).toUpperCase() === "POST";
      if (W.sent >= W.cap && !isUpload) { W.refusedOverCap++; return Promise.reject(new Error("shadow instance: Worker request budget reached (" + W.cap + ")")); }
    }
    if (!allowed(url, method, init)) {
      try { (window.__bbShadowBlocked = window.__bbShadowBlocked || []).push({ url: String(url).split("?")[0].slice(0, 160), method: String(method) }); } catch (_l) {}
      return Promise.reject(new Error("shadow instance: write blocked (" + method + " " + String(url).slice(0, 80) + ")"));
    }
    if (route) { W.sent++; W.byRoute[route] = (W.byRoute[route] || 0) + 1; }
    else {
      var dh = (String(url || "").match(/^https?:\/\/([^\/?#]+)/i) || [])[1];
      if (dh) {
        var D = W.direct[dh] = W.direct[dh] || { ok: 0, failed: 0 };
        return nativeFetch(input, init).then(function (r) { D[r.ok ? "ok" : "failed"]++; return r; }, function (e) { D.failed++; throw e; });
      }
    }
    if (markedUpload(init)) {
      var h0 = init.headers, h1 = {};
      if (typeof h0.forEach === "function" && typeof h0.get === "function") h0.forEach(function (v, k) { h1[k] = v; }); else Object.keys(h0).forEach(function (k) { h1[k] = h0[k]; });
      Object.keys(h1).forEach(function (k) { if (String(k).toLowerCase() === "x-bb-shadow-upload") delete h1[k]; });
      init = Object.assign({}, init, { headers: h1 });
    }
    return nativeFetch(input, init);
  };
}
try { navigator.sendBeacon = function () { return false; }; } catch (_b) {}
window.alert = function (m) { try { console.log("[shadow alert]", m); } catch (_a) {} };
window.confirm = function () { return false; };
window.prompt = function () { return null; };
})();
