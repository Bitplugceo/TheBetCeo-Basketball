/* PART of index.html. */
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
