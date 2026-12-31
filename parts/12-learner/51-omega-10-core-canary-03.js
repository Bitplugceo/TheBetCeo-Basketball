/* PART of index.html. Inside installBBOmega, piece 10 of 19. */
function calibRows(all) {
const eligible = (Array.isArray(all) ? all : []).filter(({b: b, m: m}) => {
if (!b || !m || String(m.decision).toUpperCase() !== "PLAY" || !/^(WIN|LOSS)$/i.test(String(m.result || ""))) return false;
if (!fin(b.eventDateMs) || !fin(b.capturedAtMs) || !(Number(b.capturedAtMs) < Number(b.eventDateMs))) return false;
if (!b.eventDateVerified || !b.eventIdVerified || b.eventIdentityVerified !== true || b.homeAwayReversedWarning) return false;
if (!b.eventId || !b.eventKey || !histCompetition(b).id) return false;
if (!(fin(m.winProbabilityRaw) || fin(m.winProbability))) return false;
return true;
});
return latestPerEventMarket(eligible).map(({b: b, m: m}) => {
const raw = fin(m.winProbabilityRaw) ? Number(m.winProbabilityRaw) : Number(m.winProbability);
const push = fin(m.pushProbability) ? Number(m.pushProbability) : 0;
const p0 = raw > 1 && raw <= 100 ? raw / 100 : raw, p = p0 / (1 - push);
if (!(p0 > 0 && p0 <= 1 && push >= 0 && push < 1 && p > .5 && p < 1)) return null;
const settledMs = Date.parse(String(m.settledAt || ""));
return {
p: clamp(p, .02, .98),
w: /^WIN$/i.test(m.result) ? 1 : 0,
t: Number(b.eventDateMs),
settledMs: Number.isFinite(settledMs) ? settledMs : NaN,
eventKey: String(b.eventKey),
marketKey: String(m.marketKey || "")
};
}).filter(Boolean).sort((x, y) => x.t - y.t);
}
async function refitCalibration(cal) {
const n = cal.length, fit = {
at: nowMs(),
n: n,
active: false,
a: 1,
b: 0,
rawEce: cal.length ? +eceOf(cal).toFixed(3) : null
};
if (n < 60) {
fit.note = "Need 60+ settled PLAY WIN/LOSS rows with a stored probability; have " + n + ".";
return fit;
}
const byEvent = new Map;
cal.forEach(row => {
if (!row || !row.eventKey || !Number.isFinite(Number(row.t)) || !Number.isFinite(Number(row.settledMs))) return;
const key = String(row.eventKey);
if (!byEvent.has(key)) byEvent.set(key, {
eventKey: key,
eventMs: Number(row.t),
rows: []
});
const group = byEvent.get(key);
group.eventMs = Math.min(group.eventMs, Number(row.t));
group.rows.push(row);
});
const events = Array.from(byEvent.values()).sort((a, b) => a.eventMs - b.eventMs || a.eventKey.localeCompare(b.eventKey));
fit.distinctEvents = events.length;
if (events.length < 2) {
fit.note = "Need at least two distinct verified games to keep event groups on opposite sides of a chronological holdout.";
return fit;
}
const cut = Math.max(1, Math.min(events.length - 1, Math.floor(events.length * .6)));
const holdoutStartMs = events[cut].eventMs;
const train = events.slice(0, cut).flatMap(g => g.rows).filter(r => Number(r.settledMs) < holdoutStartMs);
const hold = events.slice(cut).flatMap(g => g.rows);
fit.trainEvents = cut;
fit.holdoutEvents = events.length - cut;
fit.holdoutStartMs = holdoutStartMs;
fit.trainN = train.length;
fit.holdN = hold.length;
if (train.length < 30 || hold.length < 20) {
fit.note = "Insufficient event-separated holdout: need 30 training rows and 20 later-game rows; have " + train.length + "/" + hold.length + ".";
return fit;
}
const gap = mean(train.map(x => x.p)) - mean(train.map(x => x.w));
fit.gap = +gap.toFixed(3);
if (gap <= .01) {
fit.note = "Not over-confident; no shrink needed.";
return fit;
}
const tf = await fitPlattLite(train);
const holdRaw = eceOf(hold), holdCal = eceOf(hold.map(x => ({
p: calApply(tf, x.p),
w: x.w
})));
const llRaw = logLoss(hold, p => p), llCal = logLoss(hold, p => calApply(tf, p));
fit.holdRawEce = +holdRaw.toFixed(3);
fit.holdCalEce = +holdCal.toFixed(3);
fit.holdRawLogLoss = +llRaw.toFixed(4);
fit.holdCalLogLoss = +llCal.toFixed(4);
fit.active = holdCal < holdRaw && llCal <= llRaw + 1e-6;
if (fit.active) {
const tested = train.concat(hold), full = fitPlattLite(tested);
const last = await full;
fit.a = last.a;
fit.b = last.b;
fit.calEce = +eceOf(tested.map(x => ({
p: calApply(last, x.p),
w: x.w
}))).toFixed(3);
}
fit.note = fit.active ? "Shrink applied after event-grouped chronological holdout: ECE " + (holdRaw * 100).toFixed(1) + " → " + (holdCal * 100).toFixed(1) + " pts; log loss did not worsen." : "Fit did not beat raw probabilities on later whole games — left off.";
return fit;
}
