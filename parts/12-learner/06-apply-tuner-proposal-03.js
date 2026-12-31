/* PART of index.html. */
const b = Array.isArray(readback) ? JSON.stringify(readback) : Number(readback);
if (String(a) !== String(b)) {
throw new Error("Tunable parameter readback mismatch for " + p.key);
}
}
if (!recordTunerAppliedHistory(appliedRecord)) {
throw new Error("Failed to persist tuner application history");
}
proposal.applied = true;
proposal.appliedAt = appliedAt;
proposal.appliedRecord = appliedRecord;
proposal.proposalStatus = "APPLIED";
proposal.versionApplied = proposal.proposalVersion || TUNER_PROPOSAL_VERSION;
localStorage.setItem(proposalStorageKey || "BB_TUNER_PROPOSAL_" + scopeKey, JSON.stringify(proposal));
try {
const canaries = JSON.parse(localStorage.getItem("BB_TUNER_CANARIES") || "{}");
const openTrial = canaries[scopeKey] && !canaries[scopeKey].resolved && Array.isArray(canaries[scopeKey].promotions) ? canaries[scopeKey].promotions : [];
canaries[scopeKey] = {
league: scopeLeague,
marketKey: String(proposal.marketKey || "multi").toLowerCase(),
promotions: proposal.promotions.map(p => ({
...p,
oldVerifiedAt: (validated.find(v => v.key === p.key) || {}).oldVerifiedAt || null
})),
nAtApply: Number((_getCanaryHealth(scopeLeague) || {}).pickCount) || appliedRecord.sampleCount,
canaryWindow: 20,
appliedAt: appliedAt,
resolved: false,
proposalId: proposal.proposalId || null
};
canaries[scopeKey].promotions = openTrial.filter(o => !proposal.promotions.some(p => p.key === o.key)).concat(canaries[scopeKey].promotions.map(p => {
const first = openTrial.find(o => o.key === p.key);
return first ? { ...p, old: first.old, oldVerifiedAt: first.oldVerifiedAt } : p;
}));
localStorage.setItem("BB_TUNER_CANARIES", JSON.stringify(canaries));
} catch (e) {
engineDebug("Tuner canary registration failed after atomic apply", {
error: e?.message || String(e),
proposalId: proposal.proposalId
});
}
engineDebug("Tuner proposal applied by the learner", appliedRecord);
return {
ok: true,
appliedRecord: appliedRecord
};
} catch (e) {
const _rbComplete = rollback();
engineDebug("applyTunerProposal rolled back", {
league: scopeKey,
proposalId: proposal.proposalId,
rollbackComplete: _rbComplete,
error: e?.message || String(e),
stack: e?.stack || "no stack"
});
if (!_rbComplete) {
return {
ok: false,
reason: (e?.message || String(e)) + " (rollback incomplete — parameters and audit-trail metadata may be inconsistent)",
rollbackFailed: true
};
}
return {
ok: false,
reason: e?.message || String(e)
};
}
}
function getParam(key, league, market) {
return getTunableParam(key, league, market);
}
window.getParam = getParam;
