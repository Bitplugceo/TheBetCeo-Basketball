/* PART of index.html. */
function eventStillHasPendingPicks(eventId, exceptPick) {
const eid = String(eventId || "");
if (!eid) return false;
const active = Array.isArray(AppState?.tracker?.state?.activePicks) ? AppState.tracker.state.activePicks : [];
return active.some(p => {
if (!p || p === exceptPick) return false;
if (String(p.eventId || "") !== eid) return false;
return String(p.resultStatus || "pending").toLowerCase() === "pending";
});
}
function isPeriodAutoSettleMarket(marketKey) {
const mk = String(marketKey || "").toLowerCase();
return mk === "h1" || mk === "h1_team_a" || mk === "h1_team_b" || mk === "q1" || mk === "q1_team_a" || mk === "q1_team_b" || mk === "q2" || mk === "q3";
}
function lockDeletedPickKeys(keys) {
if (!g_deletedSigLock) g_deletedSigLock = new Set;
(keys || []).filter(Boolean).forEach(s => g_deletedSigLock.add(String(s)));
if (!AppState?.tracker?.state) return;
if (!Array.isArray(AppState.tracker.state.deletedSignatures)) {
AppState.tracker.state.deletedSignatures = [];
}
(keys || []).filter(Boolean).forEach(s => {
const key = String(s);
if (!AppState.tracker.state.deletedSignatures.includes(key)) {
AppState.tracker.state.deletedSignatures.push(key);
}
});
}
/* "sr:match:123|…" and "123|…" are the same game */
function bbKeyTwins(key) {
const s = String(key), other = /(^|\|)sr:match:\d+(?=\|)/.test(s) ? s.replace(/(^|\|)sr:match:(\d+)(?=\|)/, "$1$2") : s.replace(/^((?:[a-z][a-z0-9_]*\|)?)(\d{5,})(?=\|)/i, "$1sr:match:$2");
return other === s ? [ s ] : [ s, other ];
}
function isPickDeleted(pick, deletedList = []) {
if (!pick) return false;
if (bbIsPermaDeletedPick(pick)) return true;
if (typeof bbTk3IsTomb === "function" && bbTk3IsTomb(pick)) return true;
const _list = deletedList == null ? [] : Array.isArray(deletedList) || deletedList instanceof Set ? deletedList : Array.from(deletedList);
const _lock = g_deletedSigLock && g_deletedSigLock.size ? g_deletedSigLock : null;
const _listSize = _list instanceof Set ? _list.size : _list.length;
if (!_listSize && !_lock) return false;
return collectTrackedPickKeys(pick).some(key => bbKeyTwins(key).some(k => _lock && _lock.has(k) || (_list instanceof Set ? _list.has(k) : _list.includes(k))));
}
function mergeTrackerStates(localState, serverState) {
const local = localState || {};
const server = serverState || {};
const localTs = safeParseDate(local.updatedAt);
const serverTs = safeParseDate(server.updatedAt);
const useServerStats = serverTs > localTs;
const mergedDeleted = [ ...new Set([ ...Array.isArray(local.deletedSignatures) ? local.deletedSignatures : [], ...Array.isArray(server.deletedSignatures) ? server.deletedSignatures : [], ...Array.isArray(g_trackerState?.deletedSignatures) ? g_trackerState.deletedSignatures : [], ...g_deletedSigLock ? [ ...g_deletedSigLock ] : [] ].filter(Boolean)) ];
const _ledgerBox = {
ledger: bbTrackerLedgerPurgeDeleted(bbTrackerLedgerMerge(local.lifetimeLedger, server.lifetimeLedger), mergedDeleted)
};
const _mergedArchived = mergeTrackerArchivedPicks(local.archivedPicks, server.archivedPicks, mergedDeleted, _ledgerBox);
return {
vId: Math.max(local.vId || 1, server.vId || 1) + 1,
sId: server.sId || local.sId,
lifetimeLedger: _ledgerBox.ledger,
activePicks: function() {
const _mergedActiveAll = mergeTrackerActivePicks(local.activePicks, server.activePicks, [ ...Array.isArray(local.archivedPicks) ? local.archivedPicks : [], ...Array.isArray(server.archivedPicks) ? server.archivedPicks : [] ], mergedDeleted);
const _archivedSig = new Set(_mergedArchived.map(p => p && (p.signature || p.pickId)).filter(Boolean));
const _split = bbSplitActive(_mergedActiveAll);
bbActiveOverflowEntries(_split.over).forEach(p => {
const k = p.signature || p.pickId;
if (_archivedSig.has(k)) return;
_archivedSig.add(k);
_mergedArchived.push(p);
});
return _split.keep;
}(),
archivedPicks: _mergedArchived,
deletedSignatures: mergedDeleted,
stats: useServerStats ? server.stats || local.stats : local.stats || server.stats,
updatedAt: (new Date).toISOString()
};
}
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
function archiveExpiredTrackedPicks() {
const active = Array.isArray(AppState.tracker.state.activePicks) ? AppState.tracker.state.activePicks : [];
const archived = Array.isArray(AppState.tracker.state.archivedPicks) ? AppState.tracker.state.archivedPicks : [];
const now = Date.now();
const cutoffMs = TRACKER_SETTLED_VISIBLE_MS;
const stripHeavyData = pick => {
const lean = {
...pick
};
if (lean.diagnostics) {
lean.godsEyeMemory = {
pace: lean.diagnostics.pace,
netA: lean.diagnostics.netA,
netB: lean.diagnostics.netB,
aVol: lean.diagnostics.aVol,
bVol: lean.diagnostics.bVol
};
}
delete lean.diagnostics;
delete lean.massacre;
delete lean.trackerFeedback;
delete lean.teamMemory;
delete lean.intelligence;
delete lean.shadowIntelligence;
return lean;
};
const keepActive = [];
const moveToArchived = [];
let changed = false;
active.forEach(pick => {
const p = ensureTrackedPickKeys({
...pick
});
const isSettled = [ "win", "loss", "push" ].includes(String(p.resultStatus || "").toLowerCase());
const gameTs = safeParseDate(p.eventDate) || safeParseDate(p.createdAt) || 0;
const settledTs = safeParseDate(p.settledAt) || safeParseDate(p.manualSettledAt) || 0;
const refTs = isSettled ? gameTs > 0 && gameTs <= now ? gameTs : settledTs > 0 && settledTs <= now ? settledTs : 1 : gameTs;
const isExpired = refTs > 0 && now - refTs >= cutoffMs;
const isGhost = isSettled && gameTs > 0 && (now - gameTs) / (1e3 * 60 * 60 * 24) > 7;
if (isSettled && isExpired || isGhost) {
moveToArchived.push(stripHeavyData(p));
changed = true;
} else {
keepActive.push(p);
}
});
if (changed) {
const seen = new Set(archived.filter(Boolean).map(p => makeTrackedSignature(p)));
moveToArchived.forEach(p => {
const sig = makeTrackedSignature(p);
if (sig && !seen.has(sig)) {
seen.add(sig);
archived.unshift(p);
}
});
AppState.tracker.state.activePicks = keepActive;
const _retained = bbTrackerRetainArchive(archived, AppState.tracker.state.lifetimeLedger || bbTrackerLedgerEmpty("legacy_unmeasured"), {
age: true,
now: now,
deleted: AppState.tracker.state.deletedSignatures
});
AppState.tracker.state.archivedPicks = _retained.kept;
AppState.tracker.state.lifetimeLedger = _retained.ledger;
rebuildTrackerStats();
saveTrackerStateToLocal().catch(() => {});
}
if (g_settlementDebugLog.size > 200) {
[ ...g_settlementDebugLog.keys() ].slice(0, g_settlementDebugLog.size - 150).forEach(k => g_settlementDebugLog.delete(k));
}
return changed;
}
function bbTrackerRepairWomensLeaguePurge(pick) {
const leagueRaw = String(pick && pick.league || "").trim();
if (!leagueRaw) return false;
const key = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(leagueRaw) : leagueRaw.toLowerCase().trim();
if (typeof bbWomensLeagueAllowed === "function" && bbWomensLeagueAllowed(key)) return false;
if ([ "wnba", "wnba_pre", "usa_wnba_commissioners_cup", "ncaaw", "usa_ncaa_division_i_national_championship_women" ].includes(key)) return false;
if (typeof bbIsWomensCompetitionLabel === "function" && bbIsWomensCompetitionLabel(leagueRaw)) return true;
return false;
}
