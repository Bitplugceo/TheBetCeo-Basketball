/* PART of index.html. Inside installBBAutonomousLearner, piece 18 of 26. */
const change = {
id: "THR-" + Date.now().toString(36) + "-" + p.bucket,
at: bbALNowIso(),
type: "THRESHOLD_MULTIPLIER_AUTO_APPLIED",
scope: p.bucket,
oldValue: p.currentMultiplier,
newValue: p.candidateMultiplier,
evidence: {
distinctEvents: p.eventCount,
trainEvents: p.trainCount,
holdoutEvents: p.testCount,
holdoutDelta: p.testDelta,
ciLow: p.ciLow,
ciHigh: p.ciHigh,
baselineSelectedEvents: p.baselineSelectedEvents,
candidateSelectedEvents: p.candidateSelectedEvents,
baselineHitRate: p.baselineHitRate,
candidateHitRate: p.candidateHitRate
},
rollbackAvailable: true,
codeHint: "Copy the multiplier into BB_AL_HARDCODED_DEFAULTS.thresholdMultipliers."
};
g_bbAL.changes.push(change);
g_bbAL.canaries.forEach(prior => {
if (prior && prior.type === "threshold" && prior.bucket === p.bucket && prior.status === "WATCHING") {
prior.status = "SUPERSEDED";
prior.resolvedAt = change.at;
prior.reason = "A newer validated threshold change replaced this canary; the newest setting is now monitored.";
}
});
g_bbAL.canaries.push({
id: change.id,
type: "threshold",
bucket: p.bucket,
oldValue: p.currentMultiplier,
newValue: p.candidateMultiplier,
appliedAt: change.at,
checkedEventKeys: [],
status: "WATCHING",
reason: "Auto-rollback if forward results convincingly underperform the previous multiplier."
});
if (g_bbAL.canaries.length > 200) {
const activeCanaries = g_bbAL.canaries.filter(c => c && c.status === "WATCHING");
const closedCanaries = g_bbAL.canaries.filter(c => !c || c.status !== "WATCHING");
const room = Math.max(0, 200 - activeCanaries.length);
g_bbAL.canaries = (room ? closedCanaries.slice(-room) : []).concat(activeCanaries);
}
g_bbAL.lastNotice = "Research: proven " + p.bucket + " threshold multiplier " + p.currentMultiplier.toFixed(2) + " → " + p.candidateMultiplier.toFixed(2) + ". Live picks are unchanged.";
} else {
const provenProjection = Object.keys(g_bbAL.models).filter(k => g_bbAL.models[k] && g_bbAL.models[k].enabled).length;
g_bbAL.lastNotice = "Guard pass complete. No threshold change passed every holdout test. Validated projection corrections (research only): " + provenProjection + ".";
}
} else {
g_bbAL.lastNotice = "LEARN mode: test reports updated; no runtime changes applied.";
}
g_bbAL.lastTrainingSummary = {
status: "COMPLETE",
at: bbALNowIso(),
eligibleUniqueMarketEvents: uniqueKeys.size,
projectionTests: tests,
thresholdAnalyses: thresholdAnalyses
};
g_bbAL.lastTrainingAt = bbALNowIso();
g_bbAL.lastTrainingBatchCount = g_bbAL.batches.length;
g_bbAL.lastTrainingSettledKeys = uniqueKeys.size;
g_bbAL.changes = g_bbAL.changes.slice(-BB_AL_MAX_CHANGE_LOG);
bbALCheckCanaries();
bbALInvalidateCaches(false);
try {
bboLedgerCycle();
} catch (_eO) {}
bbALSaveMeta();
bbALNotify();
return g_bbAL.lastTrainingSummary;
} finally {
bbALTrainingBusy = false;
window.bbHeavy.release("al-train");
if (bbALTrainingRerunRequested && g_bbAL.mode !== "OFF") {
const again = bbALTrainingRerunForce; bbALTrainingRerunRequested = bbALTrainingRerunForce = false;
bbALScheduleTraining(again);
}
}
}
