/* PART of index.html. */
var g_bbRdSaveHold = null;
async function forceTrackerSaveNow(coveragePicks = []) {
if (g_bbRdSaveHold) {
g_bbRdSaveHold.count++;
if (Array.isArray(coveragePicks) && coveragePicks.length) g_bbRdSaveHold.picks.push(...coveragePicks);
return;
}
clearTrackerFollowupRefresh();
if (g_trackerSaveTimer) {
clearTimeout(g_trackerSaveTimer);
g_trackerSaveTimer = null;
}
AppState.tracker.state.updatedAt = (new Date).toISOString();
await saveTrackerStateToLocal();
g_trackerSaveVersion = Math.max(g_trackerSaveVersion + 1, g_trackerPersistedVersion + 1);
try {
await flushTrackerSave();
} catch (err) {
console.error("[BB Engine] forceTrackerSaveNow failed", err);
}
if (Array.isArray(coveragePicks) && coveragePicks.length) {
const coverage = repairMissingTrackerCoverage(coveragePicks);
if (coverage.repaired > 0) {
try {
await saveTrackerStateToLocal();
await flushTrackerSave();
} catch (err) {
engineDebug("tracker coverage repair save failed", {
error: err?.message || String(err),
repaired: coverage.repaired
});
}
}
}
}
var BB_TK3_BASE = TRACKER_API_URL + "/v3";
var BB_TK3_BUNDLE_BYTES = 256 * 1024;
var BB_TK3_SNAP_BUNDLE_BYTES = 400 * 1024;
var BB_TK3_DELTA_BYTES = 60 * 1024;
var BB_TK3_DELTA_CHUNK_BYTES = 256 * 1024;
var BB_TK3_DELTA_MAX_PICKS = 30;
var BB_TK3_DELTA_MAX_DAYS = 2;
var BB_TK3_IDS_PER_GET = 40;
var g_bbTk3Mode = null;
var g_bbTk3Manifest = null;
var g_bbTk3Cache = null;
var g_bbTk3MergedRev = null;
var g_bbTk3ServerTomb = new Set;
var g_bbTk3HashMemo = new Map;
var g_bbTk3SnapLoading = null;
var g_bbTk3Stats = {
manifestFetches: 0,
fullDownloads: 0,
chunkRequests: 0,
chunkIdsFetched: 0,
deltaPosts: 0,
picksPosted: 0,
snapRequests: 0,
snapsAttached: 0,
cacheLoaded: false,
cacheCorrupt: false,
cacheReadFailed: false,
seededFromCache: false,
lastError: null
};
function bbTk3Day(p) {
const s = String(p && (p.createdAt || p.eventDate) || "");
if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
const t = Date.parse(s);
return bbStrictFinite(t) ? new Date(t).toISOString().slice(0, 10) : "0000-00-00";
}
function bbTk3IsSettled(p) {
const st = String(p && p.resultStatus || "").toLowerCase();
return st !== "" && st !== "pending";
}
function bbTk3Key(p) {
return p ? String(p.pickId || p.signature || "") : "";
}
function bbTk3CacheKey(kind) {
return "bb_tk3:" + getTrackerUserKey() + ":" + kind;
}
function bbTk3Stable(v) {
if (v === null || typeof v !== "object") return JSON.stringify(v === undefined ? null : v);
if (Array.isArray(v)) return "[" + v.map(bbTk3Stable).join(",") + "]";
const ks = Object.keys(v).filter(k => v[k] !== undefined).sort();
return "{" + ks.map(k => JSON.stringify(k) + ":" + bbTk3Stable(v[k])).join(",") + "}";
}
function bbTk3HashStr(s) {
let h = 2166136261;
for (let i = 0; i < s.length; i++) {
h ^= s.charCodeAt(i);
h = Math.imul(h, 16777619);
}
return (h >>> 0).toString(36) + ":" + s.length;
}
function bbTk3LeanForUpload(p) {
const o = {};
let bytes = 2;
for (const k in p) {
if (k === "snapshot" || k.charCodeAt(0) === 95) continue;
if (BB_TRACKER_HEAVY_FIELDS.indexOf(k) >= 0 || BB_TRACKER_UPLOAD_DROP.has(k)) continue;
const must = /^(?:pickId|signature|createdAt|eventDate)$/.test(k), v = !must && typeof p[k] === "string" && p[k].length > 2048 ? p[k].slice(0, 2048) : p[k];
let size = 0;
try { size = k.length + String(JSON.stringify(v)).length + 4; } catch (_e) { continue; }
if (!must && bytes + size > 45e3) continue;
bytes += size;
o[k] = v;
}
return o;
}
function bbTk3PickHash(p) {
let q = p;
try {
q = ensureTrackedPickKeys(p);
} catch (_e) {}
return bbTk3HashStr(bbTk3Stable(bbTk3LeanForUpload(q)));
}
function bbTk3IsTomb(p) {
if (!g_bbTk3ServerTomb || !g_bbTk3ServerTomb.size || !p) return false;
return p.pickId && g_bbTk3ServerTomb.has(String(p.pickId)) || p.signature && g_bbTk3ServerTomb.has(String(p.signature));
}
function bbTk3Budget(ids, sizeOf, maxBytes) {
const out = [];
let cur = [], b = 0;
ids.forEach(id => {
const s = sizeOf(id) || 0;
if (cur.length && (b + s > maxBytes || cur.length >= BB_TK3_IDS_PER_GET)) {
out.push(cur);
cur = [];
b = 0;
}
cur.push(id);
b += s;
});
if (cur.length) out.push(cur);
return out;
}
async function bbTk3CacheRead() {
try {
const raw = await _bbIdbTx("readonly", store => store.get(bbTk3CacheKey("chunks")), 6e3);
if (!raw) return null;
if (raw.v !== 1 || raw.user !== getTrackerUserKey() || !raw.chunks || typeof raw.chunks !== "object") throw new Error("cache header invalid");
const chunks = {};
for (const id in raw.chunks) {
const e = raw.chunks[id];
if (!e || typeof e.rev !== "number" || typeof e.text !== "string") throw new Error("cache entry invalid: " + id);
const picks = JSON.parse(e.text);
if (!Array.isArray(picks)) throw new Error("cache chunk not an array: " + id);
chunks[id] = {
rev: e.rev,
picks: picks
};
}
g_bbTk3Stats.cacheLoaded = true;
return {
user: raw.user,
manifestRev: raw.manifestRev || 0,
chunks: chunks
};
} catch (err) {
const _cacheReadError = String(err && err.message || err);
g_bbTk3Stats.cacheReadFailed = true;
const damaged = /cache header invalid|cache entry invalid|cache chunk not an array|unexpected token|json/i.test(_cacheReadError.toLowerCase());
if (damaged) g_bbTk3Stats.cacheCorrupt = true;
trackerDebug("tk3 local cache unavailable — server full-download fallback", {
error: _cacheReadError
});
/* only a damaged copy is thrown away; a slow or busy storage keeps its good one */
if (damaged) try {
await _bbIdbTx("readwrite", store => {
store.delete(bbTk3CacheKey("chunks"));
return null;
}, 6e3);
} catch (_d) {}
return null;
}
}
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
async function bbTk3SeedFromCacheIfEmpty(localState) {
try {
const empty = !localState || (localState.activePicks || []).length === 0 && (localState.archivedPicks || []).length === 0;
if (!empty) return localState;
const cache = await bbTk3CacheRead();
if (!cache || !Object.keys(cache.chunks).length) return localState;
g_bbTk3Cache = cache;
g_bbTk3Stats.seededFromCache = true;
const st = bbTk3CachedStateFrom(cache);
return {
...localState || createEmptyTrackerState(),
activePicks: st.activePicks,
archivedPicks: st.archivedPicks
};
} catch (_e) {
return localState;
}
}
