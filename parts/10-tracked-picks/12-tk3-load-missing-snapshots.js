/* PART of index.html. */
async function bbTk3LoadMissingSnapshots() {
if (g_bbTk3SnapLoading) return g_bbTk3SnapLoading;
g_bbTk3SnapLoading = (async () => {
const m = g_bbTk3Manifest;
if (!m || !m.snaps) return 0;
const st = AppState.tracker.state || {};
const all = [ ...st.activePicks || [], ...st.archivedPicks || [] ];
const missing = all.filter(p => p && !p.snapshot && p._hasSnap && !bbTk3IsSettled(p));
const days = [ ...new Set(missing.map(bbTk3Day)) ].filter(d => m.snaps[d]);
const cacheRec = await bbTk3SnapCacheRead();
const packs = {};
const toFetch = [];
days.forEach(d => {
const c = cacheRec.days[d];
if (c && c.rev === m.snaps[d].rev && typeof c.text === "string") {
try {
packs[d] = JSON.parse(c.text);
return;
} catch (_p) {}
}
toFetch.push(d);
});
let cacheDirty = false;
for (const b of bbTk3Budget(toFetch, d => m.snaps[d].b, BB_TK3_SNAP_BUNDLE_BYTES)) {
g_bbTk3Stats.snapRequests++;
const {res: res, data: data} = await fetchTrackerJson(BB_TK3_BASE + "/snaps?days=" + encodeURIComponent(b.join(",")), {
method: "GET",
mode: "cors",
credentials: "omit",
cache: "no-store",
headers: getTrackerHeaders(false)
});
if (!res.ok || !data || !data.snaps) break;
b.forEach(d => {
if (!Object.prototype.hasOwnProperty.call(data.snaps, d)) return;
const _pack = data.snaps[d];
if (!_pack || typeof _pack !== "object" || Array.isArray(_pack)) return;
packs[d] = _pack;
cacheRec.days[d] = {
rev: m.snaps[d].rev,
text: JSON.stringify(_pack)
};
cacheDirty = true;
});
}
Object.keys(cacheRec.days).forEach(d => {
if (days.indexOf(d) >= 0) return;
delete cacheRec.days[d];
cacheDirty = true;
});
if (cacheDirty) await bbTk3SnapCacheWrite(cacheRec);
let n = 0;
const live = AppState.tracker.state || {};
[ ...live.activePicks || [], ...live.archivedPicks || [] ].forEach(p => {
if (!p || p.snapshot || !p._hasSnap) return;
const pk = packs[bbTk3Day(p)];
const s = pk && pk[bbTk3Key(p)];
if (s) {
p.snapshot = s;
n++;
}
});
g_bbTk3Stats.snapsAttached += n;
if (n) {
try {
await saveTrackerStateToLocal();
} catch (_s) { if (typeof trackerDebug === "function") trackerDebug("swallowed: saveTrackerLocal", { error: String(_s && _s.message || _s).slice(0, 200) }); }
}
return n;
})();
try {
return await g_bbTk3SnapLoading;
} finally {
g_bbTk3SnapLoading = null;
}
}
function bbTk3DeleteQueueKey() {
return "bb_tk3_delq:" + getTrackerUserKey();
}
let g_bbTk3DeleteQueueMemory = null;
let g_bbTk3DeleteQueueUser = "";
let g_bbTk3DeleteQueueWriteChain = Promise.resolve();
let g_bbTk3DeleteQueueHydratedUser = "";
function bbTk3NormalizeDeleteQueue(q) {
const out = [], seen = new Map;
(Array.isArray(q) ? q : []).forEach(item => {
if (!item || item.key == null || String(item.key) === "") return;
const key = String(item.key);
if (seen.has(key)) { const was = seen.get(key); if (!was.day && item.day) was.day = String(item.day); return; }
out.push({
key: key,
...item.day ? {
day: String(item.day)
} : {}
});
seen.set(key, out[out.length - 1]);
});
return out;
}
function bbTk3ReadDeleteQueue() {
const user = getTrackerUserKey();
if (g_bbTk3DeleteQueueUser === user && Array.isArray(g_bbTk3DeleteQueueMemory)) return g_bbTk3DeleteQueueMemory.slice();
try {
const q = JSON.parse(localStorage.getItem(bbTk3DeleteQueueKey()) || "[]");
return bbTk3NormalizeDeleteQueue(q);
} catch (_e) {
return [];
}
}
function bbTk3WriteDeleteQueue(q) {
const user = getTrackerUserKey(), normalized = bbTk3NormalizeDeleteQueue(q), json = JSON.stringify(normalized), key = bbTk3DeleteQueueKey(), known = g_bbTk3DeleteQueueHydratedUser === user;
g_bbTk3DeleteQueueUser = user;
g_bbTk3DeleteQueueMemory = normalized;
try {
localStorage.setItem(bbTk3DeleteQueueKey(), json);
} catch (_e) {
g_bbSyncRetryNeeded = true;
g_bbTk3Stats.lastError = "Delete queue localStorage write failed; IndexedDB backup is being used.";
}
g_bbTk3DeleteQueueWriteChain = g_bbTk3DeleteQueueWriteChain.catch(() => {}).then(async () => {
let items = normalized;
if (!known) {
const rec = await _bbIdbTx("readonly", store => store.get(key), 8e3), was = rec && rec.v === 1 && rec.user === user ? bbTk3NormalizeDeleteQueue(rec.items) : [];
items = bbTk3NormalizeDeleteQueue(was.concat(normalized));
if (was.length && g_bbTk3DeleteQueueUser === user && g_bbTk3DeleteQueueHydratedUser !== user) {
g_bbTk3DeleteQueueMemory = bbTk3NormalizeDeleteQueue(was.concat(g_bbTk3DeleteQueueMemory || []));
try { localStorage.setItem(key, JSON.stringify(g_bbTk3DeleteQueueMemory)); } catch (_e) { g_bbSyncRetryNeeded = true; }
}
}
return _bbIdbTx("readwrite", store => store.put({
v: 1,
user: user,
items: items,
updatedAt: Date.now()
}, key), 8e3);
}).catch(err => {
g_bbSyncRetryNeeded = true;
g_bbTk3Stats.lastError = "Delete queue IndexedDB persistence failed: " + String(err && err.message || err);
return false;
});
return true;
}
async function bbTk3EnsureDeleteQueueLoaded() {
const user = getTrackerUserKey();
if (g_bbTk3DeleteQueueHydratedUser === user) {
await g_bbTk3DeleteQueueWriteChain.catch(() => {});
return;
}
await g_bbTk3DeleteQueueWriteChain.catch(() => {});
let local = [];
try {
const raw = JSON.parse(localStorage.getItem("bb_tk3_delq:" + user) || "[]");
local = bbTk3NormalizeDeleteQueue(raw);
} catch (_e) {}
let durable = [];
try {
const rec = await _bbIdbTx("readonly", store => store.get("bb_tk3_delq:" + user), 8e3);
if (rec && rec.v === 1 && rec.user === user) durable = bbTk3NormalizeDeleteQueue(rec.items);
} catch (_e) {}
const merged = bbTk3NormalizeDeleteQueue(durable.concat(local, g_bbTk3DeleteQueueUser === user && g_bbTk3DeleteQueueMemory || [])); /* and what was deleted while this was read */
g_bbTk3DeleteQueueUser = user;
g_bbTk3DeleteQueueMemory = merged;
g_bbTk3DeleteQueueHydratedUser = user;
try {
localStorage.setItem("bb_tk3_delq:" + user, JSON.stringify(merged));
} catch (_e) {
g_bbSyncRetryNeeded = true;
}
if (merged.length !== durable.length || merged.length !== local.length) bbTk3WriteDeleteQueue(merged);
}
function bbTk3QueueDelete(pick, keys) {
try {
if (pick && bbIsPermaDeletedPick(pick)) return;
const day = pick ? bbTk3Day(pick) : null;
const want = pick ? [ pick.pickId, pick.signature ] : keys || [];
const q = bbTk3ReadDeleteQueue();
want.filter(Boolean).map(String).forEach(k => {
if (BB_PERMA_DELETED_PICK_IDS.has(k)) return;
const was = q.find(e => e.key === k);
if (was) { if (day && !was.day) was.day = String(day); return; }
q.push(day ? {
key: k,
day: day
} : {
key: k
});
});
bbTk3WriteDeleteQueue(q);
} catch (_e) {}
}
function bbTk3ServerIndex(only) {
const idx = new Map;
const cache = g_bbTk3Cache;
if (!cache) return idx;
for (const id in cache.chunks) {
if (only !== undefined && id !== only) continue;
const c = cache.chunks[id];
let memo = g_bbTk3HashMemo.get(id);
if (!memo || memo.rev !== c.rev || memo.n !== c.picks.length) {
const map = new Map;
c.picks.forEach(p => map.set(bbTk3Key(p), {
hash: bbTk3PickHash(p),
hasSnap: !!p._hasSnap,
chunk: id
}));
memo = {
rev: c.rev,
n: c.picks.length,
map: map
};
g_bbTk3HashMemo.set(id, memo);
}
memo.map.forEach((v, k) => idx.set(k, v));
}
return idx;
}
function bbTk3ApplyAccepted(cache, lean, hadSnap) {
const key = bbTk3Key(lean);
const day = bbTk3Day(lean);
[ "a:" + day, "r:" + day ].forEach(id => {
g_bbTk3HashMemo.delete(id);
const c = cache.chunks[id];
if (c) c.picks = c.picks.filter(p => bbTk3Key(p) !== key);
});
const id = (bbTk3IsSettled(lean) ? "r:" : "a:") + day;
if (!cache.chunks[id]) cache.chunks[id] = {
rev: 0,
picks: []
};
cache.chunks[id].picks.push(hadSnap ? {
...lean,
_hasSnap: true
} : lean);
}
window.primeTrackerStateForRun = async function primeTrackerStateForRun() {
let localState = window.__bbTrackerHydratedState || await (window.__bbTrackerHydrationPromise || bbStartTrackerHydrationBackground());
window.__bbTrackerHydratedState = null;
try {
const _liveNow = AppState.tracker.state;
/* Design: the copy from the storage is joined once; every later opening shows the picks that are already here. */
if (localState && localState === window.__bbTrackerJoinedState && _liveNow && !isTrackerStateMeaningfullyEmpty(_liveNow)) localState = null;
if (localState) window.__bbTrackerJoinedState = localState;
if (localState && _liveNow && !isTrackerStateMeaningfullyEmpty(_liveNow)) {
/* Design: joining and taking over are two pieces of work. A pick that was saved, settled or deleted between them is joined again, so it can not get lost. */
const _disk = localState, _look = bbTrackerLook().look;
localState = mergeTrackerStates(_liveNow, _disk);
if (window.bbBreath) await window.bbBreath();
if (AppState.tracker.state !== _liveNow || bbTrackerLook().look !== _look) localState = mergeTrackerStates(AppState.tracker.state, _disk);
} else if (!localState && _liveNow && !isTrackerStateMeaningfullyEmpty(_liveNow)) {
localState = _liveNow;
}
} catch (_pm) {
engineDebug("primeTrackerStateForRun: live/disk merge failed", {
error: _pm?.message || String(_pm)
});
}
if (localState) {
normalizeTrackerState(localState);
} else {
g_trackerState = createEmptyTrackerState();
rebuildTrackerDerivedState();
}
renderTrackedPicks();
await hydrateTrackedPicks(true);
g_trackerSaveFailureCount = 0;
};
function clearTrackerFollowupRefresh() {
if (g_trackerFollowupTimer) {
clearTimeout(g_trackerFollowupTimer);
g_trackerFollowupTimer = null;
}
}
function queueTrackerFollowupRefresh(delayMs = 1200) {
clearTrackerFollowupRefresh();
g_trackerFollowupTimer = setTimeout(() => {
g_trackerFollowupTimer = null;
throttledRefreshBackground(true);
}, delayMs);
}
function throttledRefreshBackground(force = false) {
const now = Date.now();
if (!force && now - _lastBackgroundSync < BACKGROUND_SYNC_THROTTLE_MS) return;
_lastBackgroundSync = now;
refreshTrackerInBackground(force);
}
