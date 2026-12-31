/* PART of index.html. */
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
