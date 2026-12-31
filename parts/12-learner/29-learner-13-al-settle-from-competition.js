/* PART of index.html. Inside installBBAutonomousLearner, piece 13 of 26. */
function bbALSettleFromCompetition(eventId, competition, gameFinal) {
try {
const final = !!(gameFinal || typeof bbIsCompetitionFinalStatus === "function" && bbIsCompetitionFinalStatus(competition));
if (!eventId || !competition) return false;
let _notPlayed = false;
try {
if (typeof bbEspnNotPlayed === "function" && bbEspnNotPlayed(competition.status)) _notPlayed = true;
} catch (_e) {}
const _settleStatus = String(competition.status && (competition.status.type && (competition.status.type.name || competition.status.type.description) || competition.status.name || competition.status.description) || competition.status || "").toLowerCase();
if (bbNotPlayedKind(competition.status) || bbNotPlayedKind({ name: _settleStatus })) _notPlayed = true;
const eid = String(eventId);
const sourceCompetitionId = function() {
try {
return String(typeof bbTrackedCompetitionIdentity === "function" ? bbTrackedCompetitionIdentity(competition) : competition.competitionId || competition.tournamentId || competition.league && competition.league.id || "").trim();
} catch (_e) {
return "";
}
}();
const matching = g_bbAL.batches.filter(b => {
if (String(b.eventId || "") !== eid || !b.markets) return false;
if (!bbALFeedIdentityOk(b, competition, sourceCompetitionId)) return false;
return b.markets.some(m => _notPlayed ? !m.result : final ? !m.forecastErrorFinalVerified || bbALRecheckable(m) : !m.result);
});
try {
g_bbAL.batches.forEach(b => {
if (!b || String(b.eventId || "") !== eid || !Array.isArray(b.markets) || matching.indexOf(b) >= 0) return;
const _bComp = String(bbALBatchCompetitionId(b) || "");
const _sbReason = !_bComp ? "competition_id_unverifiable" : sourceCompetitionId ? "competition_id_mismatch" : "team_identity_unverifiable";
let _sc = false;
b.markets.forEach(m => {
if (m && !m.result && !m.settlementNote && bbALMarkSettleBlock(m, _sbReason)) _sc = true;
});
if (_sc) bbALSaveBatch(b);
});
} catch (_sbE) {}
if (!matching.length) return false;
if (_notPlayed) {
const voided = [];
matching.forEach(batch => {
if (!bbALExplicitVoid(competition, batch)) return;
let ch = false;
batch.markets.forEach(m => {
if (!m || m.result) return;
m.result = "VOID";
m.actualValue = null;
m.settledAt = bbALNowIso();
m.settlementNote = "Event cancelled, abandoned, forfeited or postponed past 48h; market voided, not graded.";
ch = true;
});
if (!ch) return;
batch.settledMarketCount = batch.markets.filter(m => !!m.result).length;
batch.trainingEligibleCount = batch.markets.filter(m => bbALRecordPregameEligible(batch, m) && m.actualValue != null).length;
batch.status = batch.markets.every(m => !!m.result) ? "SETTLED" : "PARTLY SETTLED / NEEDS DATA";
voided.push(batch);
});
if (!voided.length) return false;
bbALInvalidateCaches(true);
voided.forEach(b => bbALSaveBatch(b));
g_bbAL.lastNotice = "Voided " + voided.length + " saved prediction run(s) for event " + eid + " (event not played).";
bbALSaveMeta();
bbALNotify();
return true;
}
const changed = [];
matching.forEach(batch => {
const scores = bbALCompetitionScores(batch, competition);
if (!scores) {
let _ns = false;
batch.markets.forEach(m => {
if (m && !m.result && !m.settlementNote && bbALMarkSettleBlock(m, "no_scores_in_feed")) _ns = true;
});
if (_ns) bbALSaveBatch(batch);
return;
}
if (final && scores.regulationVerified && /^(?:home|away)$/.test(scores.roleA)) {
const aHome = scores.roleA === "home";
batch.finalPeriods = { a: (aHome ? scores.linesHome : scores.linesAway).slice(), b: (aHome ? scores.linesAway : scores.linesHome).slice() };
}
let batchChanged = false;
scores.eventId = batch.eventId;
batch.markets.forEach(m => {
const _again = final && bbALRecheckable(m) ? { result: m.result, actualValue: m.actualValue, actualMargin: m.actualMargin, settledAt: m.settledAt, settlementNote: m.settlementNote, forecastErrorFinalSource: m.forecastErrorFinalSource } : null;
if (m.forecastErrorFinalVerified && !_again) return;
if (!final && m.result) return;
const _sealedMarket = bbALFrozenSnapshotMarket(batch, m), _noCopy = !_sealedMarket && !batch.originalPredictionSnapshot && final && (m.line != null || String(m.marketKey || "").toLowerCase() === "winner");
/* Design: an imported pick never had a frozen copy, so it is graded from its own line and side; it is never used for training. A record whose copy was changed stays refused. */
const _frozenMarket = _sealedMarket || (_noCopy ? m : null);
if (!_frozenMarket) {
if (bbALMarkSettleBlock(m, "snapshot_or_integrity_gate")) batchChanged = true;
return;
}
if (m.line != null && _frozenMarket.line != null && Math.abs(Number(m.line) - Number(_frozenMarket.line)) > 1e-9) return;
if (m.line == null && _frozenMarket.line != null) m.line = Number(_frozenMarket.line);
let actual = final ? bbALActualForMarket(m, scores, competition) : bbALEarlyActual(m, batch, competition, false);
if (final && (actual == null || !Number.isFinite(Number(actual)))) actual = bbALEarlyActual(m, batch, competition, true);
if (!final && (actual == null || !Number.isFinite(Number(actual)))) return;
if (actual == null || !Number.isFinite(Number(actual))) {
if (m.result) return;
const unsupportedNote = "Final event found; this market needs unsupported period data or a manual market value.";
