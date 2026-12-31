/* PART of index.html. Inside installBBAutonomousLearner, piece 15 of 26. */
const pairRows = competitionRows.filter(r => bbALPairKey({
marketKey: mk,
competitionId: r.competitionId,
teamAName: r.batch.teamAName,
teamBName: r.batch.teamBName
}) === pairKey);
matchupStats = bbALForecastErrorStats(pairRows);
}
if (matchupStats && matchupStats.n >= BB_AL_FORECAST_ERROR_MIN_MATCHUP_N) {
scope = "exact-matchup";
selectedStats = matchupStats;
}
if (selectedStats) sd = blendSd(baseSd, selectedStats, BB_AL_FORECAST_ERROR_PRIOR_STRENGTH);
const usable = !!(selectedStats && selectedStats.n >= 5 && Number.isFinite(Number(selectedStats.sd)) && Number(selectedStats.sd) > 0 && Number.isFinite(sd) && sd > 0);
const result = {
usable: usable,
sd: Number.isFinite(sd) && sd > 0 ? sd : baseSd,
n: selectedStats ? selectedStats.n : 0,
marketN: marketStats.n,
leagueN: leagueStats.n,
competitionN: competitionStats.n,
teamN: teamStats ? teamStats.n : 0,
matchupN: matchupStats ? matchupStats.n : 0,
bias: selectedStats ? Number(selectedStats.bias) * (selectedStats.n / (selectedStats.n + BB_AL_FORECAST_ERROR_PRIOR_STRENGTH)) : null,
mae: selectedStats ? selectedStats.mae : null,
rmse: selectedStats ? selectedStats.rmse : null,
featureDependence: selectedStats && selectedStats.featureDependence ? selectedStats.featureDependence : {
pace: bbALForecastFeatureCorrelation(competitionRows, "pace"),
net: bbALForecastFeatureCorrelation(competitionRows, "net"),
ortg: bbALForecastFeatureCorrelation(competitionRows, "ortg"),
drtg: bbALForecastFeatureCorrelation(competitionRows, "drtg")
},
scope: usable ? scope : "insufficient-ledger-data",
source: usable ? "verified pregame final all-market forecast errors" : "league-scaled conservative prior",
marketKey: mk,
league: lk,
competitionId: comp || null,
seasonId: season || null,
modelVersion: version,
cutoffMs: cutoff
};
bbALForecastErrorProfileCache.set(cacheKey, result);
return result;
}
/* Design: A record without a price counts like any other; market lines are what matters. */
function bbALGateAllowedForThreshold(m) {
return !!m && (m.gateClass === "PLAY" || m.gateClass === "THRESHOLD_BLOCK") && m.side && bbALNum(m.edge) != null && bbALNum(m.baseThreshold) != null && [ "WIN", "LOSS", "PUSH" ].includes(String(m.result || "").toUpperCase());
}
function bbALGetThresholdEvents(bucket) {
if (bbALThresholdEventsCache.has(bucket)) return bbALThresholdEventsCache.get(bucket);
const rows = bbALLatestByEventMarket(bbALAllMarketRows(), (b, m) => {
if (!bbALRecordPregameEligible(b, m) || !bbALGateAllowedForThreshold(m)) return false;
return bbALBucket(m.marketKey) === bucket;
});
const by = new Map;
rows.forEach(r => {
const k = r.batch.eventKey || r.batch.eventId || r.batch.id;
if (!k) return;
if (!by.has(k)) by.set(k, {
key: k,
eventDateMs: r.batch.eventDateMs,
records: []
});
by.get(k).records.push(r);
});
const result = Array.from(by.values()).sort((a, b) => a.eventDateMs - b.eventDateMs);
bbALThresholdEventsCache.set(bucket, result);
return result;
}
