/* PART of index.html. */
function bbIsCommitSafeSettlementStatus(status) {
return [ "win", "loss", "push", "no_play_settled" ].includes(String(status || "").toLowerCase());
}
function applyAutoSettleStatus(pick, settled, source) {
if (!pick || !bbIsCommitSafeSettlementStatus(settled)) {
if (pick && settled && String(settled).toLowerCase() !== "pending") {
try {
trackerDebug("auto settlement rejected non-terminal status", {
eventId: pick.eventId,
market: pick.marketKey,
result: String(settled)
});
} catch (_e) {}
}
return false;
}
settled = String(settled).toLowerCase();
if (String(pick.resultStatus || "pending").toLowerCase() === settled) return false;
pick.resultStatus = settled;
pick.settledAt = (new Date).toISOString();
pick.settlementSource = source || "api";
pick.settledVersion = typeof ENGINE_MODEL_VERSION !== "undefined" ? ENGINE_MODEL_VERSION : pick.settledVersion;
pick.updatedAt = pick.settledAt;
if (!eventStillHasPendingPicks(pick.eventId, pick)) {
try {
g_liveGameStatus.delete(pick.eventId);
} catch (_e) {}
}
return true;
}
let g_settleSaveTimer = null;
let g_settleSavePicks = [];
function queueSettleSave(picks) {
g_settleSavePicks.push(...picks || []);
if (g_settleSaveTimer) return;
g_settleSaveTimer = setTimeout(() => {
g_settleSaveTimer = null;
const batch = g_settleSavePicks;
g_settleSavePicks = [];
Promise.resolve(forceTrackerSaveNow(batch)).catch(function(err) {
trackerDebug("live-board settle save failed", {
error: String(err && err.message || err)
});
});
}, 0);
}
