/* PART of index.html. Inside installBBAutonomousLearner, piece 16 of 26. */
function bbALSettledGateIndex() {
if (bbALSettledGateIndexCache) return bbALSettledGateIndexCache;
const events = new Map;
const addEvent = (key, bucket) => {
if (!key || !bucket) return;
let e = events.get(key);
if (!e) {
e = new Set;
events.set(key, e);
}
e.add(bucket);
};
bbALAllMarketRows().forEach(({batch: b, market: m}) => {
if (!b || !m) return;
if (!/^(WIN|LOSS|PUSH)$/i.test(String(m.result || ""))) return;
const bucket = bbALBucket(m.marketKey);
if (!bucket) return;
const dateMs = Number(b.eventDateMs);
if (!Number.isFinite(dateMs) || dateMs <= 0) return;
const idOk = b.eventIdVerified && b.eventId;
const key = idOk ? "id:" + String(b.eventId) : "n|" + String(b.league || "").toLowerCase() + "|" + bbALNormalizeName(b.homeTeam || "") + "|" + bbALNormalizeName(b.awayTeam || "") + "|" + new Date(dateMs).toISOString().slice(0, 10);
addEvent(key, bucket);
});
try {
const st = typeof bbALGetLegacyTrackerState === "function" ? bbALGetLegacyTrackerState() : null;
[ "activePicks", "archivedPicks" ].forEach(k => {
const list = st && Array.isArray(st[k]) ? st[k] : [];
list.forEach(p => {
if (!p) return;
if (!/^(win|loss|push)$/i.test(String(p.resultStatus || ""))) return;
const bucket = bbALBucket(typeof bbALLegacyMarketKey === "function" ? bbALLegacyMarketKey(p.marketKey) : p.marketKey);
if (!bucket) return;
const dateMs = bbALDateMs(p.eventDate || p.startTime || p.kickoffTime || p.scheduledAt || p.eventTimestamp);
if (!dateMs) return;
const eid = String(p.eventId || "").trim();
const lg = String(p.league || "").toLowerCase().trim();
const idOk = eid && !/^manual-/i.test(eid);
const key = idOk ? "id:" + eid : "n|" + lg + "|" + bbALNormalizeName(p.homeTeam || "") + "|" + bbALNormalizeName(p.awayTeam || "") + "|" + new Date(dateMs).toISOString().slice(0, 10);
addEvent(key, bucket);
});
});
} catch (_trk) {}
const bucketCounts = {};
events.forEach(e => e.forEach(bucket => {
bucketCounts[bucket] = (bucketCounts[bucket] || 0) + 1;
}));
bbALSettledGateIndexCache = {
eventCount: events.size,
bucketCounts: bucketCounts
};
return bbALSettledGateIndexCache;
}

function bbALScoreEventAtMultiplier(event, multiplier) {
let sum = 0, selected = 0, win = 0, loss = 0;
multiplier = bbALNum(multiplier);
const recs = multiplier > 0 ? event.records || [] : [];
recs.forEach(r => {
const m = r.market;
const base = bbALNum(m.baseThreshold), edge = bbALNum(m.edge), addon = bbALNum(m.thresholdAddon) || 0;
if (base == null || edge == null) return;
const threshold = base * multiplier + addon;
if (Math.abs(edge) + 1e-9 < threshold) return;
const ret = bbLineScore(m.result);
if (ret == null) return;
selected++;
sum += ret;
if (ret > 0) win++; else if (ret < 0) loss++;
});
return {
score: sum / Math.max(1, selected),
selected: selected,
win: win,
loss: loss
};
}
function bbALBootCi(diffs, nBoot) {
diffs = (Array.isArray(diffs) ? diffs : []).map(bbALNum).filter(v => v != null);
if (!Array.isArray(diffs) || !diffs.length) return {
mean: 0,
low: 0,
high: 0
};
const mean = diffs.reduce((a, b) => a + b, 0) / diffs.length;
const boots = [];
let seed = 1234567 + diffs.length * 31;
const rnd = () => {
seed = Math.imul(seed, 1664525) + 1013904223 >>> 0;
return seed / 4294967296;
};
const count = Math.max(200, Number(nBoot) || 400);
for (let j = 0; j < count; j++) {
let s = 0;
for (let k = 0; k < diffs.length; k++) s += diffs[Math.floor(rnd() * diffs.length)];
boots.push(s / diffs.length);
}
boots.sort((a, b) => a - b);
return {
mean: mean,
low: boots[Math.floor(count * .025)] ?? mean,
high: boots[Math.floor(count * .975)] ?? mean
};
}
function bbALEvaluateMultiplier(events, multiplier) {
const eventScores = events.map(e => bbALScoreEventAtMultiplier(e, multiplier));
const active = eventScores.filter(e => e.selected > 0);
return {
utility: eventScores.reduce((s, e) => s + e.score, 0) / Math.max(1, eventScores.length),
selectedEvents: active.length,
selectedMarkets: active.reduce((s, e) => s + e.selected, 0),
hitRate: active.reduce((s, e) => s + e.win, 0) / Math.max(1, active.reduce((s, e) => s + e.win + e.loss, 0)),
eventScores: eventScores
};
}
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
function bbALFitBias(rows) {
const residuals = rows.map(r => Number(r.actualValue) - Number(r.baseProjection)).filter(Number.isFinite);
const rawGlobal = bbALMean(residuals);
const model = {
version: "bias-2",
keyScope: "competition_scoped_v1",
enabled: false,
n: rows.length,
trainedAt: bbALNowIso(),
globalBias: bbALClamp(rawGlobal * rows.length / (rows.length + 30), -6, 6),
leagueBiases: {},
teamEffects: {},
matchupEffects: {},
validation: null
};
const byLeague = new Map;
rows.forEach(r => {
const lk = String(r.league || "unknown");
if (!byLeague.has(lk)) byLeague.set(lk, []);
byLeague.get(lk).push(r);
});
byLeague.forEach((list, lk) => {
if (list.length < 8) return;
const residual = bbALMean(list.map(r => Number(r.actualValue) - Number(r.baseProjection) - model.globalBias));
model.leagueBiases[lk] = {
value: bbALClamp(residual * list.length / (list.length + 18), -4, 4),
n: list.length
};
});
const teamAgg = new Map;
rows.forEach(r => {
const [keyA, keyB] = bbALTeamKeys(r);
const mk = String(r.marketKey || "").toLowerCase();
const leagueBias = model.leagueBiases[String(r.league || "unknown")]?.value || 0;
const baseResidual = Number(r.actualValue) - Number(r.baseProjection) - model.globalBias - leagueBias;
if (!Number.isFinite(baseResidual)) return;
const add = (name, value) => {
if (!name) return;
if (!teamAgg.has(name)) teamAgg.set(name, []);
teamAgg.get(name).push(value);
};
if (BB_AL_TOTAL_MARKETS.has(mk)) {
add(keyA, baseResidual / 2);
add(keyB, baseResidual / 2);
} else if (BB_AL_TEAM_MARKETS.has(mk)) {
const isA = mk.endsWith("team_a") || mk === "team_a";
add(isA ? keyA : keyB, baseResidual);
} else if (mk === "winner" || mk === "handicap") {
add(keyA, baseResidual / 2);
add(keyB, -baseResidual / 2);
}
});
teamAgg.forEach((list, name) => {
if (list.length < 6) return;
const mean = bbALMean(list);
model.teamEffects[name] = {
value: bbALClamp(mean * list.length / (list.length + 18), -3, 3),
n: list.length
};
});
const pairAgg = new Map;
rows.forEach(r => {
const pair = bbALPairKey(r);
if (!pair) return;
const mk = String(r.marketKey || "").toLowerCase();
const [a, b] = bbALTeamKeys(r);
const lb = model.leagueBiases[String(r.league || "unknown")]?.value || 0;
let predicted = model.globalBias + lb;
if (BB_AL_TOTAL_MARKETS.has(mk)) predicted += (model.teamEffects[a]?.value || 0) + (model.teamEffects[b]?.value || 0); else if (BB_AL_TEAM_MARKETS.has(mk)) predicted += model.teamEffects[mk.endsWith("team_a") || mk === "team_a" ? a : b]?.value || 0; else if (mk === "winner" || mk === "handicap") predicted += (model.teamEffects[a]?.value || 0) - (model.teamEffects[b]?.value || 0);
const remainder = Number(r.actualValue) - Number(r.baseProjection) - predicted;
if (!Number.isFinite(remainder)) return;
if (!pairAgg.has(pair)) pairAgg.set(pair, []);
pairAgg.get(pair).push(remainder);
});
pairAgg.forEach((list, pair) => {
if (list.length < 4) return;
model.matchupEffects[pair] = {
value: bbALClamp(bbALMean(list) * list.length / (list.length + 8), -3, 3),
n: list.length
};
});
return model;
}
