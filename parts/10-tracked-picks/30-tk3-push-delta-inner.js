/* PART of index.html. */
async function bbTk3PushDeltaInner(state, isExit) {
if (g_bbTk3Mode !== "v3" || !g_bbTk3Cache || !g_bbTk3Manifest) return null;
if (typeof bbTk3EnsureDeleteQueueLoaded === "function") await bbTk3EnsureDeleteQueueLoaded();
g_bbSyncRetryNeeded = false;
const cache = g_bbTk3Cache;
const _revBefore = g_bbTk3Manifest.rev;
let _revSteps = 0;
/* Design: each pick is compared with the server's copy; that is done in short pieces, except when the page is being left. */
const _breath = async () => { if (!isExit && window.bbBreath && window.bbBreath.due()) await window.bbBreath(); };
if (!isExit) for (const id in cache.chunks) { await _breath(); bbTk3ServerIndex(id); }
const idx = bbTk3ServerIndex();
const deletedList = Array.isArray(state.deletedSignatures) ? state.deletedSignatures : [];
const items = [], itemLimit = (isExit ? 58 * 1024 : BB_TK3_DELTA_BYTES) - 512;
const byteLength = value => {
const json = JSON.stringify(value);
try {
return (new TextEncoder).encode(json).byteLength;
} catch (_e) {
try {
return new Blob([ json ]).size;
} catch (_e2) {
return 9999999;
}
}
};
const _compare = p => {
if (!p || bbIsPermaDeletedPick(p) || bbTk3IsTomb(p) || isPickDeleted(p, deletedList)) return;
const key = bbTk3Key(p);
if (!key) return;
const lean = bbTk3LeanForUpload(p);
const srv = idx.get(key);
const hash = bbTk3PickHash(p);
const same = !!srv && srv.hash === hash;
const sendSnap = !isExit && !!p.snapshot && !(srv && srv.hasSnap);
if (same && !sendSnap) return;
const body = sendSnap ? {
...lean,
snapshot: p.snapshot
} : lean;
let size = byteLength(body);
let payload = body;
if (size > itemLimit) {
if (same) return; /* its details do not fit into one parcel; the rest is there already */
payload = lean;
size = byteLength(lean);
}
items.push({
key: key,
day: bbTk3Day(p),
lean: lean,
payload: payload,
size: size,
snap: payload !== lean
});
};
for (const p of [ ...state.activePicks || [], ...state.archivedPicks || [] ]) { await _breath(); _compare(p); }
const deletes = bbTk3ReadDeleteQueue().filter(d => d && d.key && !BB_PERMA_DELETED_PICK_IDS.has(String(d.key)));
if (!items.length && !deletes.length) return {
ok: true,
delta: 0
};
items.sort((a, b) => a.day < b.day ? -1 : a.day > b.day ? 1 : 0);
const chunkBytes = day => [ "a:" + day, "r:" + day ].reduce((s, id) => s + (g_bbTk3Manifest.chunks[id] && g_bbTk3Manifest.chunks[id].b || 0), 0);
const batches = [];
let cur = null;
const limit = isExit ? 58 * 1024 : BB_TK3_DELTA_BYTES;
items.forEach(it => {
const newDay = cur && !cur.days.has(it.day);
if (!cur || cur.picks.length >= BB_TK3_DELTA_MAX_PICKS || cur.picks.length && cur.bytes + it.size > limit || newDay && (cur.days.size >= BB_TK3_DELTA_MAX_DAYS || cur.cbytes + chunkBytes(it.day) > BB_TK3_DELTA_CHUNK_BYTES)) {
cur = {
picks: [],
days: new Set,
bytes: 200,
cbytes: 0
};
batches.push(cur);
}
if (!cur.days.has(it.day)) {
cur.days.add(it.day);
cur.cbytes += chunkBytes(it.day);
}
cur.picks.push(it);
cur.bytes += it.size + 1;
});
if (!batches.length) batches.push({
picks: [],
days: new Set,
bytes: 0,
cbytes: 0
});
const requestBatches = [];
const exitBudget = 58 * 1024;
const normalBudget = Math.min(Number(BB_TK3_DELTA_BYTES) || 48 * 1024, 120 * 1024);
let totalDeletesScheduled = 0;
if (isExit) {
const body = {
picks: [],
deletes: []
};
