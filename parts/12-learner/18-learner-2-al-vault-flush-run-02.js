/* PART of index.html. Inside installBBAutonomousLearner, piece 2 of 26. */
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
