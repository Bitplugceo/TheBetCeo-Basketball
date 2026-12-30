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
const chosenItems = [];
for (const item of deletes) {
const trial = {
picks: body.picks,
deletes: body.deletes.concat([ item ])
};
if (byteLength(trial) <= exitBudget && new Set(trial.deletes.map(d => d.day).filter(Boolean)).size <= BB_TK3_DELTA_MAX_DAYS) body.deletes.push(item);
}
for (const item of items) {
const trial = {
picks: body.picks.concat([ item.payload ]),
deletes: body.deletes
};
/* the server takes a parcel of a few days only: the days of the deleted picks count too */
if (byteLength(trial) <= exitBudget && new Set(trial.deletes.map(d => d.day).concat(chosenItems.map(x => x.day), item.day).filter(Boolean)).size <= BB_TK3_DELTA_MAX_DAYS) {
body.picks.push(item.payload);
chosenItems.push(item);
}
}
if (body.deletes.length < deletes.length || chosenItems.length < items.length) g_bbSyncRetryNeeded = true;
requestBatches.push({
picks: chosenItems,
deletes: body.deletes,
prebuiltBody: body
});
totalDeletesScheduled = body.deletes.length;
} else {
batches.forEach(b => requestBatches.push({
picks: b.picks,
deletes: []
}));
let delChunk = [];
for (const item of deletes) {
const trial = {
picks: [],
deletes: delChunk.concat([ item ])
};
if (byteLength(trial) <= normalBudget && new Set(trial.deletes.map(d => d.day).filter(Boolean)).size <= BB_TK3_DELTA_MAX_DAYS) {
delChunk.push(item);
continue;
}
if (delChunk.length) requestBatches.push({
picks: [],
deletes: delChunk
});
delChunk = [];
const single = {
picks: [],
deletes: [ item ]
};
if (byteLength(single) <= normalBudget) delChunk.push(item); else g_bbSyncRetryNeeded = true;
}
if (delChunk.length) requestBatches.push({
picks: [],
deletes: delChunk
});
totalDeletesScheduled = requestBatches.reduce((sum, b) => sum + b.deletes.length, 0);
}
const refetch = new Set;
let _rdLastPostAt = 0;
for (let bi = 0; bi < requestBatches.length; bi++) {
const b = requestBatches[bi];
const body = b.prebuiltBody || {
picks: b.picks.map(it => it.payload)
};
if (!b.prebuiltBody && b.deletes.length) body.deletes = b.deletes;
const requestBudget = isExit ? exitBudget : normalBudget;
if (byteLength(body) > requestBudget) {
while (byteLength(body) > requestBudget && body.picks.length) {
body.picks.pop();
if (Array.isArray(b.picks) && b.picks.length) b.picks.pop();
g_bbSyncRetryNeeded = true;
}
while (byteLength(body) > requestBudget && body.deletes && body.deletes.length) {
body.deletes.pop();
g_bbSyncRetryNeeded = true;
}
if (byteLength(body) > requestBudget) {
g_bbSyncRetryNeeded = true;
continue;
}
}
if (bi > 0) {
const _rdGap = 1100 - (Date.now() - _rdLastPostAt);
if (_rdGap > 0) await new Promise(r => setTimeout(r, _rdGap));
}
_rdLastPostAt = Date.now();
g_bbTk3Stats.deltaPosts++;
g_bbTk3Stats.picksPosted += body.picks.length;
let res = null, data = null;
for (let _pushAttempt = 0; ; _pushAttempt++) {
({res: res, data: data} = await fetchTrackerJson(BB_TK3_BASE + "/delta", {
method: "POST",
body: JSON.stringify(body),
headers: getTrackerHeaders(true),
keepalive: !!isExit
}, BB_TRACKER_UPLOAD_TIMEOUT_MS));
const _srvErr = data && data.error ? String(data.error) : "";
const _transient = (res.status === 502 || res.status === 503 || res.status === 504 || res.status === 429) && _srvErr.indexOf("maintenance_") !== 0;
if (res.ok || !_transient || _pushAttempt >= 2 || isExit) break;
g_bbTk3Stats.lastError = "HTTP " + res.status + " " + (_srvErr || "no reason") + " (retry " + (_pushAttempt + 1) + ")";
await new Promise(r => setTimeout(r, 1500 * (_pushAttempt + 1)));
}
if (res.status === 409 && data && data.error === "not_migrated") {
g_bbTk3Mode = "legacy";
return null;
}
if (!res.ok || !data || !data.ok) {
const _srvDetail = data && data.error ? (String(data.error) + (data.detail ? " — " + String(data.detail).slice(0, 100) : "")) : "no reason given";
g_bbTk3Stats.lastError = "HTTP " + res.status + " " + _srvDetail;
g_trackerSaveFailureCount = (g_trackerSaveFailureCount || 0) + 1;
bbSetTrackerSyncError("server rejected the upload (HTTP " + res.status + " " + _srvDetail + ")");
if (!isExit) bbScheduleSyncRetry(); else g_bbSyncRetryNeeded = true;
return {
ok: false
};
}
const keptSet = new Set(data.kept || []);
const prevRevs = {};
Object.keys(data.chunks || {}).forEach(id => {
prevRevs[id] = cache.chunks[id] ? cache.chunks[id].rev : 0;
});
b.picks.forEach(it => {
if (!keptSet.has(it.key)) bbTk3ApplyAccepted(cache, it.lean, it.snap || idx.get(it.key) && idx.get(it.key).hasSnap);
});
if (body.deletes && body.deletes.length) {
const dk = new Set(body.deletes.map(d => String(d.key)));
for (const id in cache.chunks) cache.chunks[id].picks = cache.chunks[id].picks.filter(p => !dk.has(String(p.pickId)) && !dk.has(String(p.signature)));
bbTk3WriteDeleteQueue(bbTk3ReadDeleteQueue().filter(d => !dk.has(String(d.key))));
}
Object.entries(data.chunks || {}).forEach(([id, rev]) => {
if ((prevRevs[id] || 0) + 1 === rev) {
if (cache.chunks[id]) cache.chunks[id].rev = rev;
} else refetch.add(id);
});
keptSet.forEach(k => {
const row = idx.get(k);
if (row) refetch.add(row.chunk);
});
for (const id in cache.chunks) if (!cache.chunks[id].picks.length && !(data.manifest && data.manifest.chunks && data.manifest.chunks[id])) delete cache.chunks[id];
if (data.manifest && data.manifest.v === 3) {
if (data.manifest.rev !== g_bbTk3Manifest.rev) _revSteps++;
g_bbTk3Manifest = data.manifest;
g_bbTk3ServerTomb = new Set((data.manifest.tomb || []).map(String));
cache.manifestRev = data.manifest.rev;
}
await bbTk3CacheWrite(cache);
}
const m = g_bbTk3Manifest;
if (g_bbTk3MergedRev === _revBefore && !refetch.size && m.rev === _revBefore + _revSteps) g_bbTk3MergedRev = m.rev;
const ids = [ ...refetch ].filter(id => m.chunks[id]);
[ ...refetch ].filter(id => !m.chunks[id]).forEach(id => delete cache.chunks[id]);
if (ids.length && !isExit) {
try {
const got = await bbTk3FetchChunks(ids, m);
ids.forEach(id => {
cache.chunks[id] = {
rev: m.chunks[id].rev,
picks: got[id]
};
});
} catch (_rf) {
ids.forEach(id => {
if (cache.chunks[id]) cache.chunks[id].rev = -1;
});
}
} else if (ids.length) {
ids.forEach(id => {
if (cache.chunks[id]) cache.chunks[id].rev = -1;
});
}
await bbTk3CacheWrite(cache);
return {
ok: true,
delta: requestBatches.reduce((sum, b) => sum + b.picks.length, 0),
deletesScheduled: totalDeletesScheduled,
retryNeeded: !!g_bbSyncRetryNeeded
};
}
