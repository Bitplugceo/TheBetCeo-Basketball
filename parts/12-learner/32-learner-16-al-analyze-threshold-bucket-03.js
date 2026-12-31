/* PART of index.html. Inside installBBAutonomousLearner, piece 16 of 26. */
function bbALAnalyzeThresholdBucket(bucket) {
const events = bbALGetThresholdEvents(bucket);
const current = bbALActiveMultiplier(bucket);
const _gateEvents = typeof bbALSettledGateIndex === "function" ? bbALSettledGateIndex() : null;
const gateEventCount = _gateEvents && Number.isFinite(Number(_gateEvents.bucketCounts[bucket])) ? Number(_gateEvents.bucketCounts[bucket]) : events.length;
if (gateEventCount < BB_AL_MIN_THRESHOLD_EVENTS) return {
bucket: bucket,
status: "GATHERING",
eventCount: gateEventCount,
required: BB_AL_MIN_THRESHOLD_EVENTS,
currentMultiplier: current,
reason: "Guard needs " + BB_AL_MIN_THRESHOLD_EVENTS + " distinct settled events in this market family; have " + gateEventCount + " (every settled game counts, from the ledger and the tracker)."
};
const cut = Math.max(1, Math.min(events.length - 1, Math.floor(events.length * .7)));
const train = events.slice(0, cut), test = events.slice(cut);
if (test.length < 25) return {
bucket: bucket,
status: "GATHERING",
eventCount: gateEventCount,
usableEvents: events.length,
required: BB_AL_MIN_THRESHOLD_EVENTS,
currentMultiplier: current,
reason: "Only " + events.length + " of the " + gateEventCount + " settled games have a pre-game line, side, edge and threshold saved, so the later-games holdout has " + test.length + " (needs 25)."
};
const grid = Array.from(new Set([ current - .1, current - .05, current, current + .05, current + .1 ].map(v => Math.round(Math.max(BB_AL_THRESHOLD_MULT_MIN, Math.min(BB_AL_THRESHOLD_MULT_MAX, v)) * 100) / 100))).sort((a, b) => a - b);
const baselineTrain = bbALEvaluateMultiplier(train, current);
let best = {
multiplier: current,
...baselineTrain
};
grid.forEach(mult => {
const ev = bbALEvaluateMultiplier(train, mult);
if (ev.utility > best.utility + 1e-9) best = {
multiplier: mult,
...ev
};
});
if (Math.abs(best.multiplier - current) < .001) return {
bucket: bucket,
status: "NO_CHANGE",
eventCount: gateEventCount,
trainCount: train.length,
testCount: test.length,
currentMultiplier: current,
candidateMultiplier: current,
reason: "Current multiplier performed best on the training period."
};
const baseTest = bbALEvaluateMultiplier(test, current);
const candTest = bbALEvaluateMultiplier(test, best.multiplier);
const diffs = candTest.eventScores.map((x, i) => x.score - baseTest.eventScores[i].score);
const ci = bbALBootCi(diffs, 500);
const enoughSelections = baseTest.selectedEvents >= 18 && candTest.selectedEvents >= 18;
const promote = enoughSelections && ci.mean >= .035 && ci.low > 0;
return {
bucket: bucket,
status: promote ? "PROVEN" : "HOLDOUT_FAILED",
eventCount: gateEventCount,
trainCount: train.length,
testCount: test.length,
currentMultiplier: current,
candidateMultiplier: best.multiplier,
trainUtilityCurrent: baselineTrain.utility,
trainUtilityCandidate: best.utility,
testUtilityCurrent: baseTest.utility,
testUtilityCandidate: candTest.utility,
testDelta: ci.mean,
ciLow: ci.low,
ciHigh: ci.high,
baselineSelectedEvents: baseTest.selectedEvents,
candidateSelectedEvents: candTest.selectedEvents,
baselineHitRate: baseTest.hitRate,
candidateHitRate: candTest.hitRate,
reason: promote ? "Candidate improved chronological holdout performance; paired event bootstrap lower bound is above zero." : "Not proven: Guard requires ≥18 selected holdout events on each strategy, mean event-utility lift ≥0.035, and a positive 95% paired-bootstrap lower bound."
};
}
function bbALTeamKeys(sample) {
const comp = String(sample && sample.competitionId || "").trim();
const scope = comp || "LG:" + String(sample && sample.league || "unknown");
return [ sample && sample.teamAName, sample && sample.teamBName ].map(n => (n = bbALNormalizeName(n)) ? scope + "|" + n : "");
}
function bbALPairKey(sample) {
const [a, b] = bbALTeamKeys(sample);
if (!a || !b) return null;
if (/^(winner|handicap)$|(^|_)team_[ab]$/.test(String(sample.marketKey || ""))) return a + "::" + b;
return [ a, b ].sort().join("::");
}
function bbALClamp(v, min, max) {
return Math.max(min, Math.min(max, v));
}
function bbALMean(values) {
return values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0;
}
