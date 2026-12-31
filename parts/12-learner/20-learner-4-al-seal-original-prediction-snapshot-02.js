/* PART of index.html. Inside installBBAutonomousLearner, piece 4 of 26. */
function bbALFlushFallbackBatchWrites() {
if (bbALFallbackBatchWriteTimer != null) {
try {
clearTimeout(bbALFallbackBatchWriteTimer);
} catch (_e) {}
bbALFallbackBatchWriteTimer = null;
}
const queued = Array.from(bbALFallbackBatchWriteQueue.values());
const waiters = bbALFallbackBatchWriteResolvers.splice(0);
if (!queued.length) {
waiters.forEach(resolve => resolve(true));
return true;
}
try {
const key = "BB_AUTONOMOUS_LEARNER_FALLBACK_BATCHES";
const before = localStorage.getItem(key) || "[]";
let rows;
try { rows = JSON.parse(before); } catch (_torn) {
try { localStorage.setItem(key + "_CORRUPT", before); } catch (_full) {}
g_bbAL.fallbackWarning = "The spare store of the browser was damaged. The damaged text was put aside, and saving goes on.";
}
if (rows !== undefined && !Array.isArray(rows)) try { localStorage.setItem(key + "_CORRUPT", before); } catch (_full) {}
if (!Array.isArray(rows)) rows = [];
const byId = new Map(rows.map((r, i) => [ r && r.id ? r.id : "no id " + i, r ]));
queued.forEach(b => {
byId.delete(b.id);
byId.set(b.id, b);
});
rows = Array.from(byId.values()).slice(-250);
localStorage.setItem(key, JSON.stringify(rows));
bbALFallbackBatchWriteQueue.clear();
bbALFallbackWriteRetries = 0;
waiters.forEach(resolve => resolve(true));
return true;
} catch (_e) {
g_bbAL.fallbackWarning = "Browser fallback storage is full. Export a backup; fallback storage retains at most 250 runs.";
queued.forEach(b => {
bbALFallbackBatchWriteQueue.delete(b.id);
bbALFallbackBatchWriteQueue.set(b.id, b);
});
waiters.forEach(resolve => resolve(false));
if (bbALFallbackBatchWriteTimer == null) bbALFallbackBatchWriteTimer = setTimeout(bbALFlushFallbackBatchWrites, Math.min(3e4, 1e3 * ++bbALFallbackWriteRetries));
return false;
}
}
function bbALFreezeDeep(value, seen) {
seen = seen || new WeakSet;
if (!value || typeof value !== "object" || seen.has(value)) return value;
seen.add(value);
Object.keys(value).forEach(key => bbALFreezeDeep(value[key], seen));
try {
Object.freeze(value);
} catch (_e) {}
return value;
}
const bbALSnapMemo = new WeakMap, bbALSnapIndexMemo = new WeakMap;
let g_bbSealTurn = null;
function bbALSnapshotHashValid(snapshot) {
if (!snapshot || typeof snapshot !== "object" || !snapshot.snapshotHash) return false;
const _memo = bbALSnapMemo.get(snapshot);
const _mk = snapshot.markets, _mn = Array.isArray(_mk) ? _mk.length : -1;
if (_memo && Object.isFrozen(snapshot) && Object.isFrozen(_mk) && _memo.h === snapshot.snapshotHash && _memo.mk === _mk && _memo.n === _mn) return _memo.ok;
/* Design: a record is asked about several times in one go; within that go its seal is worked out once. */
if (_memo && _memo.turn && _memo.turn === g_bbSealTurn && _memo.h === snapshot.snapshotHash && _memo.mk === _mk && _memo.n === _mn) return _memo.ok;
if (!g_bbSealTurn) {
g_bbSealTurn = {};
setTimeout(function() { g_bbSealTurn = null; }, 0);
}
const copy = Object.assign({}, snapshot);
const expected = String(copy.snapshotHash);
delete copy.snapshotHash;
const _ok = bbALHash(bbALCanonicalJson(copy)) === expected;
bbALSnapMemo.set(snapshot, {
h: snapshot.snapshotHash,
mk: _mk,
n: _mn,
turn: g_bbSealTurn,
ok: _ok
});
return _ok;
}
