/* PART of index.html. */
function reconcileTrackerBucketConflicts(activePicks = [], archivedPicks = [], ready) {
/* ready: every pick was prepared just before */
const active = Array.isArray(activePicks) ? ready === true ? activePicks : activePicks.map(p => ensureTrackedPickKeys(p)) : [];
const archived = Array.isArray(archivedPicks) ? ready === true ? archivedPicks : archivedPicks.map(p => ensureTrackedPickKeys(p)) : [];
const archivedBySlot = new Map;
archived.forEach(pick => {
const slotKey = makeTrackerActiveMergeKey(pick);
if (!slotKey) return;
archivedBySlot.set(slotKey, archivedBySlot.has(slotKey) ? resolveTrackedPick(archivedBySlot.get(slotKey), pick, true) : pick);
});
const activeBySlot = new Map;
active.forEach(pick => {
const slotKey = makeTrackerActiveMergeKey(pick) || makeTrackedSignature(pick);
if (!slotKey) return;
const archiveSlotKey = makeTrackerActiveMergeKey(pick);
const archivedPick = archiveSlotKey ? archivedBySlot.get(archiveSlotKey) : null;
let chosenPick = pick;
if (archivedPick) {
const preferred = resolveTrackedPick(pick, archivedPick, true);
const archiveWins = !!preferred && bbStableStringify(preferred) === bbStableStringify(archivedPick);
const activeManual = bbTrackedManualState(pick);
const archivedManual = bbTrackedManualState(archivedPick);
const activeHasNewerManual = activeManual.ts > archivedManual.ts || activeManual.ts === archivedManual.ts && activeManual.kind === "reopen" && archivedManual.kind !== "reopen";
if (isTrackedPickSettled(pick) && isTrackedPickSettled(archivedPick) && !activeHasNewerManual) {
const archiveTs = safeParseDate(archivedPick.settledAt || archivedPick.eventDate || archivedPick.createdAt);
if (safeParseDate(pick.settledAt || pick.manualSettledAt) > archiveTs && !archiveWins) { archivedBySlot.set(archiveSlotKey, preferred || pick); return; }
if (archiveTs === 0 || Date.now() - archiveTs >= TRACKER_SETTLED_VISIBLE_MS) return;
}
if (archiveWins) return;
chosenPick = preferred || pick;
archivedBySlot.delete(archiveSlotKey);
}
activeBySlot.set(slotKey, activeBySlot.has(slotKey) ? resolveTrackedPick(activeBySlot.get(slotKey), chosenPick, true) : chosenPick);
});
const _sortedActive = [ ...activeBySlot.values() ].sort((a, b) => getTrackerPickStamp(b) - getTrackerPickStamp(a));
const keepActive = [];
const _activeOverflow = [];
let _settledKept = 0;
_sortedActive.forEach(pick => {
if (!isTrackedPickSettled(pick)) {
keepActive.push(pick);
return;
}
if (_settledKept < TRACKED_PICKS_LIMIT) {
keepActive.push(pick);
_settledKept++;
return;
}
_activeOverflow.push(Object.assign({}, pick, {
archivedReason: "active_limit",
archivedAt: (new Date).toISOString()
}));
});
const keepActiveBySlot = new Map;
keepActive.forEach(pick => {
const slotKey = makeTrackerActiveMergeKey(pick);
if (slotKey) keepActiveBySlot.set(slotKey, pick);
});
const keepArchived = [ ...archivedBySlot.values(), ..._activeOverflow ].filter(pick => {
const slotKey = makeTrackerActiveMergeKey(pick);
return !slotKey || !keepActiveBySlot.has(slotKey);
});
return {
activePicks: keepActive,
archivedPicks: mergeTrackerArchivedPicks([], keepArchived)
};
}
