/* PART of index.html. Inside installBBAutonomousLearner, piece 18 of 26. */
function bbALCheckCanaries() {
if (!Array.isArray(g_bbAL.canaries)) g_bbAL.canaries = [];
g_bbAL.canaries.forEach(canary => { try {
if (!canary || canary.status !== "WATCHING" || canary.type !== "threshold") return;
const appliedMs = bbALDateMs(canary.appliedAt);
if (!(appliedMs > 0)) return;
if (!Array.isArray(canary.checkedEventKeys)) canary.checkedEventKeys = [];
const evs = bbALGetThresholdEvents(canary.bucket).map(event => ({ ...event, records: event.records.filter(r => r.batch.capturedAtMs >= appliedMs) })).filter(event => {
if (!event.records.length) return false;
const hasFresh = event.records.some(r => r.batch.capturedAtMs >= appliedMs);
if (hasFresh && !canary.checkedEventKeys.includes(event.key)) canary.checkedEventKeys.push(event.key);
return hasFresh && canary.checkedEventKeys.includes(event.key);
});
if (evs.length < 35) return;
const base = bbALEvaluateMultiplier(evs, canary.oldValue), active = bbALEvaluateMultiplier(evs, canary.newValue);
const diffs = active.eventScores.map((x, i) => x.score - base.eventScores[i].score);
const ci = bbALBootCi(diffs, 500);
if (evs.length >= 35 && active.selectedEvents >= 15 && base.selectedEvents >= 15 && ci.high < -.025) {
var _frzG3 = window.BB_ENGINE_OVERHAUL_FREEZE;
var _frzRollbackBlocked = !((function(){try{var _fg=window.BB_ENGINE_OVERHAUL_FREEZE;if(!_fg||_fg.__brand!=="OVERHAUL-FREEZE-GATE"||typeof _fg.allowsMutation!=="function")return false;if(window.__BB_OVERHAUL_FREEZE_INSTALL_ERROR)return false;var _fd=Object.getOwnPropertyDescriptor(window,"BB_ENGINE_OVERHAUL_FREEZE");if(!_fd||_fd.value!==_fg||_fd.writable!==false||_fd.configurable!==false)return false;return _fg.allowsMutation()===true;}catch(_fe){return false;}})());
if (_frzRollbackBlocked) {
if (_frzG3 && _frzG3.blocked) _frzG3.blocked("BBAL", "canary auto-rollback for " + canary.bucket);
try {
canary.recommendation = {
at: bbALNowIso(),
type: "ROLLBACK_RECOMMENDED",
oldValue: canary.oldValue,
newValue: canary.newValue,
forwardDelta: ci.mean,
ciHigh: ci.high
};
g_bbAL.researchOverrides = g_bbAL.researchOverrides || {};
g_bbAL.researchOverrides["rollback:" + canary.bucket] = canary.recommendation;
} catch (_eRB) {}
} else {
g_bbAL.thresholdMultipliers[canary.bucket] = canary.oldValue;
canary.status = "AUTO_ROLLED_BACK";
canary.resolvedAt = bbALNowIso();
canary.forwardDelta = ci.mean;
canary.ciLow = ci.low;
canary.ciHigh = ci.high;
g_bbAL.changes.push({
id: "ROLLBACK-" + Date.now().toString(36) + "-" + canary.bucket + "-" + canary.id,
at: bbALNowIso(),
type: "AUTO_ROLLBACK",
scope: canary.bucket,
oldValue: canary.newValue,
newValue: canary.oldValue,
evidence: {
forwardEvents: evs.length,
delta: ci.mean,
ciLow: ci.low,
ciHigh: ci.high
},
reason: "Post-promotion canary showed statistically persuasive deterioration; previous multiplier restored."
});
g_bbAL.lastNotice = "CANARY AUTO-ROLLBACK: restored previous " + canary.bucket + " threshold multiplier after forward underperformance.";
}
} else if (evs.length >= 60) {
canary.status = "CANARY_CLOSED";
canary.resolvedAt = bbALNowIso();
canary.forwardDelta = ci.mean;
canary.ciLow = ci.low;
canary.ciHigh = ci.high;
g_bbAL.changes.push({
id: "CANARY-" + Date.now().toString(36) + "-" + canary.bucket + "-" + canary.id,
at: bbALNowIso(),
type: "CANARY_CLOSED",
scope: canary.bucket,
oldValue: canary.oldValue,
newValue: canary.newValue,
evidence: {
forwardEvents: evs.length,
delta: ci.mean,
ciLow: ci.low,
ciHigh: ci.high
},
reason: "Forward canary reached its review window; no decisive auto-rollback condition was met."
});
}
} catch (_eC) {} });
}
