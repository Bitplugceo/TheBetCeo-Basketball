/* PART of index.html. Inside installBBAutonomousLearner, piece 2 of 26. */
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
