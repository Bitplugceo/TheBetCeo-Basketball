/* PART of index.html. */
const promo = {
id: `${key}:${pass}`,
key: key,
old: originalValue,
val: bestValue,
p: boot.p,
ciLow: boot.ciLow,
ciHigh: boot.ciHigh,
brier: challengerValCalibration.brier,
rmse: challengerRMSE
};
promotions.push(promo);
}
}
}
if (!passChanged) break;
pass++;
}
const _bhUniverse = allTestedCandidates.map(c => ({
id: c.id,
p: c.p
}));
const survivors = benjaminiHochbergFilter(_bhUniverse, .05);
const survivorIds = new Set(survivors.map(s => s.id));
const finalPromotions = [], cutKeys = new Set;
promotions.forEach(p => {
/* a step that was only tried on top of a refused step falls with it */
if (survivorIds.has(p.id) && !cutKeys.has(p.key)) {
finalPromotions.push(p);
} else {
if (!cutKeys.has(p.key)) currentParams[p.key] = p.old;
cutKeys.add(p.key);
engineDebug("Promotion reverted by Benjamini-Hochberg FDR correction", {
key: p.key,
p: p.p,
totalTested: allTestedCandidates.length
});
}
});
/* one step per setting: the old value of the first and the new value of the last */
const oneStep = {};
finalPromotions.forEach(p => { oneStep[p.key] = oneStep[p.key] ? { ...p, old: oneStep[p.key].old } : p; });
finalPromotions.splice(0, finalPromotions.length, ...Object.values(oneStep));
if (finalPromotions.length > 0) {
try {
const _scopeLeague = targetLeague || null;
const _sampleCount = getTotalSettledCountForLeague(_scopeLeague);
const _currentConfig = getTunerConfigSnapshot(_scopeLeague, "multi");
const _proposedConfig = {
..._currentConfig
};
finalPromotions.forEach(p => {
_proposedConfig[p.key] = Array.isArray(p.val) ? p.val.slice() : p.val;
});
const proposal = createTunerProposalRecord({
league: _scopeLeague,
marketKey: "multi",
promotions: finalPromotions.map(p => ({
...p,
key: p.key,
old: p.old,
val: p.val
})),
sampleCount: _sampleCount,
requiredSample: TUNER_REQUIRED_SAMPLE,
currentConfig: _currentConfig,
proposedConfig: _proposedConfig,
reason: "Coordinate-ascent walk-forward evaluation produced statistically supported parameter changes.",
provenance: "coordinate_ascent_walk_forward"
});
proposal.seed = _tunerSeed;
proposal.foldCount = walkForwardFolds.length;
proposal.trainingSampleCount = settled.length;
proposal.totalHypothesesTested = allTestedCandidates.length;
if (!persistTunerProposalRecord(proposal)) {
throw new Error("Failed to persist coordinate-ascent proposal");
}
} catch (e) {
engineDebug("runCoordinateAscentTuner failed to persist proposal: " + (e?.message || String(e)), {
error: e
});
return null;
}
engineDebug(`Coordinate ascent proposed changes for ${targetLeague || "global"} (the autopilot applies them): ${finalPromotions.map(p => `${p.key}: ${p.old}->${p.val} (bootstrap p=${p.p.toFixed(3)})`).join(", ")}`);
return {
params: currentParams,
promotions: finalPromotions
};
}
return null;
}
const TRACKER_POLICY = {
reviewCheckpointSettled: 50,
policyVersion: "tracker_live_v4"
};
