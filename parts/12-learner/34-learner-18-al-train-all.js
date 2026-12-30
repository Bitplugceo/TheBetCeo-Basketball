/* PART of index.html. Inside installBBAutonomousLearner, piece 18 of 26. */
function bbALFirstId(list) {
const v = list.find(x => typeof x === "string" && x.trim() !== "" || typeof x === "number" && Number.isFinite(x));
return v == null ? "" : String(v).trim();
}
function bbALBatchCompetitionId(batch) {
const b = batch || {}, f = b.fixtureMeta || b.fixture || b.matchMeta || b.eventMeta || {}, c = f.competition || f.comp || f.tournament || f.uniqueTournament || {};
return bbALFirstId([ b.competitionId, b.competitionID, b.competition_id, f.competitionId, f.competitionID, f.competition_id, f.tournamentId, f.uniqueTournamentId, c.id, c.uid, c.competitionId ]);
}
function bbALBatchSeasonId(batch) {
const b = batch || {}, f = b.fixtureMeta || b.fixture || b.matchMeta || b.eventMeta || {}, snap = b.originalPredictionSnapshot || b.predictionSnapshot || {};
const season = f.season || b.season || snap.season || {};
return bbALFirstId([ b.seasonId, b.seasonID, b.season_id, f.seasonId, f.seasonID, f.season_id, season.id, season.year, snap.seasonId ]);
}
function bbALScheduleTraining(force) {
if (force === true) bbALTrainingNextForce = true; /* a pass asked for by hand is not lost when it is planned again */
if (bbALLastTrainingTimer) clearTimeout(bbALLastTrainingTimer);
bbALLastTrainingTimer = setTimeout(function() {
const f = bbALTrainingNextForce; bbALTrainingNextForce = false; bbALTrainAll(f).catch(function(e) {
g_bbAL.lastNotice = "Learning pass warning: " + String(e && e.message || e);
bbALSaveMeta();
});
}, 2e4);
}
async function bbALTrainAll(force) {
if (g_bbAL.mode === "OFF") return null;
if (bbALTrainingBusy) {
bbALTrainingRerunRequested = true; bbALTrainingRerunForce = bbALTrainingRerunForce || !!force;
return null;
}
await bbALInit();
if (bbALTrainingBusy) {
bbALTrainingRerunRequested = true; bbALTrainingRerunForce = bbALTrainingRerunForce || !!force;
return null;
}
const settledRows = [];
for (const r of bbALAllMarketRows()) {
if (window.bbBreath && window.bbBreath.due()) await window.bbBreath(true);
if (bbALRecordPregameEligible(r.batch, r.market) && r.market.actualValue != null && !!r.market.settledAt && /^(WIN|LOSS|PUSH)$/i.test(String(r.market.result || ""))) settledRows.push(r);
}
if (bbALTrainingBusy) return bbALTrainAll(force); /* another one began meanwhile: it runs once more after that */
const uniqueKeys = new Set(settledRows.map(r => [ bbALBatchCompetitionId(r.batch), bbALBatchSeasonId(r.batch), r.batch.eventKey, String(r.market.marketKey || "").toLowerCase() ].join("|")));
if (g_bbAL.lastTrainingSettledKeys > uniqueKeys.size) g_bbAL.lastTrainingSettledKeys = uniqueKeys.size;
if (!force && uniqueKeys.size < g_bbAL.lastTrainingSettledKeys + BB_AL_MIN_NEW_SETTLED) return null;
if (uniqueKeys.size < 60) {
g_bbAL.lastTrainingSummary = {
status: "GATHERING",
eligibleRows: uniqueKeys.size,
nextTrainingAt: Math.max(60, g_bbAL.lastTrainingSettledKeys + BB_AL_MIN_NEW_SETTLED),
note: "Recording all predictions; automatic promotion waits for enough verified pre-game settlements."
};
g_bbAL.lastNotice = "Learning: gathering verified pre-game settlements (" + uniqueKeys.size + "). No configuration changed.";
g_bbAL.lastTrainingBatchCount = g_bbAL.batches.length;
g_bbAL.lastTrainingSettledKeys = uniqueKeys.size;
g_bbAL.lastTrainingAt = bbALNowIso();
bbALSaveMeta();
bbALNotify();
return g_bbAL.lastTrainingSummary;
}
if (!window.bbHeavy.acquire("al-train")) {
if (force) setTimeout(function() {
bbALTrainAll(true).catch(function() {});
}, 8e3); else bbALScheduleTraining();
return null;
}
bbALTrainingBusy = true;
try {
const tests = {};
const marketKeys = Array.from(new Set(settledRows.map(r => String(r.market.marketKey || "").toLowerCase()))).filter(mk => BB_AL_MARKETS.has(mk));
for (let i = 0; i < marketKeys.length; i++) {
if (i > 0) await bbALYieldToBrowser();
const mk = marketKeys[i];
const result = bbALFitBiasWithValidation(mk);
tests["projection:" + mk] = Object.assign({}, result, {
model: undefined
});
if (result.status === "PROVEN" && result.model) {
var _frzG = window.BB_ENGINE_OVERHAUL_FREEZE;
var _frzBlock = !((function(){try{var _fg=window.BB_ENGINE_OVERHAUL_FREEZE;if(!_fg||_fg.__brand!=="OVERHAUL-FREEZE-GATE"||typeof _fg.allowsMutation!=="function")return false;if(window.__BB_OVERHAUL_FREEZE_INSTALL_ERROR)return false;var _fd=Object.getOwnPropertyDescriptor(window,"BB_ENGINE_OVERHAUL_FREEZE");if(!_fd||_fd.value!==_fg||_fd.writable!==false||_fd.configurable!==false)return false;return _fg.allowsMutation()===true;}catch(_fe){return false;}})());
if (_frzBlock) {
if (_frzG && _frzG.blocked) _frzG.blocked("BBAL", "projection model apply for " + mk);
try {
g_bbAL.researchOverrides = g_bbAL.researchOverrides || {};
g_bbAL.researchOverrides[mk] = {
at: bbALNowIso(),
version: result.model.version,
globalBias: result.model.globalBias,
n: result.model.n
};
} catch (_eRO) {}
} else {
const previous = g_bbAL.models[mk];
g_bbAL.models[mk] = result.model;
{
g_bbAL.changes.forEach(c => { if (c && c.type === "PROJECTION_CORRECTION_VALIDATED" && c.scope === mk && c.oldModel) { delete c.oldModel; c.rollbackAvailable = false; } });
g_bbAL.changes.push({
oldModel: previous ? JSON.parse(JSON.stringify(previous)) : null,
id: "PROJ-" + Date.now().toString(36) + "-" + mk,
at: bbALNowIso(),
type: "PROJECTION_CORRECTION_VALIDATED",
scope: mk,
oldValue: previous ? {
enabled: !!previous.enabled,
globalBias: previous.globalBias
} : {
enabled: false
},
newValue: {
enabled: true,
globalBias: result.model.globalBias,
n: result.model.n
},
evidence: {
holdoutN: result.holdoutN,
baselineMae: result.baselineMae,
correctedMae: result.correctedMae,
meanMaeImprovement: result.meanMaeImprovement,
ciLow: result.ciLow,
ciHigh: result.ciHigh
},
rollbackAvailable: !!previous,
codeHint: "hard-code this market model via BB_AL_HARDCODED_DEFAULTS.projectionModels."
});
}
}
}
}
let thresholdAnalyses = [];
const thresholdBuckets = [ "ft", "h1", "h2", "team", "h1team", "handicap", "quarter", "qext" ];
for (let i = 0; i < thresholdBuckets.length; i++) {
await bbALYieldToBrowser();
thresholdAnalyses.push(bbALAnalyzeThresholdBucket(thresholdBuckets[i]));
}
tests.thresholdBuckets = thresholdAnalyses.map(x => Object.assign({}, x));
if (g_bbAL.mode === "GUARD") {
const proposals = thresholdAnalyses.filter(x => x.status === "PROVEN" && Math.abs(Number(x.candidateMultiplier) - Number(x.currentMultiplier)) >= .049);
proposals.sort((a, b) => Number(b.testDelta || 0) - Number(a.testDelta || 0));
var _frzG2 = window.BB_ENGINE_OVERHAUL_FREEZE;
var _frzBlock2 = !((function(){try{var _fg=window.BB_ENGINE_OVERHAUL_FREEZE;if(!_fg||_fg.__brand!=="OVERHAUL-FREEZE-GATE"||typeof _fg.allowsMutation!=="function")return false;if(window.__BB_OVERHAUL_FREEZE_INSTALL_ERROR)return false;var _fd=Object.getOwnPropertyDescriptor(window,"BB_ENGINE_OVERHAUL_FREEZE");if(!_fd||_fd.value!==_fg||_fd.writable!==false||_fd.configurable!==false)return false;return _fg.allowsMutation()===true;}catch(_fe){return false;}})());
if (proposals.length && _frzBlock2) {
if (_frzG2 && _frzG2.blocked) _frzG2.blocked("BBAL", "threshold multiplier auto-apply for " + proposals[0].bucket);
try {
g_bbAL.researchOverrides = g_bbAL.researchOverrides || {};
g_bbAL.researchOverrides["threshold:" + proposals[0].bucket] = {
at: bbALNowIso(),
candidateMultiplier: proposals[0].candidateMultiplier,
currentMultiplier: proposals[0].currentMultiplier
};
} catch (_eRO2) {}
}
if (proposals.length && !_frzBlock2) {
const p = proposals[0];
g_bbAL.thresholdMultipliers[p.bucket] = Number(p.candidateMultiplier);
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
