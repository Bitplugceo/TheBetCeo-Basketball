/* PART of index.html. Inside installBBAutonomousLearner, piece 14 of 26. */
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
