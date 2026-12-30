/* PART of index.html. */
function actualForMarket(pick) {
if (!pick) return NaN;
const mk = String(pick.marketKey || pick.snapshot?.marketKey || "").toLowerCase();
const raw = pick.actualScore;
if (raw == null || raw === "") return NaN;
if (mk === "winner" || MoreMarkets.has(mk)) return NaN;
if (typeof raw === "number") return Number.isSafeInteger(raw) && raw >= 0 ? raw : NaN;
const s = String(raw).trim();
const parsed = typeof parseFinalScore === "function" ? parseFinalScore(s) : {
total: NaN,
home: NaN,
away: NaN
};
const looksScoreline = /^\d+\s*[-–:]\s*\d+$/.test(s);
if (mk === "ft") return Number.isFinite(parsed.total) ? parsed.total : NaN;
if (mk === "h1") {
if (looksScoreline) return Number.isFinite(parsed.total) ? parsed.total : NaN;
const n = /^\d+$/.test(s) ? Number(s) : NaN;
return Number.isSafeInteger(n) && n >= 0 ? n : NaN;
}
if ([ "team_a", "team_b", "h1_team_a", "h1_team_b", "q1_team_a", "q1_team_b" ].includes(mk)) {
if (looksScoreline) {
const _v = /team_b$/.test(mk) ? parsed.away : parsed.home;
return Number.isSafeInteger(_v) && _v >= 0 ? _v : NaN;
}
const n = /^\d+$/.test(s) ? Number(s) : NaN;
return Number.isSafeInteger(n) && n >= 0 ? n : NaN;
}
return Number.isFinite(parsed.total) ? parsed.total : NaN;
}
const BB_TUNER_REPLAYABLE_KEYS = Object.freeze([ "edgeFTPointThreshold", "edgeH1PointThreshold", "edgeTeamPointThreshold" ]);
const BB_TUNER_REPLAY_MARKETS = Object.freeze({
ft: 1,
h1: 1,
team_a: 1,
team_b: 1
});
function evaluatePickWithParams(pick, paramOverrides) {
if (!pick || pick.actualScore == null) return null;
const mk = String(pick.marketKey || "").toLowerCase();
if (!BB_TUNER_REPLAY_MARKETS[mk]) return null;
const numericActual = typeof actualForMarket === "function" ? actualForMarket(pick) : NaN;
const edge = bbStrictFinite(pick.edge) ? Number(pick.edge) : NaN;
const lineVal = bbStrictFinite(pick.lineAtPick) ? Number(pick.lineAtPick) : bbStrictFinite(pick.line) ? Number(pick.line) : NaN;
const storedWin = bbStrictFinite(pick.winProbability) && Number(pick.winProbability) >= 0 && Number(pick.winProbability) <= 1 ? Number(pick.winProbability) : NaN, storedPush = bbStrictFinite(pick.pushProbability) && Number(pick.pushProbability) >= 0 && Number(pick.pushProbability) < 1 ? Number(pick.pushProbability) : NaN;
if (!Number.isFinite(numericActual) || !Number.isFinite(edge) || !(lineVal > 0) || !Number.isFinite(storedWin) || !Number.isFinite(storedPush)) return null;
const league = pick.league || pick.snapshot?.league;
const noPlay = {
decision: "NO PLAY",
side: null,
win: false,
push: false,
loss: false,
isNoPlay: true
};
const previous = window.__bbTunerReplayOverrides;
window.__bbTunerReplayOverrides = paramOverrides || null;
try {
const decision = getPick(edge, lineVal, league, mk, {
underEdgeFactorOverride: paramOverrides?.underEdgeFactor,
strictThreshold: true
});
if (decision === "NO PLAY") return noPlay;
const side = getPickSideFromText(decision);
if (side !== String(pick.side || "").toLowerCase()) return noPlay;
let win = false, push = false, loss = false;
if (numericActual === lineVal) push = true; else if (side === "over") {
if (numericActual > lineVal) win = true; else loss = true;
} else if (side === "under") {
if (numericActual < lineVal) win = true; else loss = true;
}
return {
decision: decision,
side: side,
win: win,
push: push,
loss: loss,
isNoPlay: false,
winProbability: storedWin,
pushProbability: storedPush,
lossProbability: Math.max(0, 1 - storedWin - storedPush),
proj: bbStrictFinite(pick.projection) ? Number(pick.projection) : bbStrictFinite(pick.proj) ? Number(pick.proj) : NaN,
actual: numericActual,
lineVal: lineVal
};
} catch (e) {
engineDebug("evaluatePickWithParams failed", {
league: league,
marketKey: mk,
error: e?.message || String(e)
});
return null;
} finally {
window.__bbTunerReplayOverrides = previous;
}
}
function buildRecordFromEval(evalResults = []) {
const base = {
wins: 0,
losses: 0,
pushes: 0,
net: 0,
decided: 0,
scoring: "win-loss"
};
(Array.isArray(evalResults) ? evalResults : []).forEach(r => {
if (!r || r.isNoPlay) return;
if (r.win) base.wins++; else if (r.loss) base.losses++; else if (r.push) base.pushes++;
if (r.win || r.loss) {
base.decided += 1;
base.net += r.win ? 1 : -1;
}
});
return base;
}
function _seededRandom(seed) {
let s = seed >>> 0;
return function() {
s = s * 1664525 + 1013904223 >>> 0;
return s / 4294967296;
};
}
function seededShuffle(arr, seed) {
const rnd = _seededRandom(seed);
const out = arr.slice();
for (let i = out.length - 1; i > 0; i--) {
const j = Math.floor(rnd() * (i + 1));
[out[i], out[j]] = [ out[j], out[i] ];
}
return out;
}
class EngineInvariantError extends Error {
constructor(message = "Engine invariant failed") {
super(message);
this.name = "EngineInvariantError";
}
}
function assertInvariant(condition, label, context) {
if (condition) return true;
const _label = label != null && label !== "" ? String(label) : "unnamed_invariant";
window.__engineInvariantFailed = true;
window.__engineInvariantFailure = {
label: _label,
context: context,
ts: (new Date).toISOString()
};
try {
engineDebug("INVARIANT FAILED: " + _label, context || {});
} catch (e) {
console.error("[BB Engine] engineDebug failed while reporting invariant", _label, e);
}
throw new EngineInvariantError(_label || "Engine invariant failed");
}
function computeRMSE(evalResults) {
const valid = (evalResults || []).filter(r => r && !r.isNoPlay && bbStrictFinite(r.proj) && bbStrictFinite(r.actual) && bbStrictFinite(r.lineVal) && r.lineVal !== 0);
if (!valid.length) return null;
const sq = valid.reduce((s, r) => s + Math.pow((r.proj - r.actual) / r.lineVal, 2), 0);
return Math.sqrt(sq / valid.length);
}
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
