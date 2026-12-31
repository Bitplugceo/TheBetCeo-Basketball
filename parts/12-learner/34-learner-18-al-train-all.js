/* PART of index.html. Inside installBBAutonomousLearner, piece 18 of 26. */
function bbALFirstId(list) {
const v = list.find(x => typeof x === "string" && x.trim() !== "" || typeof x === "number" && Number.isFinite(x));
return v == null ? "" : String(v).trim();
}
function bbALBatchCompetitionId(batch) {
const b = batch || {}, f = b.fixtureMeta || b.fixture || b.matchMeta || b.eventMeta || {}, c = f.competition || f.comp || f.tournament || f.uniqueTournament || {};
return bbALFirstId([ b.competitionId, b.competitionID, b.competition_id, f.competitionId, f.competitionID, f.competition_id, f.tournamentId, f.uniqueTournamentId, c.id, c.uid, c.competitionId ]);
}
function bbALBatchSeasonId(batch) {
const b = batch || {}, f = b.fixtureMeta || b.fixture || b.matchMeta || b.eventMeta || {}, snap = b.originalPredictionSnapshot || b.predictionSnapshot || {};
const season = f.season || b.season || snap.season || {};
return bbALFirstId([ b.seasonId, b.seasonID, b.season_id, f.seasonId, f.seasonID, f.season_id, season.id, season.year, snap.seasonId ]);
}
function bbALScheduleTraining(force) {
if (force === true) bbALTrainingNextForce = true; /* a pass asked for by hand is not lost when it is planned again */
if (bbALLastTrainingTimer) clearTimeout(bbALLastTrainingTimer);
bbALLastTrainingTimer = setTimeout(function() {
const f = bbALTrainingNextForce; bbALTrainingNextForce = false; bbALTrainAll(f).catch(function(e) {
g_bbAL.lastNotice = "Learning pass warning: " + String(e && e.message || e);
bbALSaveMeta();
});
}, 2e4);
}
async function bbALTrainAll(force) {
if (g_bbAL.mode === "OFF") return null;
if (bbALTrainingBusy) {
bbALTrainingRerunRequested = true; bbALTrainingRerunForce = bbALTrainingRerunForce || !!force;
return null;
}
await bbALInit();
if (bbALTrainingBusy) {
bbALTrainingRerunRequested = true; bbALTrainingRerunForce = bbALTrainingRerunForce || !!force;
return null;
}
const settledRows = [];
for (const r of bbALAllMarketRows()) {
if (window.bbBreath && window.bbBreath.due()) await window.bbBreath(true);
if (bbALRecordPregameEligible(r.batch, r.market) && r.market.actualValue != null && !!r.market.settledAt && /^(WIN|LOSS|PUSH)$/i.test(String(r.market.result || ""))) settledRows.push(r);
}
if (bbALTrainingBusy) return bbALTrainAll(force); /* another one began meanwhile: it runs once more after that */
const uniqueKeys = new Set(settledRows.map(r => [ bbALBatchCompetitionId(r.batch), bbALBatchSeasonId(r.batch), r.batch.eventKey, String(r.market.marketKey || "").toLowerCase() ].join("|")));
if (g_bbAL.lastTrainingSettledKeys > uniqueKeys.size) g_bbAL.lastTrainingSettledKeys = uniqueKeys.size;
if (!force && uniqueKeys.size < g_bbAL.lastTrainingSettledKeys + BB_AL_MIN_NEW_SETTLED) return null;
if (uniqueKeys.size < 60) {
g_bbAL.lastTrainingSummary = {
status: "GATHERING",
eligibleRows: uniqueKeys.size,
nextTrainingAt: Math.max(60, g_bbAL.lastTrainingSettledKeys + BB_AL_MIN_NEW_SETTLED),
note: "Recording all predictions; automatic promotion waits for enough verified pre-game settlements."
};
g_bbAL.lastNotice = "Learning: gathering verified pre-game settlements (" + uniqueKeys.size + "). No configuration changed.";
g_bbAL.lastTrainingBatchCount = g_bbAL.batches.length;
g_bbAL.lastTrainingSettledKeys = uniqueKeys.size;
g_bbAL.lastTrainingAt = bbALNowIso();
bbALSaveMeta();
bbALNotify();
return g_bbAL.lastTrainingSummary;
}
if (!window.bbHeavy.acquire("al-train")) {
if (force) setTimeout(function() {
bbALTrainAll(true).catch(function() {});
}, 8e3); else bbALScheduleTraining();
return null;
}
bbALTrainingBusy = true;
try {
const tests = {};
const marketKeys = Array.from(new Set(settledRows.map(r => String(r.market.marketKey || "").toLowerCase()))).filter(mk => BB_AL_MARKETS.has(mk));
for (let i = 0; i < marketKeys.length; i++) {
if (i > 0) await bbALYieldToBrowser();
const mk = marketKeys[i];
const result = bbALFitBiasWithValidation(mk);
tests["projection:" + mk] = Object.assign({}, result, {
model: undefined
});
if (result.status === "PROVEN" && result.model) {
var _frzG = window.BB_ENGINE_OVERHAUL_FREEZE;
