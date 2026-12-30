/* PART of index.html. */
(function() {
if (window.__BETCEO_WATCHDOG_LOADED) return;
window.__BETCEO_WATCHDOG_LOADED = true;
window.__BETCEO_ENGINE_BOOT_SEEN = false;
function spawnFatalTerminal(msg, file, line, col, stack) {
if (window.__BETCEO_FATAL_SHOWN || document.getElementById("fatalGodModeTerminal")) return; window.__BETCEO_FATAL_SHOWN = true; /* one screen, also when the page has no body yet */
const t = document.createElement("div");
t.id = "fatalGodModeTerminal";
t.style.cssText = "position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(0,0,0,0.98); z-index:2147483647; padding:20px; box-sizing:border-box; overflow-y:auto; font-family: ui-monospace, Consolas, monospace; color: #0f0;";
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({
"&": "&amp;",
"<": "&lt;",
">": "&gt;",
'"': "&quot;",
"'": "&#39;"
}[c]));
t.innerHTML = `\n      <div style="border:2px solid #ff5c61; background:#111; max-width:900px; margin:20px auto; box-shadow: 0 0 50px rgba(255, 0, 0, 0.3);">\n        <div style="background:#3b0000; color:#ff5c61; padding:15px; font-size:16px; font-weight:900; border-bottom:2px solid #ff5c61; display:flex; justify-content:space-between; text-transform:uppercase;">\n          <span>🚨 FATAL ENGINE CRASH</span>\n          <span>[SYSTEM LOCK]</span>\n        </div>\n        <div style="padding:25px;">\n          <div style="color:#ffcf73; margin-bottom:20px; font-size:14px; border-left: 3px solid #ffcf73; padding-left: 15px; font-weight:800;">\n            CATASTROPHIC ERROR: The engine parser died. The UI is disabled to protect your data.\n          </div>\n          <div style="display:grid; gap:12px; margin-bottom:25px;">\n            <div><strong style="color:#fff; text-transform:uppercase; font-size:11px;">Error Message:</strong><br><span style="color:#ff5c61; font-size:15px; font-weight:bold;">${esc(msg)}</span></div>\n            <div style="display:flex; gap:30px;">\n                <div><strong style="color:#fff; text-transform:uppercase; font-size:11px;">Line:</strong><br><span style="color:#0f0; font-size:18px; font-weight:900;">${esc(line)}</span></div>\n                <div><strong style="color:#fff; text-transform:uppercase; font-size:11px;">Column:</strong><br><span style="color:#0f0; font-size:18px; font-weight:900;">${esc(col)}</span></div>\n                <div><strong style="color:#fff; text-transform:uppercase; font-size:11px;">Source:</strong><br><span style="color:#aaa; font-size:13px;">${esc(file)}</span></div>\n            </div>\n          </div>\n          <strong style="color:#777; text-transform:uppercase; font-size:11px;">Debug Stack Trace:</strong>\n          <div style="background:#000; border: 1px solid #222; padding:15px; color:#555; margin-top:8px; white-space:pre-wrap; overflow-x:auto; font-size:11px; line-height:1.4;">${esc(stack || "Syntax Error: No trace available for parser death.")}</div>\n          <button onclick="location.reload()" style="margin-top:25px; background:#ff5c61; color:#fff; border:none; padding:12px 24px; font-weight:900; cursor:pointer; font-family:inherit; text-transform:uppercase;">Try Reboot</button>\n        </div>\n      </div>\n    `;
document.body ? document.body.appendChild(t) : document.addEventListener("DOMContentLoaded", () => document.body.appendChild(t));
}
function __betceoWatchdogError(e) {
if (e.message === "Script error." && e.lineno === 0) return;
const file = e.filename ? e.filename.split("/").pop() : "Inline Script";
const msg = String(e.message || "");
const isInitDeath = !window.__BETCEO_PAGE_LOADED && (e.error instanceof ReferenceError || !window.__BETCEO_ENGINE_BOOT_SEEN && (e.error instanceof SyntaxError || e.error instanceof TypeError || /^(Uncaught )?(SyntaxError|TypeError)/.test(msg)) || /is not defined|Cannot access .* before initialization|clampNumber/.test(msg));
if (!isInitDeath && e.error instanceof ReferenceError && typeof window.reportSoftFailure === "function") window.reportSoftFailure("runtime-reference-error", e.error);
if (isInitDeath && typeof spawnFatalTerminal === "function") {
spawnFatalTerminal(msg, file, e.lineno, e.colno, e.error && e.error.stack);
}
if (typeof window.engineDebug === "function") {
window.engineDebug("ENGINE BREAKDOWN", `${e.message} | Loc: ${file}:${e.lineno}`);
}
}
function __betceoWatchdogRejection(e) {
const err = e && e.reason;
const reason = err && err.message ? err.message : String(err);
const stack = err && err.stack ? err.stack : "No stack trace available";
const expected = !!(err && err.bbExpectedNetwork === true);
if (typeof window.engineDebug === "function") {
window.engineDebug("UNHANDLED PROMISE REJECTION", {
detail: reason,
stack: stack,
expected: expected
});
}
}
window.addEventListener("error", __betceoWatchdogError);
window.addEventListener("load", function() { setTimeout(function() { window.__BETCEO_PAGE_LOADED = true; }, 0); });
if (!window.__BB_GLOBAL_REJECTION_LISTENER__) {
window.__BB_GLOBAL_REJECTION_LISTENER__ = __betceoWatchdogRejection;
window.addEventListener("unhandledrejection", window.__BB_GLOBAL_REJECTION_LISTENER__);
}
const originalFetch = window.fetch;
window.fetch = async function() {
const args = arguments;
const first = args[0];
const url = typeof first === "string" ? first : first && first.url ? first.url : "";
try {
const res = await originalFetch.apply(this, args);
if (res && !res.ok) {
if (typeof window.engineDebug === "function") {
window.engineDebug("WATCHDOG FETCH non-ok", {
url: String(url).slice(0, 160),
status: res.status
});
}
}
return res;
} catch (err) {
if (typeof window.engineDebug === "function") {
window.engineDebug("WATCHDOG FETCH threw", {
url: String(url).slice(0, 160),
error: err && err.message ? err.message : String(err)
});
}
throw err;
}
};
/* Design: the clocks start only when the page has arrived completely, so a slow network is not taken for a crash. */
function whenLoaded(fn) { if (document.readyState === "loading") setTimeout(function() { whenLoaded(fn); }, 1000); else fn(); }
setTimeout(function() {
whenLoaded(function() {
if (!window.__BETCEO_ENGINE_BOOT_SEEN) {
spawnFatalTerminal("Engine boot timeout — main script did not mark BOOT_SEEN within 15s (likely a parse error earlier in the file).", "watchdog", 0, 0, null);
}
});
}, 15e3);
setTimeout(function() {
whenLoaded(function() {
if (window.__BETCEO_ENGINE_BOOT_SEEN && typeof window.runEngine !== "function") {
spawnFatalTerminal("Engine ready timeout — file parsed but runEngine was not defined.", "watchdog", 0, 0, null);
}
});
}, 2e4);
})();
