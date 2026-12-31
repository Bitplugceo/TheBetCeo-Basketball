/* PART of index.html. */
function pairedBootstrapTest(baselineWins, challengerWins, iterations = 2e3, seed = 1) {
const n = Math.min(Array.isArray(baselineWins) ? baselineWins.length : 0, Array.isArray(challengerWins) ? challengerWins.length : 0);
if (n < 8) return {
significant: false,
p: 1,
ciLow: 0,
ciHigh: 0,
n: n,
meanDelta: 0
};
const deltas = Array.from({
length: n
}, (_, i) => Number(challengerWins[i]) - Number(baselineWins[i]));
const meanDelta = deltas.reduce((a, b) => a + b, 0) / n;
const rnd = _seededRandom(seed);
const reps = Math.max(1e3, Number(iterations) || 2e3);
const boot = new Array(reps);
for (let b = 0; b < reps; b++) {
let sum = 0;
for (let i = 0; i < n; i++) sum += deltas[Math.floor(rnd() * n)];
boot[b] = sum / n;
}
boot.sort((a, b) => a - b);
const ciLow = boot[Math.floor((reps - 1) * .025)];
const ciHigh = boot[Math.floor((reps - 1) * .975)];
let extreme = 0;
for (let b = 0; b < reps; b++) {
let sum = 0;
for (let i = 0; i < n; i++) sum += deltas[i] * (rnd() < .5 ? -1 : 1);
if (Math.abs(sum / n) >= Math.abs(meanDelta)) extreme++;
}
const p = (extreme + 1) / (reps + 1);
return {
significant: p < .05 && meanDelta > 0,
p: p,
ciLow: ciLow,
ciHigh: ciHigh,
n: n,
meanDelta: meanDelta
};
}
function buildWalkForwardFolds(sortedPicks, numFolds = 4) {
const picks = Array.isArray(sortedPicks) ? sortedPicks : [];
const grouped = new Map;
picks.forEach((pick, index) => {
const eventId = String(pick?.eventId || pick?.fixtureMeta?.eventId || pick?.snapshot?.eventId || pick?.snapshot?.fixtureMeta?.eventId || pick?.gameId || pick?.fixtureId || "").trim();
const fallback = [ pick?.eventDate || pick?.snapshot?.eventDate || "", pick?.homeTeam || pick?.teamA || "", pick?.awayTeam || pick?.teamB || "", pick?.league || "" ].join("|").toLowerCase();
const key = eventId ? "event:" + eventId : fallback.replace(/\|/g, "") ? "fallback:" + fallback : "pick:" + index;
if (!grouped.has(key)) grouped.set(key, []);
grouped.get(key).push(pick);
});
const events = Array.from(grouped.values());
const n = events.length;
if (n < 2) return [ {
train: [],
val: picks.slice()
} ];
const minFoldVal = 15;
const usableFolds = Math.max(1, Math.min(Math.max(1, Number(numFolds) || 4), Math.floor(n / (minFoldVal * 2))));
const foldSize = Math.max(1, Math.floor(n / (usableFolds + 1)));
const flatten = groups => groups.reduce((all, group) => all.concat(group), []);
const folds = [];
for (let i = 1; i <= usableFolds; i++) {
const trainEnd = foldSize * i;
const valEnd = i === usableFolds ? n : Math.min(n, foldSize * (i + 1));
if (trainEnd < 10 || valEnd - trainEnd < minFoldVal) continue;
folds.push({
train: flatten(events.slice(0, trainEnd)),
val: flatten(events.slice(trainEnd, valEnd))
});
}
if (!folds.length) {
const splitIdx = Math.max(1, Math.min(n - 1, Math.floor(n * .7)));
folds.push({
train: flatten(events.slice(0, splitIdx)),
val: flatten(events.slice(splitIdx))
});
}
return folds;
}
function benjaminiHochbergFilter(candidates, alpha = .05) {
const m = candidates.length;
if (!m) return [];
const sorted = candidates.slice().sort((a, b) => a.p - b.p);
let cutoffRank = -1;
for (let i = 0; i < m; i++) {
if (sorted[i].p <= (i + 1) / m * alpha) cutoffRank = i;
}
if (cutoffRank < 0) return [];
const keep = new Set(sorted.slice(0, cutoffRank + 1).map(c => c.id));
return candidates.filter(c => keep.has(c.id));
}
