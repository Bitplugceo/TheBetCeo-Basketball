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
