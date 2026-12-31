/* PART of index.html. Inside installBBAutonomousLearner, piece 2 of 26. */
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
