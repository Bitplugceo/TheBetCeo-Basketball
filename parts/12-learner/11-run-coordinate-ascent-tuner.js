/* PART of index.html. */
function _getCanaryHealth(league) {
if (league) return checkModelHealth(league);
return bbComputeModelHealthFromPicks(getLearningTrackedPicks().filter(p => [ "win", "loss" ].includes(bbTrackerPickOutcome(p)) && Number.isFinite(Date.parse(p.createdAt))));
}
function checkTunerCanaries() {
let canaries = {};
try {
canaries = JSON.parse(localStorage.getItem("BB_TUNER_CANARIES") || "{}");
} catch (e) {
engineDebug("checkTunerCanaries failed to load canaries", {
error: e?.message || String(e)
});
return;
}
if (!canaries || typeof canaries !== "object" || Array.isArray(canaries)) canaries = {};
Object.keys(canaries).forEach(scopeKey => {
const c = canaries[scopeKey];
if (!c || typeof c !== "object" || !Array.isArray(c.promotions)) { delete canaries[scopeKey]; return; }
if (c.resolved) return;
try {
const league = c.league || null;
const health = _getCanaryHealth(league);
if (!health) return;
const newSettledSinceApply = Math.max(0, (Number.isFinite(health.pickCount) ? health.pickCount : health.n) - (c.nAtApply || 0));
if (newSettledSinceApply < 8) return;
if (health.status === "degrading") {
/* what could not be stored is tried again with the next check; the trial stays open until then */
let stored = true;
c.promotions.forEach(p => {
const mk = c.marketKey && c.marketKey !== "multi" ? c.marketKey : undefined;
if (p.oldVerifiedAt || !league || !("oldVerifiedAt" in p)) { if (setTunableParam(p.key, p.old, league, p.oldVerifiedAt || (new Date).toISOString(), mk) === false) stored = false; return; }
/* the value came from the page before the trial: the league's own entry goes, so an update of the page counts again */
const lk = normalizeLeagueKey(league), own = (g_tunableParamLeagueOverrides[lk] || {})[p.key];
if (!own) return;
if (mk && own.marketOverrides) delete own.marketOverrides[mk]; else delete g_tunableParamLeagueOverrides[lk][p.key];
if (saveTunableParamLeagueOverrides() === false) stored = false;
});
if (!stored) return;
c.resolved = true;
c.outcome = "rolled_back";
c.resolvedAt = (new Date).toISOString();
engineDebug("Tuner canary auto-rolled-back due to win-rate drift", {
scopeKey: scopeKey,
health: health
});
} else if (newSettledSinceApply >= (c.canaryWindow || 20)) {
c.resolved = true;
c.outcome = "promoted";
c.resolvedAt = (new Date).toISOString();
engineDebug("Tuner canary window closed clean — proposal stays live", {
scopeKey: scopeKey,
health: health
});
}
} catch (e) { engineDebug("Tuner canary check failed", { scopeKey: scopeKey, error: e?.message || String(e) }); }
});
try {
localStorage.setItem("BB_TUNER_CANARIES", JSON.stringify(canaries));
} catch (e) {
engineDebug("Tuner canary save failed", {
error: e?.message || String(e)
});
}
}
function runCoordinateAscentTuner(allPicks, targetLeague) {
checkTunerCanaries();
const settledUniverse = allPicks.filter(p => p && p.snapshot && p.actualScore != null && !p.isShadow && (!targetLeague || (typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(p.league) : String(p.league).toLowerCase().trim()) === (typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(targetLeague) : String(targetLeague).toLowerCase().trim())) && (p.resultStatus === "win" || p.resultStatus === "loss")).sort((a, b) => getTrackedPickTimeMs(a) - getTrackedPickTimeMs(b));
let settled;
/* the newest fifth is kept aside for the check on later games */
settled = settledUniverse.slice(0, Math.floor(settledUniverse.length * .8));
const minRequired = targetLeague ? 250 : 125;
if (settled.length < minRequired) {
engineDebug(`Coordinate ascent tuner skipped for ${targetLeague || "global"}: needs ${minRequired} pre-OOS picks, has ${settled.length}`);
return null;
}
settled.sort((a, b) => getTrackedPickTimeMs(a) - getTrackedPickTimeMs(b));
const _tunerSeed = Array.from(String(targetLeague || "global")).reduce((s, ch) => s * 31 + ch.charCodeAt(0) >>> 0, 7) ^ settled.length;
const walkForwardFolds = buildWalkForwardFolds(settled, 4);
const _finalFold = walkForwardFolds[walkForwardFolds.length - 1];
const trainPicks = _finalFold.train;
const valPicks = _finalFold.val;
const keysToTune = BB_TUNER_REPLAYABLE_KEYS.slice();
const candidateGrids = {
edgeFTPointThreshold: [ 0, .5, 1, 1.5, 2 ].map(d => bbProtectedEdgeFloor(targetLeague, "ft") + d),
edgeH1PointThreshold: [ 0, .5, 1, 1.5, 2 ].map(d => bbProtectedEdgeFloor(targetLeague, "h1") + d),
edgeTeamPointThreshold: [ 0, .5, 1, 1.5, 2 ].map(d => bbProtectedEdgeFloor(targetLeague, "team") + d)
};
const currentParams = {};
keysToTune.forEach(key => {
currentParams[key] = getParam(key, targetLeague, "ft");
});
let pass = 0;
const promotions = [];
const orderedKeys = seededShuffle(keysToTune, _tunerSeed);
const allTestedCandidates = [];
while (pass < 2) {
let passChanged = false;
for (const key of orderedKeys) {
const originalValue = currentParams[key];
const grid = candidateGrids[key] || [];
if (!grid.length) continue;
let bestValue = originalValue;
let bestTrainScore = -Infinity;
let bestTrainRecord = null;
const baselineTrainResults = trainPicks.map(p => evaluatePickWithParams(p, currentParams)).filter(Boolean);
bestTrainRecord = buildRecordFromEval(baselineTrainResults);
bestTrainScore = bestTrainRecord.decided > 0 ? bestTrainRecord.net / bestTrainRecord.decided : 0;
for (const candidateVal of grid) {
const testParams = {
...currentParams,
[key]: candidateVal
};
const testResults = trainPicks.map(p => evaluatePickWithParams(p, testParams)).filter(Boolean);
const record = buildRecordFromEval(testResults);
const score = record.decided > 0 ? record.net / record.decided : 0;
if (score > bestTrainScore || score === bestTrainScore && record.wins > (bestTrainRecord?.wins || 0)) {
bestTrainScore = score;
bestValue = candidateVal;
bestTrainRecord = record;
}
}
if (bestValue !== originalValue) {
const baselineValParams = {
...currentParams
};
const challengerValParams = {
...currentParams,
[key]: bestValue
};
let pooledBaseline = [], pooledChallenger = [];
let baselineAllResults = [], challengerAllResults = [];
const baseFoldResults = valPicks.map(p => evaluatePickWithParams(p, baselineValParams));
const chalFoldResults = valPicks.map(p => evaluatePickWithParams(p, challengerValParams));
for (let i = 0; i < valPicks.length; i++) {
const b = baseFoldResults[i], c = chalFoldResults[i];
if (!b || !c) continue;
pooledBaseline.push(b.isNoPlay || b.push ? 0 : b.win ? 1 : -1);
pooledChallenger.push(c.isNoPlay || c.push ? 0 : c.win ? 1 : -1);
if (!b.isNoPlay && !b.push) baselineAllResults.push(b);
if (!c.isNoPlay && !c.push) challengerAllResults.push(c);
}
const baselineValCalibration = calculateCalibrationMetrics(baselineAllResults);
const challengerValCalibration = calculateCalibrationMetrics(challengerAllResults);
const baselineRMSE = computeRMSE(baselineAllResults);
const challengerRMSE = computeRMSE(challengerAllResults);
const boot = pairedBootstrapTest(pooledBaseline, pooledChallenger, 2e3, _tunerSeed + key.length);
const calibrationOk = challengerValCalibration.brier != null && baselineValCalibration.brier != null && challengerValCalibration.brier <= baselineValCalibration.brier + .002;
const rmseOk = baselineRMSE !== null && challengerRMSE !== null && challengerRMSE <= baselineRMSE + .01;
allTestedCandidates.push({
id: `${key}:${pass}`,
p: boot.p,
key: key,
pass: pass
});
if (boot.significant && calibrationOk && rmseOk) {
currentParams[key] = bestValue;
passChanged = true;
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
const TRACKER_SOFT_EFFECTS = {
enabled: true,
minSettled: 100,
minSettledFull: 200,
weakEdgeNoPlayPct: .055
};
const PHASE2_CONTROL = {
trackerFeedbackLive: true,
teamMemoryLive: false
};
const PHASE2_ACTIVATION_RULES = {
trackerFeedback: {
minSettled: 150,
minMarketSideSignals: 2,
minProfileSignals: 1
},
teamMemory: {
minSettled: 150,
minTeamSignals: 2,
minMatchupSignals: 1
}
};
function getPhase2ActivationState() {
const derived = AppState.tracker.derived || defaultTrackerDerivedState();
const settled = Number(derived?.settledPicks || 0);
const marketSideSignals = Array.isArray(derived?.signalBoards?.marketSides) ? derived.signalBoards.marketSides : [];
const profileSignals = Array.isArray(derived?.signalBoards?.profiles) ? derived.signalBoards.profiles : [];
const learningEnabled = !!TRACKER_LEARNING_ENABLED;
const trackerReady = settled >= PHASE2_ACTIVATION_RULES.trackerFeedback.minSettled && marketSideSignals.length >= PHASE2_ACTIVATION_RULES.trackerFeedback.minMarketSideSignals && profileSignals.length >= PHASE2_ACTIVATION_RULES.trackerFeedback.minProfileSignals;
const trackerFeedbackLive = learningEnabled && !!PHASE2_CONTROL.trackerFeedbackLive;
const teamSignals = Array.isArray(derived?.signalBoards?.teams) ? derived.signalBoards.teams : [], matchupSignals = Array.isArray(derived?.signalBoards?.matchups) ? derived.signalBoards.matchups : [], teamRules = PHASE2_ACTIVATION_RULES.teamMemory;
const teamMemoryLive = learningEnabled && !!PHASE2_CONTROL.teamMemoryLive;
const teamReady = settled >= teamRules.minSettled && teamSignals.length >= teamRules.minTeamSignals && matchupSignals.length >= teamRules.minMatchupSignals;
return {
phase2Mode: learningEnabled ? "live" : "frozen",
settled: settled,
reviewCheckpointSettled: Number(TRACKER_POLICY.reviewCheckpointSettled || PHASE2_ACTIVATION_RULES.trackerFeedback.minSettled || 20),
trackerReady: trackerReady,
teamReady: teamReady,
trackerCheckpointReady: trackerReady,
teamCheckpointReady: teamReady,
trackerFeedbackLive: trackerFeedbackLive,
teamMemoryLive: teamMemoryLive,
trackerReasons: [ `settled:${settled}/${PHASE2_ACTIVATION_RULES.trackerFeedback.minSettled}`, `marketSideSignals:${marketSideSignals.length}/${PHASE2_ACTIVATION_RULES.trackerFeedback.minMarketSideSignals}`, `profileSignals:${profileSignals.length}/${PHASE2_ACTIVATION_RULES.trackerFeedback.minProfileSignals}` ],
teamReasons: teamMemoryLive ? [ "settled:" + settled + "/" + teamRules.minSettled, "teamSignals:" + teamSignals.length + "/" + teamRules.minTeamSignals, "matchupSignals:" + matchupSignals.length + "/" + teamRules.minMatchupSignals ] : [ "disabled_by_configuration" ]
};
}
