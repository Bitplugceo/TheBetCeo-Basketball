/* PART of index.html. */
function stripDeletedFromCandidate(candidate, deletedUnion) {
if (!candidate || !deletedUnion || !deletedUnion.length) return candidate;
const isGone = p => {
try {
return isPickDeleted(p, deletedUnion);
} catch (_e) {
return false;
}
};
if (Array.isArray(candidate.activePicks)) {
candidate.activePicks = candidate.activePicks.filter(p => !isGone(p));
}
if (Array.isArray(candidate.archivedPicks)) {
candidate.archivedPicks = candidate.archivedPicks.filter(p => !isGone(p));
}
candidate.deletedSignatures = [ ...new Set([ ...Array.isArray(candidate.deletedSignatures) ? candidate.deletedSignatures : [], ...deletedUnion ]) ];
return candidate;
}
async function purgeZombieTrackerStorageKeys(keepKey) {
const keys = getTrackerLocalStateCandidateKeys().filter(k => k && k !== keepKey);
if (!keys.length) return {
purged: 0
};
let purged = 0;
try {
await Promise.all(keys.map(key => _bbIdbTx("readwrite", store => {
const q = store.getKey(key);
q.onsuccess = () => { if (q.result === undefined) return; store.delete(key); purged++; };
return null;
}, 4e3).catch(() => {})));
} catch (_dbErr) {
engineDebug("purgeZombieTrackerStorageKeys: IndexedDB purge failed", {
error: _dbErr?.message || String(_dbErr)
});
}
keys.forEach(key => {
try {
if (localStorage.getItem(key) !== null) {
localStorage.removeItem(key);
purged++;
}
} catch (_lsErr) {}
});
if (purged > 0) {
engineDebug("Zombie tracker storage keys purged", {
purged: purged,
keys: keys
});
}
return {
purged: purged
};
}
let g_zombiePurgeRanThisSession = false, g_trackerReadUnsure = false;
