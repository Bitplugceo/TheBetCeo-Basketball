/* PART of index.html. */
function repairMissingTrackerCoverage(expectedPicks = []) {
const expected = Array.isArray(expectedPicks) ? expectedPicks.filter(p => p && p.eventId) : [];
if (!expected.length) return {
repaired: 0,
missing: [],
blocked: []
};
let keys = getPersistedTrackerCoverageKeys(g_trackerState);
const missing = expected.filter(p => {
const k = makeTrackerActiveMergeKey(p) || makeTrackedSignature(p);
return k && !keys.has(k) && !trackerHoldsMarket(p);
});
if (!missing.length) return {
repaired: 0,
missing: [],
blocked: []
};
const deleted = Array.isArray(g_trackerState?.deletedSignatures) ? g_trackerState.deletedSignatures : [];
const blocked = [];
const repairable = [];
missing.forEach(raw => {
const p = ensureTrackedPickKeys(raw);
if (isPickDeleted(p, deleted)) {
blocked.push(p);
return;
}
repairable.push(p);
});
if (repairable.length) {
const active = Array.isArray(g_trackerState.activePicks) ? g_trackerState.activePicks.slice() : [];
const archived = Array.isArray(g_trackerState.archivedPicks) ? g_trackerState.archivedPicks.slice() : [];
const activeByKey = new Map(active.map(p => [ makeTrackerActiveMergeKey(p) || makeTrackedSignature(p), p ]));
const archivedByKey = new Map(archived.map(p => [ makeTrackerActiveMergeKey(p) || makeTrackedSignature(p), p ]));
repairable.forEach(p => {
const key = makeTrackerActiveMergeKey(p) || makeTrackedSignature(p);
if (!key || activeByKey.has(key) || archivedByKey.has(key)) return;
active.unshift(p);
activeByKey.set(key, p);
});
const protectedKeys = new Set(repairable.map(p => makeTrackerActiveMergeKey(p) || makeTrackedSignature(p)).filter(Boolean));
active.sort((a, b) => {
const ak = makeTrackerActiveMergeKey(a) || makeTrackedSignature(a);
const bk = makeTrackerActiveMergeKey(b) || makeTrackedSignature(b);
const ap = protectedKeys.has(ak) ? 1 : 0;
const bp = protectedKeys.has(bk) ? 1 : 0;
if (ap !== bp) return bp - ap;
return getTrackerPickStamp(b) - getTrackerPickStamp(a);
});
const _split = bbSplitActive(active);
bbArchiveActiveOverflow(_split.over, g_trackerState);
g_trackerState.activePicks = _split.keep;
const _repairArchiveRetention = bbTrackerRetainArchive(g_trackerState.archivedPicks || archived, g_trackerState.lifetimeLedger, {
age: false,
deleted: g_trackerState.deletedSignatures
});
g_trackerState.archivedPicks = _repairArchiveRetention.kept;
g_trackerState.lifetimeLedger = _repairArchiveRetention.ledger;
g_trackerState.updatedAt = (new Date).toISOString();
rebuildTrackerStats();
keys = getPersistedTrackerCoverageKeys(g_trackerState);
}
const stillMissing = expected.filter(p => {
const k = makeTrackerActiveMergeKey(p) || makeTrackedSignature(p);
return k && !keys.has(k);
});
engineDebug("tracker persistence coverage repair", {
expected: expected.length,
repaired: missing.length - stillMissing.length,
persisted: expected.length - stillMissing.length,
missing: stillMissing.map(p => makeTrackerActiveMergeKey(p) || makeTrackedSignature(p)),
blockedByDeletion: blocked.map(p => makeTrackerActiveMergeKey(p) || makeTrackedSignature(p))
});
return {
repaired: missing.length - stillMissing.length,
missing: stillMissing,
blocked: blocked
};
}
