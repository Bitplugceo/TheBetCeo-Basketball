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
function bbIRProgressStripHtml() {
try {
if (typeof bbIRServerStatus === "function") bbIRServerStatus();
const cached = window.__bbIRServerStatusCache;
const body = cached && cached.body && cached.body.repair ? cached.body.repair : null;
let srv = "checking\u2026";
if (body && !body.error) {
const idx = Number(body.idxCursor || 0), q = Number(body.queueDepth || 0), pct = q > 0 ? Math.round(idx / q * 100) : 0;
const rc = body.counts || {};
srv = bbALEscape(String(body.phase || "idle").toUpperCase()) + " \u00b7 " + idx + "/" + q + " indexed (" + pct + "%) \u00b7 twins " + Number(rc.twinsWritten || 0) + " \u00b7 markets repaired " + Number(rc.repaired || 0) + " \u00b7 mismatches " + Number(rc.mismatches || 0);
} else if (body && body.error) srv = "unavailable: " + bbALEscape(String(body.error));
let loc = "";
try {
const st = typeof bbIRLoadState === "function" ? bbIRLoadState() : null;
if (st) {
const c = st.counts || {};
loc = " \u00b7 This device: roles recovered " + Number(c.rolesRecovered || 0) + " \u00b7 kickoffs recovered " + Number(c.kickoffsRecovered || 0) + " \u00b7 inputs repaired " + Number(c.marketsRepaired || 0);
}
} catch (_lE) {}
return '<div class="muted" data-bb-repair-strip><b>Data repair</b> \u2014 Worker 24/7: ' + srv + loc + '</div>';
} catch (_e) {
return "";
}
}
window.bbIRProgressStripHtml = bbIRProgressStripHtml;
let bbIRTwinBusy = false;
const bbIRTwinChecked = new Set();
async function bbIRPullTwins() {
if (bbIRTwinBusy) return;
try {
if (typeof bbALVaultUser !== "function" || !bbALVaultUser()) return;
bbIRTwinBusy = true;
const idsRes = await bbALVaultFetch("batches?repairedids=1");
const ids = idsRes && Array.isArray(idsRes.repairedIds) ? idsRes.repairedIds : [];
if (!ids.length) return;
const byId = new Map((g_bbAL.batches || []).map(b => [ b && b.id, b ]));
const todo = [];
ids.forEach(id => {
const lb = byId.get(id);
if (!lb || bbIRTwinChecked.has(String(id))) return;
/* asked for once more when a market with a result has no repaired copy yet */
if (lb._twinMergedAt && !(lb.markets || []).some(m => m && m.actualValue != null && !m.repairedInputs && !(Date.parse(m.settledAt || "") < Date.parse(lb._twinMergedAt) - 864e5))) return;
todo.push(String(id));
});
if (!todo.length) return;
const want = todo.slice(0, 40);
const res = await bbALVaultFetch("batches?repaired=1&compact=1&ids=" + encodeURIComponent(want.join(",")));
const rows = res && Array.isArray(res.rows) ? res.rows : [];
want.forEach(id => bbIRTwinChecked.add(id));
let merged = 0;
rows.forEach(twin => {
const lb = byId.get(twin && twin.id);
if (!lb || !Array.isArray(twin.markets)) return;
let touched = false;
twin.markets.forEach(tm => {
if (!tm || !tm.repairedInputs || Number(tm.repairedInputs.version || 0) < 1) return;
const local = (Array.isArray(lb.markets) ? lb.markets : []).find(m => m && String(m.id || "") === String(tm.id || ""));
if (!local) return;
if (local.repairedInputs && Number(local.repairedInputs.version || 0) >= Number(tm.repairedInputs.version || 0)) return;
local.repairedInputs = tm.repairedInputs;
touched = true;
merged++;
});
if (touched) {
lb._twinMergedAt = new Date().toISOString();
try { bbALSaveBatch(lb); } catch (_sE) {}
}
});
if (merged > 0) {
try { bbALInvalidateCaches(); } catch (_iE) {}
try { if (typeof window.renderConfigsPanel === "function") window.renderConfigsPanel(); } catch (_rE) {}
}
} catch (_e) {} finally {
bbIRTwinBusy = false;
}
}
window.bbIRPullTwins = bbIRPullTwins;
/* Design: the learner's state is sent only when more than its notice or its save time changed; opening the app used to send the same state four times in half a minute. */
let bbALVaultMetaSent = "";
function bbALVaultMetaSig(meta) { try { return JSON.stringify(meta, (k, v) => k === "lastNotice" || k === "savedAt" || k === "updatedAt" ? undefined : v); } catch (_e) { return ""; } }
function bbALVaultQueueMeta(meta) {
if (!bbALVaultUser()) return;
if (!bbALVaultMetaPending && meta && bbALVaultMetaSent && bbALVaultMetaSig(meta) === bbALVaultMetaSent) return;
bbALVaultMetaPending = meta || null;
if (bbALVaultMetaTimer == null) bbALVaultMetaTimer = setTimeout(bbALVaultFlush, BB_AL_VAULT_META_DEBOUNCE_MS);
}
function bbALVaultQueueBatch(batch) {
if (!bbALVaultUser() || !batch || !batch.id) return;
bbALVaultBatchQueue.add(batch.id);
if (bbALVaultBatchTimer == null) bbALVaultBatchTimer = setTimeout(bbALVaultFlush, BB_AL_VAULT_BATCH_FLUSH_MS);
}
function bbALVaultQueueDelete(ids) {
if (!bbALVaultUser() || !ids || !ids.length) return;
ids.forEach(id => {
if (id) bbALVaultDeleteQueue.push(String(id));
});
try {
const tombs = bbALVaultIdSetLoad(BB_AL_VAULT_TOMBSTONE_KEY, BB_AL_VAULT_TOMBSTONE_CAP);
ids.forEach(id => {
if (id) tombs.add(String(id));
});
bbALVaultIdSetSave(BB_AL_VAULT_TOMBSTONE_KEY, tombs, BB_AL_VAULT_TOMBSTONE_CAP);
} catch (_te) {}
if (bbALVaultDeleteTimer == null) bbALVaultDeleteTimer = setTimeout(bbALVaultFlush, BB_AL_VAULT_META_DEBOUNCE_MS);
}
function bbALVaultPartitions(rows) {
const parts = [];
parts.tooBig = [];
let cur = [], curBytes = 0;
rows.forEach(row => {
let bytes = 0;
try {
bytes = new TextEncoder().encode(JSON.stringify(row)).length;
} catch (_e) {
bytes = 0;
}
if (bytes > BB_AL_VAULT_MAX_PUSH_BYTES) { parts.tooBig.push(row); return; }
if (cur.length && (cur.length >= BB_AL_VAULT_MAX_PUSH_ROWS || curBytes + bytes > BB_AL_VAULT_MAX_PUSH_BYTES)) {
parts.push(cur);
cur = [];
curBytes = 0;
}
cur.push(row);
curBytes += bytes;
});
if (cur.length) parts.push(cur);
return parts;
}
function bbALVaultFlush() {
bbALVaultMetaTimer = null;
bbALVaultBatchTimer = null;
bbALVaultDeleteTimer = null;
bbALVaultChain = bbALVaultChain.then(function() {
return bbALVaultFlushRun();
}).catch(function(_e) {});
}
async function bbALVaultFlushRun() {
let flushError = "";
const meta = bbALVaultMetaPending;
bbALVaultMetaPending = null;
const batchIds = Array.from(bbALVaultBatchQueue);
bbALVaultBatchQueue.clear();
const delIds = bbALVaultDeleteQueue.splice(0);
if (meta) {
try {
await bbALVaultFetch("meta", {
method: "POST",
body: JSON.stringify({
meta: meta
})
});
bbALVaultMetaSent = bbALVaultMetaSig(meta);
g_bbAL.vault.lastPushAt = bbALNowIso();
g_bbAL.vault.lastError = "";
g_bbAL.vault.status = "synced";
} catch (e) {
const remoteMeta = e && e.vaultStatus === 409 && e.vaultJson ? e.vaultJson.meta : null;
if (remoteMeta && typeof remoteMeta === "object") {
if ((Date.parse(String(remoteMeta.lastTrainingAt || "")) || 0) > (Date.parse(String(meta.lastTrainingAt || "")) || 0)) {
bbALMergeMeta(remoteMeta);
bbALSaveMeta();
} else {
g_bbAL.vault.lastPushAt = bbALNowIso();
g_bbAL.vault.lastError = "";
g_bbAL.vault.status = "synced";
}
} else {
if (!bbALVaultMetaPending) bbALVaultMetaPending = meta;
flushError = g_bbAL.vault.lastError = String(e && e.message || e);
g_bbAL.vault.status = "push failed";
}
}
}
if (batchIds.length) {
const byId = new Map((Array.isArray(g_bbAL.batches) ? g_bbAL.batches : []).map(b => [ b && b.id, b ]));
const rows = batchIds.map(id => byId.get(id)).filter(Boolean);
const parts = bbALVaultPartitions(rows);
for (let i = 0; i < parts.length; i++) {
try {
await bbALVaultFetch("batches", {
method: "POST",
body: JSON.stringify({
rows: parts[i]
})
});
g_bbAL.vault.lastPushAt = bbALNowIso();
g_bbAL.vault.lastError = "";
g_bbAL.vault.status = "synced";
} catch (e) {
parts[i].forEach(b => bbALVaultBatchQueue.add(b.id));
flushError = g_bbAL.vault.lastError = String(e && e.message || e);
g_bbAL.vault.status = "push failed";
}
}
if (parts.tooBig.length) g_bbAL.vault.lastError = parts.tooBig.length + " saved prediction(s) are too large for the cloud copy and stay on this device only";
}
if (delIds.length) {
for (let i = 0; i < delIds.length; i += 200) {
const part = delIds.slice(i, i + 200);
try {
await bbALVaultFetch("delete", {
method: "POST",
body: JSON.stringify({
ids: part
})
});
g_bbAL.vault.lastPushAt = bbALNowIso();
} catch (e) {
bbALVaultDeleteQueue.push(...part);
flushError = g_bbAL.vault.lastError = String(e && e.message || e);
g_bbAL.vault.status = "push failed";
}
}
}
/* one part that failed is not hidden by a later one that arrived */
if (flushError) { g_bbAL.vault.status = "push failed"; g_bbAL.vault.lastError = flushError; }
}
