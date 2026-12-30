/* PART of index.html. */
function withTrackerCacheBust(url) {
try {
const u = new URL(url, window.location.href);
u.searchParams.set("_build", APP_BUILD_VERSION);
u.searchParams.set("_ts", String(Date.now()));
return u.toString();
} catch (err) {
const joiner = String(url).includes("?") ? "&" : "?";
return String(url) + joiner + "_build=" + encodeURIComponent(APP_BUILD_VERSION) + "&_ts=" + Date.now();
}
}
async function fetchTrackerJson(url, options = {}, timeoutMs = TRACKER_NETWORK_TIMEOUT_MS) {
const _budget = Number.isFinite(Number(timeoutMs)) && Number(timeoutMs) > 0 ? Number(timeoutMs) : TRACKER_NETWORK_TIMEOUT_MS;
const _deadline = Date.now() + _budget;
const method = String(options?.method || "GET").toUpperCase();
const joiner = url.includes("?") ? "&" : "?";
let finalUrl = url + `${joiner}user=${encodeURIComponent(getTrackerUserKey())}`;
if (method === "GET") {
finalUrl = withTrackerCacheBust(finalUrl);
}
function _armedFetch() {
const remaining = _deadline - Date.now();
const ctrl = new AbortController;
if (remaining <= 0) {
ctrl.abort();
return {
ctrl: ctrl,
timer: null,
promise: fetch(finalUrl, {
...options,
cache: "no-store",
signal: ctrl.signal
})
};
}
const timer = setTimeout(() => ctrl.abort(), remaining);
return {
ctrl: ctrl,
timer: timer,
promise: fetch(finalUrl, {
...options,
cache: "no-store",
signal: ctrl.signal
})
};
}
let _attempt = _armedFetch();
try {
let res;
try {
res = await _attempt.promise;
} catch (fetchErr) {
if (fetchErr.name === "DataCloneError" || String(fetchErr).includes("clone")) {
clearTimeout(_attempt.timer);
_attempt = _armedFetch();
res = await _attempt.promise;
} else {
throw fetchErr;
}
}
const text = await res.text();
let data = null;
try {
data = text ? JSON.parse(text) : null;
} catch (err) {
if (res.ok) throw new Error("Tracker returned invalid JSON");
}
return {
res: res,
data: data
};
} finally {
clearTimeout(_attempt.timer);
}
}
async function bbTk3FetchChunks(ids, manifest) {
const got = {};
const bundles = bbTk3Budget(ids, id => manifest.chunks[id] && manifest.chunks[id].b || 1, BB_TK3_BUNDLE_BYTES);
const maxConcurrent = Math.min(3, bundles.length);
let nextBundle = 0, firstError = null;
const workers = Array.from({ length: maxConcurrent }, async () => {
while (!firstError) {
const index = nextBundle++;
if (index >= bundles.length) return;
const b = bundles[index];
try {
g_bbTk3Stats.chunkRequests++;
const result = await fetchTrackerJson(BB_TK3_BASE + "/chunks?ids=" + encodeURIComponent(b.join(",")), {
method: "GET",
mode: "cors",
credentials: "omit",
cache: "no-store",
headers: getTrackerHeaders(false)
});
if (!result.res.ok || !result.data || !result.data.chunks) throw new Error("chunk download failed (HTTP " + result.res.status + ")");
b.forEach(id => {
if (!Array.isArray(result.data.chunks[id])) throw new Error("tracker chunk missing from response: " + id);
got[id] = result.data.chunks[id];
});
g_bbTk3Stats.chunkIdsFetched += b.length;
} catch (e) {
if (!firstError) firstError = e;
return;
}
}
});
await Promise.all(workers);
if (firstError) throw firstError;
return got;
}
var bbTk3Serial = Promise.resolve();
function bbTk3Serialize(task) {
const run = bbTk3Serial.catch(() => {}).then(task);
bbTk3Serial = run.then(() => {}, () => {});
return run;
}
async function bbTk3FetchServerState(localState) {
return bbTk3Serialize(async () => {
try {
return await bbTk3FetchServerStateInner(localState);
} catch (e) {
try {
g_bbTk3Cache = await bbTk3CacheRead();
} catch (_re) {}
throw e;
}
});
}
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
