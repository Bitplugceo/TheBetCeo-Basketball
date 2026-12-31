/* PART of index.html. */
async function bbTk3FetchServerStateInner(localState) {
const manifest = await bbTk3GetManifest();
if (!manifest) return null;
const user = getTrackerUserKey();
let cache = g_bbTk3Cache && g_bbTk3Cache.user === user ? g_bbTk3Cache : await bbTk3CacheRead();
if (!cache) {
cache = {
user: user,
manifestRev: 0,
chunks: {}
};
g_bbTk3Stats.fullDownloads++;
}
const ids = Object.keys(manifest.chunks || {});
const need = ids.filter(id => !cache.chunks[id] || cache.chunks[id].rev !== manifest.chunks[id].rev);
const removed = Object.keys(cache.chunks).filter(id => !manifest.chunks[id]);
let changed = removed.length > 0;
removed.forEach(id => delete cache.chunks[id]);
if (need.length) {
const got = await bbTk3FetchChunks(need, manifest);
need.forEach(id => {
cache.chunks[id] = {
rev: manifest.chunks[id].rev,
picks: got[id]
};
});
changed = true;
}
if (cache.manifestRev !== manifest.rev) {
cache.manifestRev = manifest.rev;
changed = true;
}
g_bbTk3Cache = cache;
if (changed) try { await bbTk3CacheWrite(cache); } catch (_full) { engineDebug("the copy of the server's picks could not be kept", { error: _full?.message || String(_full) }); }
const st = bbTk3CachedStateFrom(cache);
const snapByKey = new Map;
[ AppState.tracker.state, localState ].forEach(s => {
if (!s) return;
[ ...s.archivedPicks || [], ...s.activePicks || [] ].forEach(p => {
const key = p && p.snapshot ? bbTk3Key(p) : "";
if (key) snapByKey.set(key, p.snapshot);
});
});
const withSnap = p => {
const s = snapByKey.get(bbTk3Key(p));
return s ? {
...p,
snapshot: s
} : p;
};
const ms = manifest.stats || {};
const serverState = {
activePicks: st.activePicks.map(withSnap),
archivedPicks: st.archivedPicks.map(withSnap),
stats: {
total: ms.total || 0,
settled: ms.settled || 0,
wins: ms.wins || 0,
losses: ms.losses || 0,
pushes: ms.pushes || 0
},
updatedAt: manifest.updatedAt || null
};
setTimeout(() => {
bbTk3LoadMissingSnapshots().catch(() => {});
}, 0);
try {
bbSyncRetryIfNeeded();
} catch (_phR) {}
return {
res: {
ok: true,
status: 200
},
data: {
ok: true,
state: serverState
}
};
}
async function bbTk3PushDelta(state, isExit) {
return bbTk3Serialize(() => bbTk3PushDeltaInner(state, isExit));
}
