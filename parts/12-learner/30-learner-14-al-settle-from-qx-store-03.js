/* PART of index.html. Inside installBBAutonomousLearner, piece 14 of 26. */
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
