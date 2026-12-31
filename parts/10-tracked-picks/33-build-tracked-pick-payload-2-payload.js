/* PART of index.html. Inside buildTrackedPickPayload, piece 2 of 2. */
function getPaceRiskForMarket(_market, _dx = {}) {
return false;
}
function getDefFloorForMarket(market, dx = {}) {
if (market === "h1" || market === "h1_team_a" || market === "h1_team_b") return !!dx.h1DefensiveFloorFlag;
return !!dx.defensiveFloorFlag;
}
const sampleTier = getSampleTierForMarket(marketKey, diagnostics);
const projectionOnly = getProjectionOnlyForMarket(marketKey, diagnostics);
const hasH2H = getHasH2HForMarket(marketKey, diagnostics);
const volatilityValue = bbStrictFinite(pickRow.volatility) && bbStrictFinite(pickRow.volLimit) && Number(pickRow.volLimit) > 0 ? Number(pickRow.volatility) / Number(pickRow.volLimit) : NaN;
const volatilityBucket = getVolatilityBucket(volatilityValue);
const injuryBucket = getInjuryBucketForPayload(marketKey, diagnostics);
const edgeBucket = marketKey === "handicap" || MoreMarkets.has(marketKey) ? "unknown" : getEdgeBucket(pickRow.edge, pickRow.line);
const lineBucket = getLineBucket(marketKey, pickRow.line);
const gamePaceGapRisk = getPaceRiskForMarket(marketKey, diagnostics);
const gameDefensiveFloorFlag = getDefFloorForMarket(marketKey, diagnostics);
const gameBlowoutGap = bbStrictFinite(diagnostics?.blowoutGap) ? Number(diagnostics.blowoutGap) : null;
const gameVolatilityBlock = !!diagnostics?.volatilityBlock;
const trackedLine = bbResolveMarketLineForDisplay(Object.assign({}, pickRow, {
marketKey: marketKey
}), finalLines);
const trackedEdge = bbStrictFinite(pickRow.edge) ? Number(pickRow.edge) : null;
const memoryProfileKey = [ league || "unknown", marketKey || "other", side || "unknown", edgeBucket, lineBucket, sampleTier, projectionOnly ? "projection_only" : "normal_projection", volatilityBucket, injuryBucket ].join("|");
let _trackerBlowoutFired = false;
try {
_trackerBlowoutFired = bbStrictFinite(gameBlowoutGap) && Number(computeEffectivePointThreshold(league, marketKey || "ft", 0, {
blowoutGap: gameBlowoutGap
}).blowoutMult) > 1;
} catch (_blowoutLabelErr) {
_trackerBlowoutFired = false;
}
const environmentKey = [ hasH2H ? "h2h" : "no_h2h", gamePaceGapRisk ? "pace_gap" : "pace_ok", gameDefensiveFloorFlag ? "def_floor" : "def_ok", !bbStrictFinite(gameBlowoutGap) ? "gap_unknown" : _trackerBlowoutFired ? "blowout" : "balanced", gameVolatilityBlock ? "vol_block" : "vol_ok" ].join("|");
const trackerImpactKey = getTrackerImpactKeyFromPickLike(pickRow);
const trackerImpactLabel = getTrackerImpactLabel(trackerImpactKey);
const nowIso = (new Date).toISOString();
if (snapshot) snapshot.capturedAt = nowIso;
const payload = {
pickId: typeof crypto !== "undefined" && typeof crypto.randomUUID === "function" ? crypto.randomUUID() : `pick_${String(fixtureMeta.eventId || "noevent")}_${String(marketKey || "market")}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}_${++_trackedPickFallbackSeq}`,
snapshot: snapshot,
eventId: fixtureMeta.eventId || "",
srEventId: [ fixtureMeta.srEventId, fixtureMeta.srMatchId, fixtureMeta.sportyEventId ].find(v => /^sr:match:\d{4,12}$/.test(String(v || ""))) || null,
windowIdentities: (() => {
try {
return typeof bbArchiveCaptureWindowIdentities === "function" ? bbArchiveCaptureWindowIdentities({
eventId: fixtureMeta.eventId,
homeId: fixtureMeta.homeId,
awayId: fixtureMeta.awayId
}) : null;
} catch (_eWin) {
return null;
}
})(),
resolvedConfig: (() => {
try {
return typeof bbArchiveResolveConfig === "function" ? bbArchiveResolveConfig(league, marketKey) : null;
} catch (_eCfg) {
return null;
}
})(),
eventDate: fixtureMeta.eventDate || "",
league: league,
competitionId: fixtureMeta.competitionId == null || String(fixtureMeta.competitionId).trim() === "" ? null : String(fixtureMeta.competitionId).trim(),
tournamentId: fixtureMeta.tournamentId == null || String(fixtureMeta.tournamentId).trim() === "" ? null : String(fixtureMeta.tournamentId).trim(),
competitionName: fixtureMeta.competitionName == null ? null : String(fixtureMeta.competitionName),
seasonType: fixtureMeta.seasonType == null ? null : Number(fixtureMeta.seasonType),
seasonId: fixtureMeta.seasonId == null ? null : String(fixtureMeta.seasonId),
