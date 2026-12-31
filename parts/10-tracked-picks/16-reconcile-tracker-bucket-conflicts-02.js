/* PART of index.html. */
function mergeTrackerActivePicks(localActive = [], serverActive = [], localArchived = [], deletedSignatures = []) {
const resolveTrackedPick = bbResolveReady; /* every pick below was prepared just before */
const merged = new Map;
const settledArchivedKeys = new Map;
const takenBack = p => {
const m = bbTrackedManualState(p), s = settledArchivedKeys.get(makeTrackerActiveMergeKey(p));
return !!s && m.kind === "reopen" && m.ts > Math.max(safeParseDate(s.settledAt) || 0, safeParseDate(s.manualSettledAt) || 0);
};
(localArchived || []).forEach(raw => {
const pick = ensureTrackedPickKeys(raw || {});
if (!isTrackedPickSettled(pick) || isPickDeleted(pick, deletedSignatures)) return;
const slotKey = makeTrackerActiveMergeKey(pick);
if (slotKey) settledArchivedKeys.set(slotKey, pick);
});
(localActive || []).forEach(raw => {
const pick = ensureTrackedPickKeys(raw || {});
if (isPickDeleted(pick, deletedSignatures)) return;
const key = makeTrackerActiveMergeKey(pick) || makeTrackedSignature(pick);
if (key) merged.set(key, merged.has(key) ? resolveTrackedPick(merged.get(key), pick) : pick);
});
(serverActive || []).forEach(raw => {
const pick = ensureTrackedPickKeys(raw || {});
if (isPickDeleted(pick, deletedSignatures)) return;
const key = makeTrackerActiveMergeKey(pick) || makeTrackedSignature(pick);
if (!key) return;
const slotKey = makeTrackerActiveMergeKey(pick);
if (slotKey && settledArchivedKeys.has(slotKey) && !takenBack(pick)) return;
if (!merged.has(key)) {
merged.set(key, pick);
} else {
merged.set(key, resolveTrackedPick(merged.get(key), pick));
}
});
return [ ...merged.values() ].filter(p => isTrackedPickSettled(p) || !settledArchivedKeys.has(makeTrackerActiveMergeKey(p)) || takenBack(p)).sort((a, b) => getTrackerPickStamp(b) - getTrackerPickStamp(a));
}
function mergeTrackerArchivedPicks(localArchived = [], serverArchived = [], deletedSignatures = [], ledgerBox = null) {
const resolveTrackedPick = bbResolveReady; /* every pick below was prepared just before */
const merged = new Map;
(localArchived || []).forEach(raw => {
const pick = ensureTrackedPickKeys(raw || {});
if (isPickDeleted(pick, deletedSignatures)) return;
const key = makeTrackedSignature(pick);
if (key) merged.set(key, merged.has(key) ? resolveTrackedPick(merged.get(key), pick) : pick);
});
(serverArchived || []).forEach(raw => {
const pick = ensureTrackedPickKeys(raw || {});
if (isPickDeleted(pick, deletedSignatures)) return;
const key = makeTrackedSignature(pick);
if (!key) return;
if (!merged.has(key)) {
merged.set(key, pick);
} else {
merged.set(key, resolveTrackedPick(merged.get(key), pick));
}
});
const _sorted = [ ...merged.values() ].filter(p => !isPickDeleted(p, deletedSignatures)).sort((a, b) => getTrackerPickStamp(b) - getTrackerPickStamp(a));
if (!ledgerBox) return _sorted;
const _ret = bbTrackerRetainArchive(_sorted, ledgerBox.ledger, {
age: false,
deleted: deletedSignatures
});
ledgerBox.ledger = _ret.ledger;
return _ret.kept;
}
function isTrackedPickSettled(pick) {
const status = String(pick?.resultStatus || "pending").toLowerCase();
return status === "win" || status === "loss" || status === "push";
}
