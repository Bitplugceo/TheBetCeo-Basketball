/* PART of index.html. */
function normalizeAndRetainTrackerState(state) {
const st = state && typeof state === "object" ? state : {};
const deletedSignatures = [ ...new Set((Array.isArray(st.deletedSignatures) ? st.deletedSignatures : []).filter(Boolean)) ];
const rawActive = (Array.isArray(st.activePicks) ? st.activePicks : []).filter(Boolean).map(p => ensureTrackedPickKeys(p));
const rawArchived = (Array.isArray(st.archivedPicks) ? st.archivedPicks : []).filter(Boolean).map(p => ensureTrackedPickKeys(p));
const ledgerIn = st.lifetimeLedger ? st.lifetimeLedger : bbTrackerLedgerEmpty(rawArchived.length || rawActive.length ? "legacy_unmeasured" : "fresh");
const dedupe = list => {
const seen = new Set, out = [];
list.forEach(p => {
const k = p.signature || p.pickId || null;
if (k && seen.has(k)) return;
if (k) seen.add(k);
out.push(p);
});
return out;
};
const keptActive = [];
const overflow = [];
let settledKept = 0;
dedupe(rawActive).forEach(p => {
if (!isTrackedPickSettled(p)) {
keptActive.push(p);
return;
}
if (settledKept < TRACKED_PICKS_LIMIT) {
keptActive.push(p);
settledKept++;
return;
}
overflow.push(Object.assign({}, p, {
archivedReason: "active_limit",
archivedAt: (new Date).toISOString()
}));
});
const retained = bbTrackerRetainArchive(dedupe(rawArchived.concat(overflow)), ledgerIn, {
age: false,
deleted: deletedSignatures
});
const reconciled = reconcileTrackerBucketConflicts(keptActive, retained.kept, true);
return {
activePicks: reconciled.activePicks,
archivedPicks: reconciled.archivedPicks,
lifetimeLedger: retained.ledger,
deletedSignatures: deletedSignatures
};
}
function normalizeTrackerState(raw) {
const _rawActiveAll = Array.isArray(raw?.activePicks) ? raw.activePicks.map(p => ensureTrackedPickKeys(p)) : [];
const _normalized = normalizeAndRetainTrackerState({
activePicks: _rawActiveAll,
archivedPicks: Array.isArray(raw?.archivedPicks) ? raw.archivedPicks : [],
lifetimeLedger: raw && raw.lifetimeLedger ? raw.lifetimeLedger : null,
deletedSignatures: raw?.deletedSignatures
});
const normalizedActive = _normalized.activePicks;
const normalizedArchived = _normalized.archivedPicks;
const _retainedArchive = {
kept: normalizedArchived,
ledger: _normalized.lifetimeLedger
};
const reconciled = {
activePicks: normalizedActive,
archivedPicks: normalizedArchived
};
try {
bbRestoreWronglyRepairedPicks(reconciled.activePicks, reconciled.archivedPicks);
} catch (_rs) { if (typeof trackerDebug === "function") trackerDebug("swallowed: restoreWronglyRepaired", { error: String(_rs && _rs.message || _rs).slice(0, 200) }); }
try {
bbRepairImplausibleSettledPicks(reconciled.activePicks, reconciled.archivedPicks);
} catch (_rp) { if (typeof trackerDebug === "function") trackerDebug("swallowed: repairImplausible", { error: String(_rp && _rp.message || _rp).slice(0, 200) }); }
repairMisclassifiedNoPlayTrackedPicks(reconciled.activePicks, reconciled.archivedPicks, {
mutateLive: true
});
try {
if (typeof bbRegradeShadowBlocked === "function" && typeof g_bbShadowRegraded !== "undefined" && !g_bbShadowRegraded) bbRegradeShadowBlocked();
} catch (_rg) {}
AppState.tracker.state = {
vId: raw?.vId || Date.now(),
sId: raw?.sId || window.__BETCEO_SESSION_ID,
activePicks: reconciled.activePicks,
archivedPicks: reconciled.archivedPicks,
deletedSignatures: [ ...new Set([ ...Array.isArray(raw?.deletedSignatures) ? raw.deletedSignatures : [], ...g_deletedSigLock ? [ ...g_deletedSigLock ] : [] ].filter(Boolean)) ],
lifetimeLedger: _retainedArchive.ledger,
stats: {
total: Number(raw?.stats?.total) || 0,
settled: Number(raw?.stats?.settled) || 0,
wins: Number(raw?.stats?.wins) || 0,
losses: Number(raw?.stats?.losses) || 0,
pushes: Number(raw?.stats?.pushes) || 0
},
updatedAt: raw?.updatedAt || null
};
const _del = AppState.tracker.state.deletedSignatures || [];
const _isGone = p => {
if (typeof isPickDeleted === "function") return isPickDeleted(p, _del);
const keys = [ p?.signature, p?.pickId ].filter(Boolean);
return keys.some(k => _del.includes(k) || g_deletedSigLock && g_deletedSigLock.has(k));
};
AppState.tracker.state.activePicks = (AppState.tracker.state.activePicks || []).filter(p => !_isGone(p));
AppState.tracker.state.archivedPicks = (AppState.tracker.state.archivedPicks || []).filter(p => !_isGone(p));
rebuildTrackerStats();
return AppState.tracker.state;
}
