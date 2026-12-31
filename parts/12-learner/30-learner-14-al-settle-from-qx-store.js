/* PART of index.html. Inside installBBAutonomousLearner, piece 14 of 26. */
function bbALSettleFromQxStore() {
try {
const st = g_bbAL;
if (!st || !Array.isArray(st.batches) || !st.batches.length) return 0;
const byEvent = new Map;
st.batches.forEach(b => {
if (!b || !b.eventId || !Array.isArray(b.markets)) return;
if (!b.markets.some(m => m && !m.result && !m.settlementNote)) return;
const k = String(b.league || "?").toLowerCase() + ":" + String(b.eventId);
if (!byEvent.has(k)) byEvent.set(k, {
league: b.league,
eventId: String(b.eventId),
batches: []
});
byEvent.get(k).batches.push(b);
});
if (!byEvent.size) return 0;
const changed = [];
byEvent.forEach(e => {
const comp = bbALQxSyntheticCompetition(e.league, bbALQxStoreMatches(e.league, e.eventId));
if (!comp) return;
e.batches.forEach(batch => {
if (Number.isFinite(Number(batch.eventDateMs)) && comp.eventMs != null && Math.abs(Number(batch.eventDateMs) - comp.eventMs) >= 48 * 36e5) return;
if (!bbALFeedIdentityOk(batch, comp)) return;
const scores = bbALCompetitionScores(batch, comp);
if (!scores) return;
let batchChanged = false;
batch.markets.forEach(m => {
if (!m || m.result || m.settlementNote || m.forecastErrorFinalVerified) return;
const mk = String(m.marketKey || "").toLowerCase();
const _frozenMarket = bbALFrozenSnapshotMarket(batch, m);
const hasSnap = !!_frozenMarket;
if (batch.originalPredictionSnapshot && !hasSnap) return;
if (hasSnap && m.line != null && _frozenMarket.line != null && Math.abs(Number(m.line) - Number(_frozenMarket.line)) > 1e-9) return;
if (hasSnap && m.line == null && _frozenMarket.line != null) m.line = Number(_frozenMarket.line);
const _line = bbALNum(hasSnap ? _frozenMarket.line : m.line);
if (_line == null && mk !== "winner") return;
const actual = bbALActualForMarket(m, scores, comp);
if (actual == null || !Number.isFinite(Number(actual))) return;
if (!/^(winner|handicap)$/.test(mk) && (!Number.isFinite(Number(actual)) || Number(actual) < 0)) return;
let actualMargin = null;
if (mk === "w_ou") {
const _wouScope = String(m.marketSettlementScope || "").toLowerCase();
actualMargin = _wouScope === "regulation_only" ? scores.regulationVerified ? scores.regulationTeamAMargin : null : _wouScope === "overtime_included" || m.scopeResolvedBy === "sportybet_incl_overtime" ? scores.teamAMargin : scores.regulationVerified && !scores.overtimeObserved ? scores.regulationTeamAMargin : null;
if (!bbStrictFinite(actualMargin)) return;
}
m.actualValue = Number(actual);
m.settledAt = bbALNowIso();
if (actualMargin != null) m.actualMargin = actualMargin;
if (hasSnap) {
m.forecastErrorFinalVerified = true;
m.forecastErrorFinalSource = "qx-store-final";
}
let res;
if (mk === "w_ou") res = bbALScoreWinnerTotal(hasSnap ? _frozenMarket : m, _line, Number(actual), Number(actualMargin)); else res = bbALScoreResult(hasSnap ? _frozenMarket : m, actual);
if (!res && String(m.decision || "PLAY").toUpperCase() !== "NO PLAY" && !m.forecastOnly) {
m.result = m.settledAt = m.settlementNote = null;
m.forecastErrorFinalVerified = false;
m.forecastErrorFinalSource = null;
if (bbALMarkSettleBlock(m, "unparseable_play_row")) batchChanged = true;
return;
}
m.result = res || "OBSERVED";
if (!res) m.settlementNote = "Actual market value recorded; no directional side/line was available to grade."; else m.settlementNote = null;
m.settleSource = "qx-store";
m.settleSourceKey = comp.qxKey;
if (!hasSnap) m.settlementNote = "Settled from the verified game store (no frozen snapshot on this capture; graded from the stored line and side).";
batchChanged = true;
});
if (!batchChanged) return;
batch.settledMarketCount = batch.markets.filter(x => !!x.result).length;
batch.trainingEligibleCount = batch.markets.filter(x => bbALRecordPregameEligible(batch, x) && x.actualValue != null).length;
batch.status = batch.markets.every(x => !!x.result) ? "SETTLED" : batch.settledMarketCount ? "PARTLY SETTLED / NEEDS DATA" : "PENDING / NEEDS DATA";
changed.push(batch);
});
});
if (changed.length) bbALInvalidateCaches(true);
changed.forEach(b => bbALSaveBatch(b));
if (changed.length) {
g_bbAL.lastNotice = "Recovered " + changed.length + " saved prediction run(s) from the verified game store. NO PLAY markets were graded too.";
bbALSaveMeta();
bbALScheduleTraining();
bbALNotify();
}
return changed.length;
} catch (_e) {
return 0;
}
}
/* Design: a home side that was unknown at the prediction may be filled in later; one that was known may not change. */
function bbALRoleKept(snap, batch) { return [ "", "unknown", String(batch.roleA || "unknown") ].includes(String(snap.roleA || "")); }
