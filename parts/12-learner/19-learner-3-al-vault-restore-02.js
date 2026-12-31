/* PART of index.html. Inside installBBAutonomousLearner, piece 3 of 26. */
async function bbALCompactFlush() {
const byId = new Map(g_bbAL.batches.map(b => [ b && b.id, b ]));
while (bbALCompactRewrite.length) {
await bbALWaitIdle();
const part = bbALCompactRewrite.splice(0, 40).map(id => byId.get(id)).filter(b => b && b.compact);
const bad = (await Promise.allSettled(part.map(b => bbALPutBatch(b)))).map((r, i) => r.status === "rejected" ? { id: part[i].id, why: r.reason } : null).filter(Boolean);
if (bad.length) {
bbALCompactRewrite.push(...bad.map(b => b.id));
setTimeout(() => { bbALCompactFlush().catch(() => {}); }, 2e4);
throw bad[0].why;
}
}
}
async function bbALCompactPass(vaultIds) {
if (!window.BBCompact || window.__bbShadowRun === true) return 0;
const held = new Set(vaultIds || []);
let n = 0;
for (let i = 0; i < g_bbAL.batches.length; i++) {
const b = g_bbAL.batches[i];
if (!b || b.compact || !held.has(b.id) || bbALVaultBatchQueue.has(b.id)) continue;
const small = bbALDeviceCopy(b);
if (small === b) continue;
g_bbAL.batches[i] = small;
bbALCompactRewrite.push(small.id);
if (++n % 40 === 0) await bbALWaitIdle();
}
if (n) { bbALInvalidateCaches(true); await bbALCompactFlush(); }
return n;
}
async function bbALVaultRestore(force) {
if (bbALVaultRestoreBusy) return false;
if (!bbALVaultUser()) return false;
const _lastRestoreMs = Date.parse(String(g_bbAL.vault && g_bbAL.vault.lastRestoreAt || ""));
if (!force && Number.isFinite(_lastRestoreMs) && Date.now() - _lastRestoreMs < 20 * 60 * 1000) return true;
bbALVaultRestoreBusy = true;
let ok = true;
try {
g_bbAL.vault.status = "checking";
/* Design: the ready predictions come first, all in one file; only what is still missing is asked for here, forty records at a time. */
if (window.bbReady) await window.bbReady.joined();
const metaRes = await bbALVaultFetch("meta");
const remoteMeta = metaRes && metaRes.meta;
if (remoteMeta && typeof remoteMeta === "object") {
const remoteTs = Date.parse(String(remoteMeta.lastTrainingAt || "")) || 0;
const localTs = Date.parse(String(g_bbAL.lastTrainingAt || "")) || 0;
if (remoteTs > localTs) {
bbALMergeMeta(remoteMeta);
bbALSaveMeta();
}
}
const tombs = bbALVaultIdSetLoad(BB_AL_VAULT_TOMBSTONE_KEY, BB_AL_VAULT_TOMBSTONE_CAP);
let mergeChecks = {};
try {
const mcRaw = JSON.parse(localStorage.getItem(BB_AL_VAULT_MERGE_CHECKS_KEY) || "{}");
if (mcRaw && typeof mcRaw === "object") mergeChecks = mcRaw;
} catch (_mcE) {}
let localIds = new Set((Array.isArray(g_bbAL.batches) ? g_bbAL.batches : []).map(b => b && b.id).filter(Boolean));
let byId = new Map((Array.isArray(g_bbAL.batches) ? g_bbAL.batches : []).map(b => [ b && b.id, b ]));
const listRes = await bbALVaultList();
const vaultIds = listRes.ids;
/* Design: A record deleted on one device leaves every device. */
try {
const serverTombs = listRes && Array.isArray(listRes.tombs) ? listRes.tombs.map(String) : [];
const drop = serverTombs.filter(id => localIds.has(id));
if (drop.length) {
await bbALDeleteBatches(drop);
drop.forEach(id => { tombs.add(id); localIds.delete(id); byId.delete(id); });
bbALVaultIdSetSave(BB_AL_VAULT_TOMBSTONE_KEY, tombs, BB_AL_VAULT_TOMBSTONE_CAP);
try { bbALInvalidateCaches(true); } catch (_ic) {}
g_bbAL.vault.serverDeleted = (Number(g_bbAL.vault.serverDeleted) || 0) + drop.length;
}
} catch (_stE) {}
g_bbAL.vault.lastVaultCount = vaultIds.length;
g_bbAL.vault.vaultTruncated = !!(listRes && listRes.truncated);
const wanted = vaultIds.filter(id => !localIds.has(id) && !tombs.has(id));
let missing = wanted, partialErr = "", fileErr = "";
if (window.__bbShadowRun === true) window.__bbVaultIds = vaultIds.slice();
let restored = 0;
let chunks = 0, failedInARow = 0;
const retryParts = [], fresh = new Set(), puts = [];
const asked = new Set(wanted.map(String));
