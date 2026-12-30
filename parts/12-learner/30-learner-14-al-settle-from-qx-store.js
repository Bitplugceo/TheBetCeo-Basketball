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
function bbALFrozenMarketIntegrity(batch, market) {
if (!batch || !market) return null;
const snap = batch.originalPredictionSnapshot;
if (!bbALSnapshotHashValid(snap)) return null;
const fm = bbALFrozenSnapshotMarket(batch, market);
if (!fm) return null;
const s = v => String(v == null ? "" : v);
const n = (a, b) => {
const x = bbALNum(a), y = bbALNum(b);
return x == null || y == null ? x === y : Math.abs(x - y) <= 1e-9;
};
if (s(snap.batchId) !== s(batch.id) || s(snap.eventId) !== s(batch.eventId) || s(snap.eventKey) !== s(batch.eventKey) || s(snap.league) !== s(batch.league) || s(snap.competitionId) !== s(batch.competitionId) || !n(snap.eventDateMs, batch.eventDateMs) || !n(snap.capturedAtMs, batch.capturedAtMs) || s(snap.teamAName) !== s(batch.teamAName) || s(snap.teamBName) !== s(batch.teamBName) || s(snap.teamAId) !== s(batch.teamAId) || s(snap.teamBId) !== s(batch.teamBId) || !bbALRoleKept(snap, batch)) return null;
if (!s(market.id) || s(fm.id) !== s(market.id) || s(fm.marketKey).toLowerCase() !== s(market.marketKey).toLowerCase() || !n(fm.line, market.line) || !n(fm.baseProjection, market.baseProjection) || !n(fm.projection, market.projection) || !n(fm.forecastErrorProjection, market.forecastErrorProjection) || s(fm.forecastErrorProjectionScope || "UNKNOWN") !== s(market.forecastErrorProjectionScope || "UNKNOWN") || s(fm.marketSettlementScope) !== s(market.marketSettlementScope) || !n(fm.otAllowanceUsed, market.otAllowanceUsed) || s(fm.side).toUpperCase() !== s(market.side).toUpperCase()) return null;
return fm;
}
function bbALRecordPregameEligible(batch, market) {
if (!batch || !market || batch.eventDateMs == null || batch.capturedAtMs == null) return false;
if (String(market.marketSettlementScope || "").toLowerCase() === "overtime_included" && String(market.forecastErrorProjectionScope || "").toUpperCase() !== "OVERTIME_INCLUDED") return false;
if (String(market.marketSettlementScope || "").toLowerCase() === "regulation_only" && String(market.forecastErrorProjectionScope || "").toUpperCase() === "OVERTIME_INCLUDED" && [ "ft", "team_a", "team_b", "winner", "handicap", "w_ou" ].includes(String(market.marketKey || "").toLowerCase())) return false;
if (batch.capturedAtMs >= batch.eventDateMs) return false;
let provenanceRelaxed = false;
if (!batch.eventDateVerified || !batch.eventIdVerified || batch.eventIdentityVerified !== true || batch.homeAwayReversedWarning) provenanceRelaxed = true;
if (!bbALSnapshotHashValid(batch.originalPredictionSnapshot)) return false;
const _frozenBatch = batch.originalPredictionSnapshot;
const _recoveredRole = batch.roleARecovered && batch.roleARecovered.role === batch.roleA && (batch.roleA === "home" || batch.roleA === "away");
if (String(_frozenBatch.teamAId || "") !== String(batch.teamAId || "") || String(_frozenBatch.teamBId || "") !== String(batch.teamBId || "") || !_recoveredRole && !bbALRoleKept(_frozenBatch, batch)) return false;
const _frozenMarket = bbALFrozenMarketIntegrity(batch, market);
if (!_frozenMarket || bbALNum(_frozenMarket.baseProjection != null ? _frozenMarket.baseProjection : _frozenMarket.projection) == null) return false;
if (!/^(winner)$/.test(String(market.marketKey || "").toLowerCase()) && _frozenMarket.line == null) return false;
if (market.settledAt) {
const _settled = bbALDateMs(market.settledAt);
if (_settled == null || _settled < Number(batch.eventDateMs)) return false;
}
if (/^(?:VOID|CANCELLED|CANCELED|ABANDONED|NOT_PLAYED)$/i.test(String(market.result || ""))) return false;
if (typeof bbALBatchCompetitionId === "function" && !bbALBatchCompetitionId(batch)) return false;
if (!market.marketKey || !BB_AL_MARKETS.has(String(market.marketKey).toLowerCase())) return false;
if (market.leagueAllowed !== true) return false;
if ([ "team_a", "team_b", "h1_team_a", "h1_team_b", "q1_team_a", "q1_team_b", "winner", "handicap" ].includes(String(market.marketKey).toLowerCase()) && ![ "home", "away" ].includes(batch.roleA)) return false;
if (provenanceRelaxed) return false;
return true;
}
function bbALLatestByEventMarket(markets, predicate) {
const by = new Map;
markets.forEach(row => {
if (!row || !predicate(row.batch, row.market)) return;
const game = row.batch.eventKey || row.batch.eventId || row.batch.id;
if (!game) return;
const k = [ bbALBatchCompetitionId(row.batch) || row.batch.league || "", row.batch.seasonId || "", row.batch.eventKey, String(row.market.marketKey || "").toLowerCase() ].join("|");
const own = row.batch.eventKey ? k : k + "|" + game, prior = by.get(own);
if (!prior || row.batch.capturedAtMs > prior.batch.capturedAtMs) by.set(own, row);
});
return Array.from(by.values()).sort((a, b) => a.batch.eventDateMs - b.batch.eventDateMs);
}
function bbALAllMarketRows() {
if (bbALMarketRowsCache) return bbALMarketRowsCache;
const out = [];
g_bbAL.batches.forEach(batch => (batch.markets || []).forEach(market => out.push({
batch: batch,
market: market
})));
bbALMarketRowsCache = out;
return out;
}
function bbALAllTrainingRows(marketKey) {
const cacheKey = marketKey ? String(marketKey).toLowerCase() : "*";
if (bbALTrainingRowsCache.has(cacheKey)) return bbALTrainingRowsCache.get(cacheKey);
const rows = bbALLatestByEventMarket(bbALAllMarketRows(), (b, m) => {
if (!bbALRecordPregameEligible(b, m)) return false;
const fm = bbALFrozenSnapshotMarket(b, m);
if (!fm) return false;
if (marketKey && String(fm.marketKey).toLowerCase() !== cacheKey) return false;
return m.actualValue != null && bbALNum(fm.baseProjection) != null && !!m.settledAt && Number.isFinite(Date.parse(m.settledAt)) && /^(WIN|LOSS|PUSH)$/i.test(String(m.result || ""));
});
bbALTrainingRowsCache.set(cacheKey, rows);
return rows;
}
const BB_AL_FORECAST_ERROR_MIN_SCOPE_N = 8;
const BB_AL_FORECAST_ERROR_MIN_MATCHUP_N = 5;
const BB_AL_FORECAST_ERROR_PRIOR_STRENGTH = 20;
function bbALForecastErrorProjectionForMarket(marketKey, frozen) {
if (!frozen || typeof frozen !== "object") return null;
const mk = String(marketKey || "").toLowerCase();
const scope = String(frozen.forecastErrorProjectionScope || "").toUpperCase();
const forecast = bbALNum(frozen.forecastErrorProjection);
const otSensitiveScore = new Set([ "ft", "team_a", "team_b", "h2", "w_ou" ]);
const otSensitiveMargin = new Set([ "winner", "handicap" ]);
if (otSensitiveScore.has(mk) || otSensitiveMargin.has(mk)) {
if (forecast == null || ![ "OVERTIME_INCLUDED", "REGULATION_ONLY" ].includes(scope)) return null;
return {
value: forecast,
scope: scope
};
}
const periodForecast = forecast != null ? forecast : bbALNum(frozen.projection);
if (periodForecast == null) return null;
return {
value: periodForecast,
scope: scope || "REGULATION_PERIOD"
};
}
/* the team totals of predictions made before this moment still hold the learner's own points */
const BB_OWN_NUMBER_FROM_MS = Date.UTC(2026, 11, 24, 19, 10);
function bbALForecastErrorRows(marketKey, asOfMs, modelVersion) {
const mkWanted = String(marketKey || "").toLowerCase();
const cutoff = bbALDateMs(asOfMs), version = String(modelVersion || "").trim();
if (cutoff == null || !version) return [];
const cacheKey = [ mkWanted, cutoff, version ].join("|");
if (bbALForecastErrorRowsCache.has(cacheKey)) return bbALForecastErrorRowsCache.get(cacheKey);
const by = new Map;
bbALAllMarketRows().forEach(({batch: batch, market: market}) => {
if (!batch || !market) return;
const mk = String(market.marketKey || "").toLowerCase();
if (mkWanted && mk !== mkWanted) return;
if (!(Number(batch.eventDateMs) < cutoff) || !(Number(batch.capturedAtMs) < cutoff)) return;
if ((mk === "team_a" || mk === "team_b") && Number(batch.capturedAtMs) < BB_OWN_NUMBER_FROM_MS) return;
if (market.forecastErrorFinalVerified !== true) return;
if (!bbALRecordPregameEligible(batch, market)) return;
const frozen = bbALFrozenSnapshotMarket(batch, market);
if (!frozen) return;
const _frozenVersionRecord = {
pipelineCompatId: frozen.pipelineCompatId,
modelVersion: frozen.modelVersion || batch.originalPredictionSnapshot && batch.originalPredictionSnapshot.modelVersion
};
if (bbPipelineCompatIdOf(_frozenVersionRecord) !== version) return;
const actual = bbALNum(market.actualValue), settledAt = bbALDateMs(market.settledAt);
if (actual == null || settledAt == null || settledAt < Number(batch.eventDateMs) || !(settledAt < cutoff)) return;
const projection = bbALNum(frozen.projection), rawProjection = bbALNum(frozen.baseProjection);
const servedProjection = projection != null ? projection : rawProjection != null ? rawProjection + (Number(frozen.appliedCorrection) || 0) : null;
const forecastProjection = bbALForecastErrorProjectionForMarket(mk, frozen);
if (servedProjection == null || !forecastProjection) return;
const nonNegativeScoreMarkets = new Set([ "ft", "h1", "h2", "team_a", "team_b", "h1_team_a", "h1_team_b", "q1", "q2", "q3", "q4", "hq", "lq", "q1_team_a", "q1_team_b" ]);
if (nonNegativeScoreMarkets.has(mk) && (Number(actual) < 0 || Number(servedProjection) < 0 || Number(forecastProjection.value) < 0)) return;
const compId = bbALBatchCompetitionId(batch), seasonId = bbALBatchSeasonId(batch), eventId = String(batch.eventId || batch.eventKey || "").trim();
if (!compId || !seasonId || !eventId) return;
const dedupeKey = compId + "|" + seasonId + "|" + eventId + "|" + mk;
const row = {
batch: batch,
market: market,
marketKey: mk,
league: String(batch.league || "unknown"),
competitionId: String(compId),
seasonId: String(seasonId),
eventId: eventId,
eventDateMs: Number(batch.eventDateMs),
capturedAtMs: Number(batch.capturedAtMs),
actualValue: Number(actual),
projection: Number(servedProjection),
forecastErrorProjection: Number(forecastProjection.value),
forecastErrorProjectionScope: forecastProjection.scope,
error: Number(actual) - Number(forecastProjection.value),
settledAtMs: Number(settledAt),
modelVersion: version,
features: frozen.features && typeof frozen.features === "object" ? frozen.features : null
};
const prior = by.get(dedupeKey);
if (!prior || row.capturedAtMs > prior.capturedAtMs) by.set(dedupeKey, row);
});
const result = Array.from(by.values()).sort((a, b) => a.eventDateMs - b.eventDateMs || a.eventId.localeCompare(b.eventId));
bbALForecastErrorRowsCache.set(cacheKey, result);
return result;
}
