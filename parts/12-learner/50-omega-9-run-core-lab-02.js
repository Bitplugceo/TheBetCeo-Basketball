/* PART of index.html. Inside installBBOmega, piece 9 of 19. */
const err = (th, arr) => {
const e = [];
arr.forEach(r => {
const v = coreProj(r.s, th.wo, th.hc, th.rho, r.mkt);
e.push(Number.isFinite(v) ? Math.abs(r.actual - v) : NaN);
});
return e;
};
const both = (one, two, arr) => { const x = err(one, arr), y = err(two, arr); return x.map((v, i) => [ v, y[i] ]).filter(p => p.every(Number.isFinite)); };
const applied = S.core.applied[scopeKey] || {};
const appRho = Number.isFinite(Number(applied.recency)) && Number(applied.recency) > 0 ? Number(applied.recency) : 1;
const def = {
wo: Number.isFinite(Number(applied.offense)) ? Number(applied.offense) : .5,
hc: Number.isFinite(Number(applied.h2h)) ? Number(applied.h2h) : .35,
rho: appRho
};
const _defErr = await errSoon(def, _trainRows), trainDef = mean(_defErr.filter(Number.isFinite));
let best = {
th: def,
mae: trainDef
};
let lead = 1e-9;
for (const th of grid) {
const _thErr = await errSoon(th, _trainRows), pairs = _defErr.map((v, i) => [ v, _thErr[i] ]).filter(p => p.every(Number.isFinite)), m = mean(pairs.map(p => p[1])), gain = mean(pairs.map(p => p[0] - p[1]));
if (!pairs.length || !(gain > lead)) continue;
lead = gain + 1e-9;
best = {
th: th,
mae: m
};
}
await breath();
const held = both(def, best.th, _holdRows), eD = held.map(p => p[0]), diffs = held.map(p => p[0] - p[1]);
S.core.looks = S.core.looks && typeof S.core.looks === "object" ? S.core.looks : {};
const ci = bootCI(diffs, 800, best.th.wo === def.wo && best.th.hc === def.hc && best.th.rho === def.rho ? .05 : bbOmegaLookAlpha(S.core.looks, scopeKey));
const engMae = mean(_holdRows.map(r => r.eng)), repMae = mean(eD);
res.replica = {
defaultMae: +repMae.toFixed(2),
engineMae: +engMae.toFixed(2),
fidelity: +(repMae / Math.max(.01, engMae)).toFixed(2)
};
if (qxN) res.note += srcTxt;
res.best = best.th;
res.gain = {
mean: +ci.mean.toFixed(3),
low: +ci.low.toFixed(3),
high: +ci.high.toFixed(3)
};
const isDefault = best.th.wo === def.wo && best.th.hc === def.hc && best.th.rho === def.rho;
if (isDefault) {
res.status = "KEEP";
res.note = "Current baseline was already best of the tested offense/defense, H2H and recency settings.";
} else if (N >= minGames && _holdRows.length >= 48 && settledN >= minGames && ci.low > 0 && ci.mean >= .15 && res.replica.fidelity <= 1.15) {
res.status = "PROVEN";
res.note = "Beats the current blend on unseen later games by " + ci.mean.toFixed(2) + " pts MAE (95% range " + ci.low.toFixed(2) + " to " + ci.high.toFixed(2) + ").";
} else if (ci.mean > 0) {
res.status = "PROMISING";
res.note = "Better on later games by " + ci.mean.toFixed(2) + " pts but not yet proven (95% range " + ci.low.toFixed(2) + " to " + ci.high.toFixed(2) + "; " + N + " games).";
} else {
res.status = "KEEP";
res.note = "Alternatives did not hold up on unseen later games — settings kept.";
}
}
return res;
};
for (const mkt of Object.keys(SID)) {
const rows = [];
for (const r of latest) {
if (r.m.marketKey !== mkt) continue;
await breath();
const s = extractSeries(r.b, mkt, r.m);
if (!s || s.aS.length < 3 || s.bS.length < 3 || s.aA.length < 3 || s.bA.length < 3) continue;
const p0 = fin(r.m.projection) ? Number(r.m.projection) : num(r.m.baseProjection);
if (p0 != null) rows.push({
t: r.b.eventDateMs,
s: s,
src: s.src || "captured",
mkt: mkt,
actual: Number(r.m.actualValue),
eng: Math.abs(Number(r.m.actualValue) - p0),
cap: r.b.capturedAtMs,
settledAtMs: Date.parse(r.m.settledAt),
lg: lgOf(r.b),
batch: r.b
});
}
rows.sort((a, b) => a.t - b.t);
out[mkt] = await fitScope(rows, mkt, mkt, settledCountFor(mkt, null));
const byComp = {};
rows.forEach(r => {
const comp = compOf(r.batch);
const key = r.lg + "|COMP:" + comp;
(byComp[key] = byComp[key] || []).push(r);
});
const _settledByScope = settledByMkt.get(mkt) || new Map;
