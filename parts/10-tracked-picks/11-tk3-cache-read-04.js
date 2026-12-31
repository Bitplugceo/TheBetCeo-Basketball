/* PART of index.html. */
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
