/* PART of index.html. */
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
