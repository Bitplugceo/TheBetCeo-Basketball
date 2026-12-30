/* PART of index.html. */
function bbLossForensics(rows) {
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
let plays = 0, wins = 0, losses = 0;
const cats = {
marginal: 0,
nearMiss: 0,
blowout: 0,
trapVetoed: 0
};
const segs = {};
list.forEach(r => {
const m = r && r.m ? r.m : null;
if (!r || !m) return;
if (!/^LOSS$/i.test(String(m.result || ""))) {
if (/^WIN$/i.test(String(m.result || ""))) {
plays++;
wins++;
const sg = String(r.league || "?").toLowerCase() + "|" + String(r.mk || "?").toLowerCase();
segs[sg] = segs[sg] || {
n: 0,
l: 0,
key: sg
};
segs[sg].n++;
}
return;
}
plays++;
losses++;
const sg = String(r.league || "?").toLowerCase() + "|" + String(r.mk || "?").toLowerCase();
segs[sg] = segs[sg] || {
n: 0,
l: 0,
key: sg
};
segs[sg].n++;
segs[sg].l++;
const p0 = Number(r.p0), line = Number(r.line), actual = Number(r.actual);
if (fin(p0) && fin(line) && Math.abs(p0 - line) <= 1) cats.marginal++;
if (fin(actual) && fin(line) && Math.abs(actual - line) <= 2) cats.nearMiss++;
if (fin(actual) && fin(p0) && Math.abs(actual - p0) >= 15) cats.blowout++;
const trap = m && m.features && m.features.omega && m.features.omega.trap;
if (trap && trap.wouldVeto === true) cats.trapVetoed++;
});
if (plays < 1) return out;
const overallLossRate = losses / plays;
const hot = Object.keys(segs).map(k => {
const s = segs[k];
return {
key: s.key,
n: s.n,
losses: s.l,
lossRate: s.l / s.n,
lowBound: wilsonLow(s.l, s.n, 1.645)
};
}).filter(s => s.n >= 8 && s.lowBound > overallLossRate + .1).sort((a, b) => b.losses * (b.lowBound - overallLossRate) - a.losses * (a.lowBound - overallLossRate)).slice(0, 5);
out.summary = {
plays: plays,
wins: wins,
losses: losses,
winRate: +(wins / plays).toFixed(4),
overallLossRate: +overallLossRate.toFixed(4),
categories: Object.assign({}, cats),
hotSegments: hot,
at: (new Date).toISOString()
};
if (losses >= 15) {
const topCat = Object.keys(cats).sort((a, b) => cats[b] - cats[a])[0];
const pct = Math.round(cats[topCat] / losses * 100);
out.findings.push({
sev: "INFO",
id: "loss-forensics",
title: "Loss forensics over " + plays + " settled rows (played + blocked counterfactuals): " + losses + " losses; " + (cats[topCat] ? "top pattern is " + topCat + " (" + pct + "% of losses)" : "none of the four known patterns explains them"),
detail: "marginal (edge <= 1 pt at pick): " + cats.marginal + " · near-miss (within 2 pts of the line): " + cats.nearMiss + " · blowout (missed projection by 15+ pts): " + cats.blowout + " · trap model wanted a veto: " + cats.trapVetoed + ". Descriptive only — nothing is auto-changed.",
fix: ""
});
}
hot.slice(0, 2).forEach(s0 => {
out.findings.push({
sev: s0.n >= 12 && s0.lowBound > overallLossRate + .15 ? "MED" : "INFO",
id: "loss-hotseg-" + s0.key,
title: "Loss hot spot " + s0.key + ": " + s0.losses + " losses in " + s0.n + " graded predictions (" + Math.round(s0.lossRate * 100) + "%)",
detail: "Loss rate is statistically above the overall " + Math.round(overallLossRate * 100) + "% (90% Wilson lower bound " + Math.round(s0.lowBound * 100) + "%). Descriptive only — no gate or config is changed by this finding.",
fix: ""
});
});
return out;
}
