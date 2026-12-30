/* PART of index.html. Inside installBBAutonomousLearner, piece 25 of 26. */
function bboReadinessHtml() {
try {
const rows = bboRows(), now = Date.now() + 1, F = bboFunnel(), bt = bboBacktest(rows), E = bbALEscape, pc = (a, b) => b ? (a / b * 100).toFixed(1) + "%" : "NaN";
const estimateNow = bboSnapshotEstimator(rows, now);
const cells = bboCells(rows).map(c => Object.assign(c, {
e: estimateNow({
fam: c.fam,
grp: c.grp,
league: c.league,
mk: c.mk,
t: now
})
})).sort((a, b) => b.n - a.n);
const fd = bboFdr(cells), nl = bboNull(rows, 30), led = bboLedgerRead();
const state = c => c.e.ne >= BBO.UP_MIN_N && c.e.pGood >= BBO.UP_P && c.e.clearsLow ? "PROMOTE-ELIGIBLE (shadow)" : c.e.ne >= BBO.DOWN_MIN_N && c.e.pBad >= BBO.DOWN_P ? "DOWNGRADE-ELIGIBLE (shadow)" : c.n >= BBO.MIN_CELL ? "SHADOW" : "OBSERVE";
const cellRows = cells.slice(0, BBO.MAX_ROWS).map(c => "<tr><td><b>" + E(c.league) + "</b><small>" + E(c.mk) + " · " + E(c.grp) + "</small></td><td>" + c.n + "</td><td>" + pc(c.w, c.n) + "</td><td>" + (c.e.pGood * 100).toFixed(0) + "%</td><td>" + state(c) + "</td><td>" + Math.max(0, Math.ceil(BBO.DOWN_MIN_N - c.e.ne)) + "</td><td>" + Math.max(0, Math.ceil(BBO.UP_MIN_N - c.e.ne)) + "</td></tr>").join("") || '<tr><td colspan="7" class="bbal-empty">No eligible graded games yet.</td></tr>';
let _settledFam = {};
try {
_settledFam = (typeof bbALSettledGateIndex === "function" ? bbALSettledGateIndex() : {}).bucketCounts || {};
} catch (_sfE) {}
const famRows = [ "ft", "h1", "h2", "team", "h1team", "handicap", "quarter", "qext" ].map(k => {
const n = Math.max(F.fam[k] || 0, _settledFam[k] || 0);
return "<tr><td>" + k + "</td><td>" + n + "</td><td>" + Math.max(0, BB_AL_MIN_THRESHOLD_EVENTS - n) + "</td></tr>";
}).join("");
const whyRows = Object.keys(F.why).sort((a, b) => F.why[b] - F.why[a]).map(k => "<tr><td>" + E(k) + "</td><td>" + F.why[k] + "</td></tr>").join("");
return '<section class="bbal-card"><div class="bbal-card-head"><div><div class="bbal-card-title">Overseer evidence tracker</div><div class="bbal-card-sub">Source: replay of the Overseer, report only. Learns from PLAY and threshold-blocked NO PLAY picks. Replays what the Overseer would have done and grades it against the baseline. Live powers are retired, so this replay is a report only.</div></div></div><div class="bbal-tablewrap"><table><thead><tr><th>Walk-forward replay</th><th>Picks</th><th>Hit</th></tr></thead><tbody>' + "<tr><td>Baseline engine PLAYs</td><td>" + bt.base.n + "</td><td>" + pc(bt.base.w, bt.base.n) + "</td></tr>" + "<tr><td>With Overseer (shadow)</td><td>" + bt.shadow.n + "</td><td>" + pc(bt.shadow.w, bt.shadow.n) + "</td></tr>" + "<tr><td>Would downgrade</td><td>" + bt.down.n + "</td><td>" + pc(bt.down.w, bt.down.n) + "</td></tr>" + "<tr><td>Would promote</td><td>" + bt.up.n + "</td><td>" + pc(bt.up.w, bt.up.n) + "</td></tr></tbody></table></div>" + '<div class="bbal-notice"><b>Luck guard:</b> ' + fd.pass + " of " + fd.tested + " league-markets (" + BBO.MIN_CELL + "+ games) beat the minimum win rate after false-discovery control; shuffled outcomes pass about " + nl.toFixed(2) + ". Real passes must clearly exceed that before a result is treated as more than luck.<br><b>Ledger:</b> " + led.length + " cycles, chain " + (bboLedgerOk(led) ? "intact" : "BROKEN") + ".</div>" + '<div class="bbal-tablewrap"><table><thead><tr><th>Threshold family</th><th>Distinct games</th><th>Needed to ' + BB_AL_MIN_THRESHOLD_EVENTS + '</th></tr></thead><tbody>' + famRows + "</tbody></table></div>" + '<div class="bbal-tablewrap"><table><thead><tr><th>Why settled rows are not usable (' + F.f.settled + " settled → " + F.f.pregame + " pre-game → " + F.f.usable + " usable → " + F.uniq + " unique)</th><th>Rows</th></tr></thead><tbody>" + whyRows + "</tbody></table></div>" + '<div class="bbal-tablewrap"><table><thead><tr><th>League · market</th><th>Games</th><th>Win%</th><th>P(beats minimum)</th><th>State</th><th>To 20</th><th>To 40</th></tr></thead><tbody>' + cellRows + "</tbody></table></div></section>";
} catch (e) {
return '<div class="bbal-notice bbal-error">Overseer view failed safely: ' + bbALEscape(String(e && e.message || e)) + "</div>";
}
}
function bboNorm(l) {
return String(l || "").toLowerCase().trim();
}
window.bbALGetState = function() {
return g_bbAL;
};
window.bbALGetDiagnostics = function() {
return {
summary: bbALBuildInsights(),
dbStatus: g_bbAL.dbStatus,
warning: g_bbAL.fallbackWarning,
mode: g_bbAL.mode,
lastTrainingSummary: g_bbAL.lastTrainingSummary
};
};
window.bbALSettleFromCompetition = bbALSettleFromCompetition;
window.__bbALSettleParts = { scores: bbALCompetitionScores, actual: bbALActualForMarket, add: bbALAddBatch, early: bbALEarlyActual };
window.bbALVaultUser = bbALVaultUser;
window.bbALVaultFetch = bbALVaultFetch;
window.bbALSealOriginalPredictionSnapshot = bbALSealOriginalPredictionSnapshot;
window.bbALNormalizeName = bbALNormalizeName;
window.bbALBatchSeasonId = bbALBatchSeasonId;
window.bbALBatchCompetitionId = bbALBatchCompetitionId;
window.bbALCanReviveNoPlay = bbALCanReviveNoPlay;
window.bbALBuildPickForEdge = bbALBuildPickForEdge;
window.bbALRecalcProbability = bbALRecalcProbability;
window.bbALSaveBatch = bbALSaveBatch;
window.bbALScheduleTraining = bbALScheduleTraining;
window.bbALGetLegacyTrackerState = bbALGetLegacyTrackerState;
window.bbALLegacyMarketKey = bbALLegacyMarketKey;
window.bbALNormCbEventId = bbALNormCbEventId;
window.bbALStashKey = bbALStashKey;
window.bbALSettleFromQxStore = bbALSettleFromQxStore;
window.bbALVenueBackfillFromQxStore = bbALVenueBackfillFromQxStore;
window.bbALExplicitVoid = bbALExplicitVoid;
window.bbALCapturePredictionBatch = bbALCapturePredictionBatch;
window.bbALVaultRestore = bbALVaultRestore;
window.__bbALBridge = {
snapshotHashValid: bbALSnapshotHashValid, sealCompact: bbALSealCompact,
vaultUrl: bbALVaultUrl, vaultUser: bbALVaultUser,
deletedIds: function() {
return bbALVaultIdSetLoad(BB_AL_VAULT_TOMBSTONE_KEY, BB_AL_VAULT_TOMBSTONE_CAP);
},
deleteBatches: bbALDeleteBatches,
saveBatch: bbALSaveBatch,
putLocal: bbALPutBatch,
saveMeta: bbALSaveMeta,
invalidate: bbALInvalidateCaches,
scoreResult: bbALScoreResult,
norm: bbALNormalizeName,
buildSample: bbALBuildSampleFromPick,
forecastErrorProfile: bbALForecastErrorProfile,
forceTrain: bbALForceTrain,
init: bbALInit
};
if (typeof window.addEventListener === "function") window.addEventListener("pagehide", bbALFlushFallbackBatchWrites);
const BBR_KEY = "BB_BRAIN_V2";
const bbBr = function() {
try {
return JSON.parse(localStorage.getItem(BBR_KEY) || "null");
} catch (_e) {
return null;
}
}() || {
eras: [],
seg: [],
cold: [],
form: [],
diag: [],
cfg: [],
eraStats: [],
run: {
running: false
},
sig: "",
log: []
};
let bbBrBusy = false, bbBrLastRev = -1, bbBrLastFpAt = 0;
function bbBrSave() {
try {
localStorage.setItem(BBR_KEY, JSON.stringify(bbBr));
} catch (_e) {}
}
function bbBrLog(t) {
bbBr.log.unshift((new Date).toLocaleString() + " · " + t);
bbBr.log.length = Math.min(bbBr.log.length, 25);
}
function bbBrWilson(w, n, z) {
if (!n) return [ 0, 1 ];
const p = w / n, d = 1 + z * z / n, c = p + z * z / (2 * n), s = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n));
return [ (c - s) / d, (c + s) / d ];
}
function bbBrEngineFp() {
const inv = bbALConfigInventory(), tun = {};
inv.forEach(t => {
tun[t.key] = JSON.stringify(t.runtime);
});
const gen = (document.querySelector('meta[name="generator"]') || {}).content || "";
return {
fp: bbALHash(gen + JSON.stringify(tun)),
gen: gen,
tun: tun
};
}
function bbBrCheckEra() {
const cur = bbBrEngineFp(), last = bbBr.eras[bbBr.eras.length - 1];
if (last && last.fp === cur.fp) return false;
const diffs = [];
if (last) {
Object.keys(Object.assign({}, last.tun, cur.tun)).forEach(k => {
if ((last.tun || {})[k] !== cur.tun[k]) diffs.push(k + ": " + (last.tun || {})[k] + " → " + cur.tun[k]);
});
if (last.gen !== cur.gen) diffs.push("engine build: " + last.gen + " → " + cur.gen);
}
bbBr.eras.push({
fp: cur.fp,
gen: cur.gen,
tun: cur.tun,
at: Date.now(),
diffs: diffs.slice(0, 40)
});
bbBr.eras = bbBr.eras.slice(-12);
bbBrLog(last ? "ENGINE CHANGED (" + diffs.length + " differences). Old results kept as separate era; new era scored on its own." : "First engine fingerprint recorded.");
return true;
}
function bbBrRows(includeShadow) {
return bbALLatestByEventMarket(bbALAllMarketRows(), (b, m) => m && m.side && /^(WIN|LOSS)$/i.test(String(m.result || "")) && (includeShadow || String(m.decision || "PLAY").toUpperCase() !== "NO PLAY") && (b.eventDateMs || b.capturedAtMs) != null);
}
function bbBrSegKeys(b, m) {
const mk = m.marketKey, side = String(m.side).toUpperCase(), a = bbALNormalizeName(b.teamAName), c = bbALNormalizeName(b.teamBName), lg = bbALNormalizeName(b.league), pair = bbALPairKey({ marketKey: m.marketKey, league: b.league,
competitionId: b.competitionId,
teamAName: b.teamAName,
teamBName: b.teamBName
});
const ratio = m.baseThreshold ? Math.abs(Number(m.edge) || 0) / m.baseThreshold : null;
const bin = ratio == null ? "edge?" : ratio < 1.25 ? "edge<1.25x" : ratio < 1.75 ? "edge1.25-1.75x" : ratio < 2.5 ? "edge1.75-2.5x" : "edge2.5x+";
const k = [];
const teams = BB_AL_TEAM_MARKETS.has(mk) ? [ mk.endsWith("team_b") ? c : a ] : [ a, c ];
teams.filter(Boolean).forEach(t => k.push([ "Team", t, mk, side ]));
k.push([ "League", lg, mk, side ], [ "Edge size", mk, side, bin ], [ "Confidence", mk, side, bbNormalizeGradeLabel(m.confidence || "UNRATED") ]);
if (pair) k.push([ "Matchup", pair, mk, side ]);
return k.map(x => x[0] + "|" + x.slice(1).join("|"));
}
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
const fhi = bbBrWilson(fw, fn, 1.96)[1], coldValid = fn >= 15 && fhi < .5;
bbBr.coldRule = {
n: fn,
w: fw,
rate: fn ? fw / fn : null,
valid: coldValid
};
bbBr.eraStats = Array.from(eras.entries()).map(([k, v]) => ({
k: k,
n: v.n,
rate: v.w / v.n
})).sort((a, b2) => b2.n - a.n).slice(0, 6);
const byVal = new Map;
rows.forEach(({batch: b, market: m}) => {
const w = /^WIN$/i.test(m.result) ? 1 : 0;
(b.configSnapshot && b.configSnapshot.tunables || []).forEach(t => {
const kk = t.key + "|" + JSON.stringify(t.runtime);
let s = byVal.get(kk);
if (!s) byVal.set(kk, s = {
key: t.key,
val: JSON.stringify(t.runtime),
n: 0,
w: 0
});
s.n++;
s.w += w;
});
});
const perKey = new Map;
byVal.forEach(s => {
if (s.n >= 30) {
if (!perKey.has(s.key)) perKey.set(s.key, []);
perKey.get(s.key).push(s);
}
});
bbBr.cfg = [];
perKey.forEach((list, key) => {
if (list.length < 2) return;
list.sort((a, b2) => b2.w / b2.n - a.w / a.n);
const best = list[0], worst = list[list.length - 1], [l1] = bbBrWilson(best.w, best.n, 1.96), [, h2] = bbBrWilson(worst.w, worst.n, 1.96);
bbBr.cfg.push({
key: key,
best: best.val,
bestRate: best.w / best.n,
bestN: best.n,
worst: worst.val,
worstRate: worst.w / worst.n,
worstN: worst.n,
proven: l1 > h2
});
});
bbBr.cfg.sort((a, b2) => b2.bestRate - b2.worstRate - (a.bestRate - a.worstRate));
bbBr.cfg = bbBr.cfg.slice(0, 8);
bbBr.diag = diag.slice(0, 30);
bbBr.diagTotal = diag.length;
bbBr.stats = {
rows: N,
wins: rows.filter(r => /^WIN$/i.test(r.market.result)).length
};
bbBr.sig = N + "|" + bbBr.eras.length;
bbBr.run = {
running: false,
completedAt: Date.now(),
done: N,
total: N
};
bbBrLog("Backtest over " + N + " settled decisions: " + seg.filter(s => s.status === "TRAP").length + " traps, " + seg.filter(s => s.status === "POCKET").length + " pockets, " + diag.length + " watchdog findings.");
g_bbAL.lastNotice = "Brain backtest finished over " + N + " settled decisions.";
} catch (e) {
bbBr.run = {
running: false,
error: String(e && e.message || e)
};
bbBrLog("Backtest error: " + bbBr.run.error);
}
bbBrBusy = false;
window.bbHeavy.release("brain");
bbBrSave();
try {
if (document.querySelector(".bbbr")) window.renderConfigsPanel();
} catch (_e) {}
}
