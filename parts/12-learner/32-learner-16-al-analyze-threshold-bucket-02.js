/* PART of index.html. Inside installBBAutonomousLearner, piece 16 of 26. */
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
