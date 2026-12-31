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
