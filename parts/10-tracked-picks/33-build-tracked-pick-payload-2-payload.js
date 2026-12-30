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
/* LOCKED NOTE #40: chosen by the owner, see LOCKED-NOTES.md. */
packFrom: bbPackStampOf(_bbTeamAId, _bbTeamBId),
homeTeam: _bbTeamAName && (_bbTeamAName !== "—" && _bbTeamAName !== "NaN") ? _bbTeamAName : "A",
awayTeam: _bbTeamBName && (_bbTeamBName !== "—" && _bbTeamBName !== "NaN") ? _bbTeamBName : "B",
homeId: _bbTeamAId || "",
awayId: _bbTeamBId || "",
fixtureLabel: `${_bbTeamAName && (_bbTeamAName !== "—" && _bbTeamAName !== "NaN") ? _bbTeamAName : "A"} vs ${_bbTeamBName && (_bbTeamBName !== "—" && _bbTeamBName !== "NaN") ? _bbTeamBName : "B"}`,
marketKey: marketKey,
marketName: (pickRow.name || "Other").split("<")[0].trim(),
projection: bbStrictFinite(pickRow.proj) ? Number(pickRow.proj) : null,
line: trackedLine,
lineAtPick: trackedLine,
paidAtPick: PriceRule.price(pickRow.paid) || undefined,
priceReceipt: pickRow.priceReceipt && typeof pickRow.priceReceipt === "object" ? pickRow.priceReceipt : (typeof bbAttachMissingReceipt === "function" ? (bbAttachMissingReceipt(pickRow, "NO_PRICE_PASS_RECEIPT"), pickRow.priceReceipt) : null),
shadowPrice: pickRow.shadowPrice && typeof pickRow.shadowPrice === "object" ? pickRow.shadowPrice : undefined,
windowShadow: typeof bbWindowShadowForPick === "function" ? bbWindowShadowForPick(pickRow, snapshot) : null,
closingReceipt: null,
closingLine: null,
clv: null,
decisionLine: bbStrictFinite(pickRow.decisionLine) ? Number(pickRow.decisionLine) : bbStrictFinite(pickRow.line) ? Number(pickRow.line) : null,
rawLine: bbStrictFinite(pickRow.line) ? Number(pickRow.line) : null,
rangeInput: pickRow.rangeInput ?? null,
rangeLow: bbStrictFinite(pickRow.rangeLow) ? Number(pickRow.rangeLow) : null,
rangeHigh: bbStrictFinite(pickRow.rangeHigh) ? Number(pickRow.rangeHigh) : null,
rangeMidpoint: bbStrictFinite(pickRow.rangeMidpoint) ? Number(pickRow.rangeMidpoint) : null,
rangeWidth: bbStrictFinite(pickRow.rangeWidth) ? Number(pickRow.rangeWidth) : null,
marketInputInvalid: !!pickRow.marketInputInvalid,
marketInputInvalidReason: pickRow.marketInputInvalidReason ?? null,
smartLineApplied: false,
smartLineMeta: null,
side: side,
predictionText: formatMarginPickForDisplay(pickRow.bufferedPickText || pickRow.displayPick || pickRow.pick, marketKey, _bbTeamAName && (_bbTeamAName !== "—" && _bbTeamAName !== "NaN") ? _bbTeamAName : "Team A", _bbTeamBName && (_bbTeamBName !== "—" && _bbTeamBName !== "NaN") ? _bbTeamBName : "Team B", pickRow.line),
originalPredictionText: pickRow.pick,
inputSource: getTrackedInputSource(marketKey),
edge: trackedEdge,
edgePct: marketKey !== "handicap" && !MoreMarkets.has(marketKey) && bbStrictFinite(trackedEdge) && bbStrictFinite(trackedLine) && trackedLine !== 0 ? Math.abs(trackedEdge / trackedLine * 100) : null,
edgePctUnit: "percent",
...bbPickChances(pickRow),
bbEvHonest: bbStrictFinite(pickRow.bbEvHonest) ? Number(pickRow.bbEvHonest) : null,
bbEvHonestV: pickRow.bbEvHonestV || null,
bbEvHonestFp: pickRow.bbEvHonestFp || null,
bbEvFormula: pickRow.bbEvFormula || null,
bbEvOldWin: bbChance(pickRow.bbEvOldWin),
latestSeenLine: null,
latestSeenAt: null,
trackerImpactKey: trackerImpactKey,
trackerImpactLabel: trackerImpactLabel,
trackerSoftInfluence: pickRow.trackerSoftInfluence || null,
trackerFeedback: pickRow.trackerFeedback || null,
lockRestricted: !!pickRow.lockRestricted,
confidenceGrade: grade,
originalConfidenceGrade: String(grade || "").toUpperCase(),
modelVersion: getCurrentModelVersion(),
pipelineCompatId: getCurrentPipelineCompatId(),
engineVersion: getCurrentModelVersion(),
configFingerprint: getLiveConfigFingerprint(league, marketKey),
featureSchemaHash: getFeatureSchemaHash(),
dataSnapshotId: (() => {
try {
if (!snapshot || typeof snapshot !== "object") return null;
const content = {
...snapshot
};
delete content.capturedAt;
return "snap_" + bbCyrb53(bbCanonicalJson(content)).toString(36);
} catch (_e) {
return null;
}
})(),
isLock: isLock,
isABQualified: isABQualified,
trackerBucket: "raw",
sampleTier: sampleTier,
projectionOnly: projectionOnly,
hasH2H: hasH2H,
volatilityValue: bbStrictFinite(volatilityValue) ? Number(volatilityValue.toFixed(2)) : null,
volatilityRatio: bbStrictFinite(volatilityValue) ? Number(volatilityValue) : null,
volatilityBucket: volatilityBucket,
volatilityDiagnostic: {
value: bbStrictFinite(volatilityValue) ? Number(volatilityValue) : null,
limit: bbStrictFinite(pickRow.volLimit) ? Number(pickRow.volLimit) : null,
ratio: bbStrictFinite(pickRow.volatility) && bbStrictFinite(pickRow.volLimit) && Number(pickRow.volLimit) > 0 ? Number(pickRow.volatility) / Number(pickRow.volLimit) : null,
result: pickRow.marketIntegrity?.signals?.find(x => x.id === "VOL")?.level || null
},
injuryBucket: injuryBucket,
edgeBucket: edgeBucket,
lineBucket: lineBucket,
gamePaceGapRisk: gamePaceGapRisk,
gameDefensiveFloorFlag: gameDefensiveFloorFlag,
gameBlowoutGap: gameBlowoutGap,
gameVolatilityBlock: gameVolatilityBlock,
...bbRestAndStart(),
marketIntegrity: pickRow.marketIntegrity || null,
quarterProjectionProvenance: pickRow.quarterModel ? {
status: String(pickRow.quarterModel.p1QuarterProjectionStatus || "UNAVAILABLE"),
provenance: pickRow.quarterModel.p1QuarterProjectionProvenance || null,
validated: pickRow.quarterModel.p1QuarterProjectionValidated === true,
selfDerived: pickRow.quarterModel.p1QuarterProjectionSelfDerived === true,
modelSd: bbStrictFinite(pickRow.quarterModel.sd) ? Number(pickRow.quarterModel.sd) : null,
uncertaintyCalibration: "PENDING_SETTLED_LEDGER_EVIDENCE"
} : null,
blockedPick: pickRow.blockedPick || null,
noPlayReason: pickRow.noPlayReason || null,
adjustmentDependence: pickRow.adjustmentDependence || null,
underEdgeFactorUsed: (() => {
const raw = typeof computeEffectivePointThreshold === "function" ? computeEffectivePointThreshold(league, marketKey, -1, {}).underFactor : getParam("underEdgeFactor", league, marketKey);
return bbStrictFinite(raw) ? Math.max(1, Number(raw)) : bbUnderEdgeFactor(league, marketKey);
})(),
integrityDecisionPath: pickRow.marketIntegrity?.status || (pickRow.pick === "NO PLAY" ? "NO_PLAY" : "CLEAR"),
h2hCompetition: window.__bbAutoH2H && normalizeLeagueKey(window.__bbAutoH2H.league) === normalizeLeagueKey(league) ? {
strictCompetition: true,
seasonType: window.__bbAutoH2H.currentSeasonType ?? null,
sameCompetitionCount: Number(window.__bbAutoH2H.sameCompetitionCount || 0),
excludedOtherCompetitionCount: Number(window.__bbAutoH2H.excludedOtherCompetitionCount || 0),
used: Number(window.__bbAutoH2H.n || 0) >= 2
} : null,
...window.__bbAutoH2H && window.__bbAutoH2H.currentCompetitionId && fixtureMeta && fixtureMeta.competitionId && String(window.__bbAutoH2H.currentCompetitionId) !== String(fixtureMeta.competitionId) ? { h2hCompetition: null } : {},
memoryProfileKey: memoryProfileKey,
environmentKey: environmentKey,
resultStatus: "pending",
marginProjection: (() => {
if (bbStrictFinite(pickRow.marginProjection)) return Number(pickRow.marginProjection);
if (String(marketKey || "").toLowerCase() === "winner" && bbStrictFinite(pickRow.proj)) return Number(pickRow.proj);
return null;
})(),
rawEdge: bbStrictFinite(pickRow.rawEdge) ? Number(pickRow.rawEdge) : null,
otAllowanceUsed: bbStrictFinite(pickRow.otAllowanceUsed) ? Number(pickRow.otAllowanceUsed) : null,
isShadow: !fixtureMeta.eventId,
diagnostics: {
...diagnostics || {},
lineSanityWarnings: Array.isArray(pickRow.lineSanityWarnings) ? pickRow.lineSanityWarnings.slice() : [],
phase2Mode: diagnostics?.phase2Activation?.phase2Mode || "live",
phase2Activation: diagnostics?.phase2Activation || null,
trackerImpactKey: trackerImpactKey,
trackerImpactLabel: trackerImpactLabel,
trackerSoftInfluence: pickRow.trackerSoftInfluence || null,
trackerFeedback: pickRow.trackerFeedback || null
},
createdAt: nowIso
};
return payload;
}
