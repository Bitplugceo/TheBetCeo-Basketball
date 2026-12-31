/* PART of index.html. Inside installBBAutonomousLearner, piece 2 of 26. */
async function bbALVaultFetch(sub, opts) {
const u = bbALVaultUser();
if (!u) throw new Error("vault user unavailable");
const init = {
method: opts && opts.method || "GET",
headers: {
"X-Engine-User": u
}
};
if (opts && opts.body) {
init.body = opts.body;
init.headers["Content-Type"] = "application/json";
}
const ctl = typeof AbortController === "function" ? new AbortController() : null;
let to = null;
if (ctl) {
init.signal = ctl.signal;
to = setTimeout(function() {
try {
ctl.abort();
} catch (_e) {}
}, BB_AL_VAULT_TIMEOUT_MS);
}
try {
const res = await fetch(bbALVaultUrl(sub), init);
const text = await res.text();
let json = null;
try {
json = JSON.parse(text);
} catch (_e) {}
if (!res.ok) {
const err = new Error("vault http " + res.status + (json && json.error ? " " + json.error : ""));
err.vaultStatus = res.status;
err.vaultJson = json;
throw err;
}
return json || {};
} finally {
if (to) clearTimeout(to);
}
}
const BB_IR_SERVER_ENABLE_KEY = "BB_IR_SERVER_ENABLE_AT_V1";
async function bbIRServerEnable(force) {
try {
if (!bbALVaultUser()) return false;
const last = Number(localStorage.getItem(BB_IR_SERVER_ENABLE_KEY) || 0);
if (!force && Date.now() - last < 24 * 60 * 60 * 1000) return false;
await bbALVaultFetch("repair", {
method: "POST",
body: JSON.stringify({
enabled: true
})
});
/* the time is kept only when the server has taken the request */
localStorage.setItem(BB_IR_SERVER_ENABLE_KEY, String(Date.now()));
window.__bbIRServerStatusCache = null;
return true;
} catch (_e) {
return false;
}
}
function bbIRServerCardRow() {
try {
if (!bbALVaultUser()) return "";
if (typeof bbIRServerStatus === "function") bbIRServerStatus();
const row = (a, b) => '<div class="row"><span>' + a + "</span><span>" + b + "</span></div>";
const label = "Worker repair (24/7, runs app-closed)";
const cached = window.__bbIRServerStatusCache;
const body = cached && cached.body && cached.body.repair ? cached.body.repair : null;
if (!body) return row(label, "checking\u2026");
if (body.error) return row(label, "unavailable: " + bbALEscape(String(body.error)));
const rc = body.counts || {};
return row(label, bbALEscape(String(body.phase || "idle").toUpperCase()) + " \u00b7 queue " + Number(body.queueDepth || 0) + " \u00b7 twins written " + Number(rc.twinsWritten || 0) + " \u00b7 markets repaired " + Number(rc.repaired || 0) + " \u00b7 mismatches " + Number(rc.mismatches || 0) + (body.lastError ? " \u00b7 last error: " + bbALEscape(String(body.lastError)) : ""));
} catch (_e) {
return "";
}
}
window.bbIRServerCardRow = bbIRServerCardRow;
async function bbIRServerStatus() {
const cached = window.__bbIRServerStatusCache;
if (cached && Date.now() - cached.at < 60000) return cached.body;
try {
if (!bbALVaultUser()) return null;
const body = await bbALVaultFetch("repair");
window.__bbIRServerStatusCache = {
at: Date.now(),
body: body
};
return body;
} catch (_e) {
return null;
}
}
