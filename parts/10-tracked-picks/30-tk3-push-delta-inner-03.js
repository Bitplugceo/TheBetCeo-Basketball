/* PART of index.html. */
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
