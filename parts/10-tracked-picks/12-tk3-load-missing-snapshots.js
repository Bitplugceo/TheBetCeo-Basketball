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
