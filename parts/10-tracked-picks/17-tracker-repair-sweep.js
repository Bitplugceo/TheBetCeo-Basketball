/* PART of index.html. */
function bbTrackerRepairIsStalePending(pick, now) {
const status = String(pick && pick.resultStatus || "pending").toLowerCase();
if (status !== "pending") return false;
if (!(Number(typeof window !== "undefined" && window.__bbSettlePassAt) > 0)) return false;
const gameTs = safeParseDate(pick.eventDate) || safeParseDate(pick.createdAt);
if (!(gameTs > 0) || now - gameTs < BB_TRACKER_STALE_ANSWERED_MS) return false;
const seen = BB_RESULT_SEEN.get(bbResultKey(pick));
if (!seen) return false;
return seen.at - gameTs > 36 * 36e5 ? true : now - gameTs >= BB_TRACKER_STALE_UNANSWERED_MS;
}
function bbTrackerRepairVoid(pick, now) {
const at = new Date(now).toISOString(), days = Math.floor((now - (safeParseDate(pick.eventDate) || safeParseDate(pick.createdAt))) / 864e5);
return Object.assign(pick, { resultStatus: "push", engineResultStatus: "push", actualScore: "VOID", voidReason: "no result came in " + days + " days", settlementSource: "no_result", settledAt: at, updatedAt: at });
}
function bbTrackerRepairSweep() {
const state = typeof AppState !== "undefined" && AppState && AppState.tracker && AppState.tracker.state ? AppState.tracker.state : null;
if (!state) return { changed: false, stalePendingDeleted: 0, womensDeleted: 0 };
const now = Date.now();
const active = Array.isArray(state.activePicks) ? state.activePicks : [];
const archived = Array.isArray(state.archivedPicks) ? state.archivedPicks : [];
const stalePending = [];
const womensPurged = [];
const keepActive = [];
active.forEach(pick => {
if (!pick) return;
if (bbTrackerRepairWomensLeaguePurge(pick)) {
womensPurged.push(pick);
return;
}
if (bbTrackerRepairIsStalePending(pick, now)) {
stalePending.push(pick);
archived.push(bbTrackerRepairVoid(pick, now));
return;
}
keepActive.push(pick);
});
const keepArchived = [];
archived.forEach(pick => {
if (!pick) return;
if (bbTrackerRepairWomensLeaguePurge(pick)) {
womensPurged.push(pick);
return;
}
if (bbTrackerRepairIsStalePending(pick, now)) {
stalePending.push(pick);
bbTrackerRepairVoid(pick, now);
}
keepArchived.push(pick);
});
const purged = womensPurged;
if (!purged.length && !stalePending.length) return { changed: false, stalePendingDeleted: 0, womensDeleted: 0 };
purged.forEach(pick => {
try {
if (typeof ensureTrackedPickKeys === "function") ensureTrackedPickKeys(pick);
} catch (_ek) {}
const keys = collectTrackedPickKeys(pick);
lockDeletedPickKeys(keys);
if (typeof bbTk3QueueDelete === "function") {
try {
bbTk3QueueDelete(pick, keys);
} catch (_qd) {}
}
});
if (!Array.isArray(state.deletedSignatures)) state.deletedSignatures = [];
state.activePicks = keepActive.filter(p => p && !isPickDeleted(p, state.deletedSignatures));
state.archivedPicks = keepArchived.filter(p => p && !isPickDeleted(p, state.deletedSignatures));
state.updatedAt = (new Date).toISOString();
if (typeof rebuildTrackerStats === "function") {
try {
rebuildTrackerStats();
} catch (_rs) {}
}
try {
trackerDebug("tracker repair sweep", {
stalePendingDeleted: stalePending.length,
womensDeleted: womensPurged.length
});
} catch (_td) {}
return { changed: true, stalePendingDeleted: stalePending.length, womensDeleted: womensPurged.length };
}
