/* PART of index.html. */
const BB_WNBA_FAMILY = new Set([ "wnba", "wnba_pre", "usa_wnba_commissioners_cup" ]);
function bbStrictFinite(v) {
if (typeof v === "number") return Number.isFinite(v);
if (typeof v !== "string") return false;
const text = v.trim();
if (!text || !/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(text)) return false;
return Number.isFinite(Number(text));
}
function cleanSeries(arr) {
return Array.isArray(arr) ? arr.map((value, originalIndex) => ({
value: value,
originalIndex: originalIndex
})).filter(x => bbStrictFinite(x.value)).map(x => ({
value: Number(x.value),
originalIndex: x.originalIndex
})) : [];
}
function _bbErfc(x) {
if (!Number.isFinite(x)) return NaN;
if (x < 0) return 2 - _bbErfc(-x);
if (x === 0) return 1;
if (x > 27) return 0;
if (x < 2) {
var x2 = x * x, term = x, sum = x;
for (var n = 1; n < 200; n++) {
term *= 2 * x2 / (2 * n + 1);
sum += term;
if (term < sum * 1e-17) break;
}
return 1 - 2 / Math.sqrt(Math.PI) * Math.exp(-x2) * sum;
}
var f = 0;
for (var k = 200; k >= 1; k--) f = k / 2 / (x + f);
return Math.exp(-x * x) / (Math.sqrt(Math.PI) * (x + f));
}
function _normalCdf(z) {
if (typeof z !== "number" || !Number.isFinite(z)) return NaN;
if (z === 0) return .5;
return z > 0 ? 1 - .5 * _bbErfc(z / Math.SQRT2) : .5 * _bbErfc(-z / Math.SQRT2);
}
if ("serviceWorker" in navigator) {
window.addEventListener("load", function() {
var _bbHadSwController = !!navigator.serviceWorker.controller;
navigator.serviceWorker.addEventListener("controllerchange", function() {
if (!_bbHadSwController) {
_bbHadSwController = true;
return;
}
try {
var btn = document.getElementById("bbSwReloadBtn");
if (!btn && document.body) {
btn = document.createElement("button");
btn.id = "bbSwReloadBtn";
btn.type = "button";
btn.textContent = "Update ready — reload";
btn.style.cssText = "position:fixed;bottom:16px;right:16px;z-index:99999;background:#d4af37;color:#111;border:none;padding:10px 14px;font-weight:900;cursor:pointer;border-radius:6px;box-shadow:0 2px 12px rgba(0,0,0,.4)";
btn.onclick = function() {
window.location.reload();
};
document.body.appendChild(btn);
}
} catch (_swBtnErr) {}
});
navigator.serviceWorker.register("sw-app.js?v=20261221b").then(function(reg) {
if (!reg) return;
var _lastSwCheck = 0;
window.__bbSwCheckUpdate = function() {
try {
var now = Date.now();
if (now - _lastSwCheck < 300000) return Promise.resolve(false);
_lastSwCheck = now;
var p = reg.update().then(function() {
var w = reg.waiting;
if (w) {
try {
w.postMessage({
type: "SKIP_WAITING"
});
} catch (_eW) {}
}
return true;
}).catch(function() {
return false;
});
return p;
} catch (_eU) {
return Promise.resolve(false);
}
};
window.__bbSwCheckUpdate();
document.addEventListener("visibilitychange", function() {
if (document.visibilityState === "visible") window.__bbSwCheckUpdate();
});
window.addEventListener("pageshow", function(e) {
if (e.persisted) window.__bbSwCheckUpdate();
});
if (reg.waiting) {
try {
reg.waiting.postMessage({
type: "SKIP_WAITING"
});
} catch (_e) {}
}
if (typeof engineDebug === "function") {
engineDebug("Service worker registered", {
scope: reg.scope
});
}
}).catch(function(err) {
if (typeof engineDebug === "function") {
engineDebug("Service worker registration failed (non-fatal)", {
error: err?.message || String(err)
});
}
});
});
}
