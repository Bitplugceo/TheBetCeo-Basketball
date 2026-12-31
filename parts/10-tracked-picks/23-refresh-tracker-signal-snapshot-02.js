/* PART of index.html. */
const entry = snapshot.buckets[key];
return entry && Number(entry.sampleSize || 0) >= 5 && Number.isFinite(entry.posterior) && entry.posterior >= 0 && entry.posterior <= 1 ? entry.posterior : null;
}
function refreshTrackerSignalSnapshot() {
const allSettled = getAllSettledTrackedPicks().filter(p => p.createdAt).filter(p => { const at = Date.parse(p.createdAt || ""); return Number.isFinite(at) && at <= Date.now(); });
if (allSettled.length < TRACKER_SIGNAL_MIN_ELIGIBLE) {
engineDebug("refreshTrackerSignalSnapshot skipped: need " + TRACKER_SIGNAL_MIN_ELIGIBLE + "+ settled picks", {
have: allSettled.length
});
return null;
}
const stored = loadTrackerSignalSnapshot(), prior = stored && stored.buckets && Number.isFinite(Date.parse(stored.frozenAt || "")) ? stored : null;
const priorFreezeTs = prior ? Date.parse(prior.frozenAt || "") : 0;
const eligible = prior ? allSettled.filter(p => Date.parse(p.createdAt) <= priorFreezeTs) : allSettled;
const validation = prior ? allSettled.filter(p => Date.parse(p.createdAt) > priorFreezeTs) : [];
if (eligible.length < TRACKER_SIGNAL_MIN_ELIGIBLE) {
engineDebug("refreshTrackerSignalSnapshot skipped: eligible slice too small after held-out split", {
eligible: eligible.length,
validation: validation.length
});
return null;
}
const candidateBuckets = computeTrackerSignalBuckets(eligible);
if (!prior) {
const fresh = {
buckets: candidateBuckets,
frozenAt: (new Date).toISOString(),
settledCountAtFreeze: eligible.length
};
saveTrackerSignalSnapshot(fresh);
engineDebug("refreshTrackerSignalSnapshot: initial snapshot frozen (no prior to validate against)", {
eligible: eligible.length
});
return fresh;
}
if (validation.length < TRACKER_SIGNAL_MIN_VALIDATION) {
engineDebug("refreshTrackerSignalSnapshot: not enough held-out picks yet, keeping prior snapshot", {
validation: validation.length,
need: TRACKER_SIGNAL_MIN_VALIDATION
});
return prior;
}
let correctOverBaseline = 0, incorrectOverBaseline = 0;
validation.forEach(p => {
const key = p.league + "|" + p.marketKey + "|" + String(p.side || "").toLowerCase();
const entry = candidateBuckets[key];
if (!entry || entry.sampleSize < 5) return;
const predictedWin = entry.posterior >= .5;
const actualWin = p.resultStatus === "win";
if (predictedWin === actualWin) correctOverBaseline++; else incorrectOverBaseline++;
});
const sigTest = testConfigurationSignificance({
wins: correctOverBaseline,
losses: incorrectOverBaseline
}, {
wins: (correctOverBaseline + incorrectOverBaseline) / 2,
losses: (correctOverBaseline + incorrectOverBaseline) / 2
}, TRACKER_SIGNAL_VALIDATION_Z);
if (sigTest.significant) {
const promoted = {
buckets: computeTrackerSignalBuckets(allSettled),
frozenAt: (new Date).toISOString(),
settledCountAtFreeze: allSettled.length,
validationZ: sigTest.z,
validationN: correctOverBaseline + incorrectOverBaseline
};
saveTrackerSignalSnapshot(promoted);
engineDebug("refreshTrackerSignalSnapshot: new snapshot PROMOTED after held-out validation", {
z: sigTest.z,
validationN: promoted.validationN
});
return promoted;
}
engineDebug("refreshTrackerSignalSnapshot: the current figures were not clearly right on the later games; the snapshot is kept", {
z: sigTest.z,
correctOverBaseline: correctOverBaseline,
incorrectOverBaseline: incorrectOverBaseline
});
return prior;
}
function getAllSettledTrackedPicks() {
return getLearningTrackedPicks().filter(p => {
const status = String(p.resultStatus || "").toLowerCase();
return status === "win" || status === "loss";
});
}
function getPickSideFromText(text) {
const raw = String(text || "").trim().toUpperCase();
const normalized = raw.startsWith("LEAN ") ? raw.slice(5).trim() : raw;
if (/^OVER\b/.test(normalized)) return "over";
if (/^UNDER\b/.test(normalized)) return "under";
if (/^HOME\b/.test(normalized)) return "home";
if (/^AWAY\b/.test(normalized) || /^TEAM B\b/.test(normalized)) return "away";
if (/^TEAM A\b/.test(normalized)) return "home";
return "";
}
function formatMarginPickForDisplay(pickText, marketKey, homeTeamName, awayTeamName, marketLine) {
const mk = String(marketKey || "").toLowerCase();
if (MoreMarkets.has(mk)) return String(pickText || "").replace(/^TEAM A\b/i, () => homeTeamName || "Team A").replace(/^TEAM B\b/i, () => awayTeamName || "Team B").replace(/^BY /i, "").replace(/^YES$/i, "Yes");
if (mk !== "winner" && mk !== "handicap" && mk !== "w_ou") return pickText;
