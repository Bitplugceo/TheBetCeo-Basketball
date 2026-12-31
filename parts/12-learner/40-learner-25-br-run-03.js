/* PART of index.html. Inside installBBAutonomousLearner, piece 25 of 26. */
async function bbBrRun(force) {
if (bbBrBusy || g_bbAL.mode === "OFF") return;
if (!window.bbHeavy.acquire("brain")) {
bbBr.sigFull = "";
bbBrLastFpAt = 0;
return;
}
bbBrBusy = true;
bbBr.run = {
running: true,
startedAt: Date.now(),
done: 0,
total: 0
};
bbBrSave();
try {
bbBrCheckEra();
const rows = bbBrRows().sort((x, y) => (x.batch.eventDateMs || x.batch.capturedAtMs) - (y.batch.eventDateMs || y.batch.capturedAtMs));
const N = rows.length, cut = Math.floor(N * .7), agg = new Map, team = new Map, eras = new Map, diag = [];
bbBr.run.total = N;
for (let i = 0; i < N; i++) {
const {batch: b, market: m} = rows[i], win = /^WIN$/i.test(m.result) ? 1 : 0, late = i >= cut;
bbBrSegKeys(b, m).forEach(k => {
let s = agg.get(k);
if (!s) agg.set(k, s = {
n: 0,
w: 0,
en: 0,
ew: 0,
ln: 0,
lw: 0
});
s.n++;
s.w += win;
if (late) {
s.ln++;
s.lw += win;
} else {
s.en++;
s.ew += win;
}
});
const ek = String(m.configFingerprint || m.modelVersion || "unlabelled").slice(0, 24);
let es = eras.get(ek);
if (!es) eras.set(ek, es = {
n: 0,
w: 0
});
es.n++;
es.w += win;
[ bbALNormalizeName(b.teamAName), bbALNormalizeName(b.teamBName) ].forEach(t => {
if (!t) return;
if (!team.has(t)) team.set(t, []);
const own = team.get(t);
/* one pick per game: the picks of one game are won and lost together, so one of them says nothing about a "next" one */
if (!own.length || own[own.length - 1].g !== b.eventKey) own.push({ g: b.eventKey, w: win });
});
const ln = bbALNum(m.line), av = bbALNum(m.actualValue), sd = String(m.side).toUpperCase();
if (ln != null && av != null && (sd === "OVER" || sd === "UNDER") && av !== ln && String(m.marketKey || "").toLowerCase() !== "w_ou") {
const exp = sd === "OVER" === av > ln ? "WIN" : "LOSS";
if (exp !== String(m.result).toUpperCase()) diag.push("GRADING MISMATCH " + b.teamAName + " v " + b.teamBName + " " + m.marketKey + ": " + sd + " " + ln + " actual " + av + " stored " + m.result);
}
if (Number.isFinite(Number(m.edge)) && (sd === "OVER" || sd === "UNDER") && Number(m.edge) > 0 !== (sd === "OVER") && Number(m.edge) !== 0 && !m.appliedCorrection) diag.push("EDGE/SIDE CONTRADICTION " + b.teamAName + " v " + b.teamBName + " " + m.marketKey + " edge " + m.edge + " side " + sd);
if (i % 300 === 299) {
bbBr.run.done = i + 1;
await bbALYieldToBrowser();
}
}
const seg = [];
agg.forEach((s, k) => {
if (s.n < 10) return;
const r = s.w / s.n, [lo, hi] = bbBrWilson(s.w, s.n, 2.576), er = s.en ? s.ew / s.en : null, lr = s.ln ? s.lw / s.ln : null;
let status = "WATCH";
if (hi < .5 && er < .5 && lr < .5 && s.en >= 3 && s.ln >= 3 && s.n >= 12) status = "TRAP"; else if (lo > .5238 && er > .5238 && lr > .5238 && s.en >= 4 && s.ln >= 4 && s.n >= 20) status = "POCKET"; else if (Math.abs(r - .5) < .12) return;
seg.push({
k: k,
n: s.n,
w: s.w,
rate: r,
lo: lo,
hi: hi,
er: er,
lr: lr,
status: status
});
});
seg.sort((a, b2) => a.status === b2.status ? Math.abs(b2.rate - .5) * Math.sqrt(b2.n) - Math.abs(a.rate - .5) * Math.sqrt(a.n) : (a.status === "TRAP" ? 0 : a.status === "POCKET" ? 1 : 2) - (b2.status === "TRAP" ? 0 : b2.status === "POCKET" ? 1 : 2));
bbBr.seg = seg.slice(0, 120);
let fn = 0, fw = 0;
team.forEach((arr, t) => {
for (let i = 5; i < arr.length; i++) {
if (arr.slice(i - 5, i).reduce((a, b2) => a + b2.w, 0) <= 1) {
fn++;
fw += arr[i].w;
}
}
});
