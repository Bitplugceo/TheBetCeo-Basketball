/* PART of index.html. */
async function bbTk3CacheWrite(cache) {
try {
const chunks = {};
for (const id in cache.chunks) chunks[id] = {
rev: cache.chunks[id].rev,
text: JSON.stringify(cache.chunks[id].picks)
};
const rec = {
v: 1,
user: cache.user,
manifestRev: cache.manifestRev || 0,
chunks: chunks,
savedAt: (new Date).toISOString()
};
await _bbIdbTx("readwrite", store => {
store.put(rec, bbTk3CacheKey("chunks"));
return null;
}, 8e3);
return true;
} catch (err) {
trackerDebug("tk3 cache write failed (next open will re-download)", {
error: String(err && err.message || err)
});
return false;
}
}
async function bbTk3SnapCacheRead() {
try {
const raw = await _bbIdbTx("readonly", store => store.get(bbTk3CacheKey("snaps")), 6e3);
return raw && raw.v === 1 && raw.days && typeof raw.days === "object" ? raw : {
v: 1,
days: {}
};
} catch (_e) {
return {
v: 1,
days: {}
};
}
}
async function bbTk3SnapCacheWrite(rec) {
try {
await _bbIdbTx("readwrite", store => {
store.put(rec, bbTk3CacheKey("snaps"));
return null;
}, 8e3);
} catch (_e) {}
}
function bbTk3CachedStateFrom(cache) {
const act = [], arc = [];
for (const id in cache.chunks) {
const target = id.charAt(0) === "r" ? arc : act;
cache.chunks[id].picks.forEach(p => {
if (!bbTk3IsTomb(p) && !bbIsPermaDeletedPick(p)) target.push(p);
});
}
return {
activePicks: act,
archivedPicks: arc
};
}
async function bbTk3GetManifest() {
g_bbTk3Stats.manifestFetches++;
const {res: res, data: data} = await fetchTrackerJson(BB_TK3_BASE + "/manifest", {
method: "GET",
mode: "cors",
credentials: "omit",
cache: "no-store",
headers: getTrackerHeaders(false)
});
/* a refusal says nothing about the kind of server: it is asked again later */
if (!res.ok) throw new Error("fetch of the server's list of picks failed: HTTP " + res.status);
if (!data || data.v !== 3 || data.notMigrated || !data.chunks || typeof data.chunks !== "object" || Array.isArray(data.chunks)) {
g_bbTk3Mode = "legacy";
return null;
}
g_bbTk3Mode = "v3";
g_bbTk3Manifest = data;
g_bbTk3ServerTomb = new Set(Array.isArray(data.tomb) ? data.tomb.map(String) : []);
return data;
}
async function bbTk3DetectMode() {
if (g_bbTk3Mode) return g_bbTk3Mode;
try {
await bbTk3GetManifest();
} catch (_e) {
return null;
}
return g_bbTk3Mode;
}
