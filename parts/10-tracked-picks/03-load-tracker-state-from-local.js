/* PART of index.html. */
async function loadTrackerStateFromLocal() {
try {
const keys = getTrackerLocalStateCandidateKeys();
const candidates = [];
/* Design: a read that fails is not an empty storage. It is tried twice; when both fail, nothing is purged and the next save first joins what the storage holds. */
let _readFailed = false;
const _read = k => _bbIdbTx("readonly", store => store.get(k), 4e3);
const _raws = await Promise.all(keys.map(k => _read(k).catch(() => _read(k)).catch(() => {
_readFailed = true;
})));
g_trackerReadUnsure = _readFailed;
if (!_readFailed) g_trackerDiskSeen = bbTrackerDiskMark(_raws[0]);
for (let _ki = 0; _ki < keys.length; _ki++) {
const key = keys[_ki];
const raw = _raws[_ki];
if (!raw) continue;
let parsed;
try {
parsed = typeof raw === "string" ? JSON.parse(raw) : raw;
} catch (parseErr) {
engineDebug("loadTrackerStateFromLocal: corrupt key skipped", {
key: key,
error: parseErr.message
});
continue;
}
if (!parsed || typeof parsed !== "object") continue;
candidates.push({
key: key,
state: parsed
});
}
/* Design: picks that went to the small storage while the main one was down are taken over. */
keys.forEach(k => {
try {
const kept = JSON.parse(localStorage.getItem(k) || "null");
if (kept && typeof kept === "object") candidates.push({ key: k + "#ls", state: kept });
} catch (_l) {}
});
if (!candidates.length) return null;
const deletedUnion = unionDeletedSignaturesAcrossCandidates(candidates.map(c => c.state));
let best = null;
for (const c of candidates) {
const cleaned = stripDeletedFromCandidate(c.state, deletedUnion);
if (!best || isBetterTrackerStateCandidate(cleaned, best.state)) {
best = {
key: c.key,
state: cleaned
};
}
}
let _trackerMerged = false;
if (best && best.state && typeof best.state === "object") {
const _pickKey = p => String(typeof makeTrackerActiveMergeKey === "function" && makeTrackerActiveMergeKey(p || {}) || p && p.signature || (typeof makeTrackedSignature === "function" ? makeTrackedSignature(p || {}) : ""));
const _seen = new Map;
[ "activePicks", "archivedPicks" ].forEach(l => {
const arr = Array.isArray(best.state[l]) ? best.state[l] : [];
if (!Array.isArray(best.state[l])) best.state[l] = arr;
arr.forEach((p, index) => {
const k = _pickKey(p);
if (k && !_seen.has(k)) _seen.set(k, {
bucket: l,
index: index
});
});
});
candidates.forEach(c => {
if (c.key === best.key) return;
const st = stripDeletedFromCandidate(c.state, deletedUnion);
[ "activePicks", "archivedPicks" ].forEach(l => (Array.isArray(st && st[l]) ? st[l] : []).forEach(p => {
const k = _pickKey(p);
if (!k) return;
const prior = _seen.get(k);
if (!prior) {
if (!Array.isArray(best.state[l])) best.state[l] = [];
const index = best.state[l].push(p) - 1;
_seen.set(k, {
bucket: l,
index: index
});
_trackerMerged = true;
return;
}
const target = best.state[prior.bucket][prior.index];
const resolved = typeof resolveTrackedPick === "function" ? resolveTrackedPick(target, p) : target;
if (resolved && JSON.stringify(resolved) !== JSON.stringify(target)) {
best.state[prior.bucket][prior.index] = resolved;
_trackerMerged = true;
}
}));
});
if (typeof reconcileTrackerBucketConflicts === "function") {
const reconciled = reconcileTrackerBucketConflicts(Array.isArray(best.state.activePicks) ? best.state.activePicks : [], Array.isArray(best.state.archivedPicks) ? best.state.archivedPicks : []);
best.state.activePicks = reconciled.activePicks;
best.state.archivedPicks = reconciled.archivedPicks;
}
stripDeletedFromCandidate(best.state, deletedUnion);
