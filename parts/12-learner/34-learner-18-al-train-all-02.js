/* PART of index.html. Inside installBBAutonomousLearner, piece 18 of 26. */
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
