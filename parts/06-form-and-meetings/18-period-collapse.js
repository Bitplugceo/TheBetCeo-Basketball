/* PART of index.html. */
function bbPeriodCollapse(rows) {
const fin = v => bbStrictFinite(v);
const wilsonLow = (w, n, z) => {
if (!n) return 0;
const p = w / n, d = 1 + z * z / n, c = p + z * z / (2 * n), sd = z * Math.sqrt(Math.max(0, p * (1 - p) / n + z * z / (4 * n * n)));
return Math.max(0, (c - sd) / d);
};
const out = {
summary: null,
findings: []
};
const list = Array.isArray(rows) ? rows : [];
const PERIOD_MK = /^(h1|h2|q[1-4])$/;
const byEvent = new Map;
const biases = {};
list.forEach(r => {
const b = r && r.b ? r.b : null, m = r && r.m ? r.m : null;
if (!r || !m) return;
const mk = String(r.mk || m.marketKey || "").toLowerCase();
if (!fin(r.p0) || !fin(r.actual)) return;
if (PERIOD_MK.test(mk)) {
const key = String(r.league || "?").toLowerCase() + "|" + mk;
const o = biases[key] = biases[key] || {
key: key,
n: 0,
sum: 0
};
o.n++;
o.sum += Number(r.actual) - Number(r.p0);
}
if (mk !== "ft" && mk !== "h1") return;
if (!b || !fin(r.line)) return;
const ek = String(b.eventKey || "").trim() + "|" + String(b.competitionId == null ? "" : b.competitionId).trim();
if (ek === "|") return;
const e = byEvent.get(ek) || {
league: String(r.league || "?").toLowerCase(),
ft: null,
h1: null
};
e[mk] = {
p0: Number(r.p0),
actual: Number(r.actual)
};
byEvent.set(ek, e);
});
let events = 0, collapses = 0, surges = 0, gapSum = 0;
const perLeague = {};
byEvent.forEach(e => {
if (!e.ft || !e.h1 || !(e.ft.actual > 0) || !(e.ft.p0 > 0)) return;
events++;
const gap = e.h1.actual / e.ft.actual - e.h1.p0 / e.ft.p0;
gapSum += gap;
const lg = perLeague[e.league] = perLeague[e.league] || {
league: e.league,
n: 0,
collapses: 0,
surges: 0,
gapSum: 0
};
lg.n++;
lg.gapSum += gap;
if (gap >= .08) {
collapses++;
lg.collapses++;
} else if (gap <= -.08) {
surges++;
lg.surges++;
}
});
const biasList = Object.keys(biases).map(k => {
const o = biases[k];
return {
key: o.key,
n: o.n,
bias: +(o.sum / o.n).toFixed(2)
};
}).filter(o => o.n >= 25 && Math.abs(o.bias) >= 2).sort((a, b) => Math.abs(b.bias) - Math.abs(a.bias)).slice(0, 5);
if (events < 1 && !biasList.length) return out;
out.summary = {
at: (new Date).toISOString(),
events: events,
collapses: collapses,
surges: surges,
collapseRate: events ? +(collapses / events).toFixed(4) : null,
meanGap: events ? +(gapSum / events).toFixed(4) : null,
byLeague: Object.keys(perLeague).map(k => {
const lg = perLeague[k];
return {
league: lg.league,
n: lg.n,
collapses: lg.collapses,
surges: lg.surges,
meanGap: +(lg.gapSum / lg.n).toFixed(4)
};
}).sort((a, b) => b.n - a.n).slice(0, 8),
periodBiases: biasList
};
Object.keys(perLeague).forEach(k => {
const lg = perLeague[k];
if (lg.n < 20) return;
const low = wilsonLow(lg.collapses, lg.n, 1.645);
if (low < .2) return;
out.findings.push({
sev: low >= .28 ? "MED" : "INFO",
id: "period-collapse-" + lg.league,
title: "Second-half collapse pattern in " + lg.league + ": " + lg.collapses + " of " + lg.n + " scored games (" + Math.round(lg.collapses / lg.n * 100) + "%) had a first half far heavier than projected",
detail: "A collapse is an event whose actual 1H share of total points beat the projected 1H share by 8 or more percentage points. 90% Wilson lower bound on the collapse rate is " + Math.round(low * 100) + "%. Reverse surges: " + lg.surges + ". Descriptive only — no period model is changed.",
fix: ""
});
});
biasList.slice(0, 2).forEach(o => {
out.findings.push({
sev: o.n >= 40 && Math.abs(o.bias) >= 3 ? "MED" : "INFO",
id: "period-bias-" + o.key,
title: o.key.toUpperCase() + " projections run " + (o.bias > 0 ? "cold" : "hot") + " by " + Math.abs(o.bias) + " pts on average",
detail: "Across " + o.n + " settled lab rows (strict and relaxed provenance), actuals averaged " + (o.bias > 0 ? "+" : "") + o.bias + " pts vs the period projection. Descriptive only — gates and tunables are untouched.",
fix: ""
});
});
return out;
}
