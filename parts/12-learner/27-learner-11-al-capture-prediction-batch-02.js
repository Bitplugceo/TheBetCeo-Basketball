/* PART of index.html. Inside installBBAutonomousLearner, piece 11 of 26. */
const gateClass = bbALGateClass(p, side, line, edge);
const keys = [ "edge", "rawEdge", "line", "displayLineUsed", "proj", "projection", "marginProjection", "preAdjustmentProj", "winProbability", "pushProbability", "lossProbability", "confidence", "confidenceDisplay", "confidenceGrade", "volatility", "volatilityRatio", "volLimit", "effectiveThreshold", "baseThreshold", "overProbability", "underProbability", "isLock", "lockRestricted", "modelType", "modelScope", "modelVersion", "sampleTier", "settledResults", "requiredResults", "hasH2H", "h2hCount", "trap", "trapEffectMethod", "injuryBucket", "injuryAdjustment", "gamePaceGapRisk", "gameDefensiveFloorFlag", "gameBlowoutGap", "gameVolatilityBlock", "marketIntegrity", "confidenceTrace", "blockedPick", "noPlayReason", "note", "whyPick", "pick", "displayPick", "bufferedPickText", "validationStatus", "validationErrors", "validationWarnings", "lineSanityWarnings", "configSnapshot", "snapshot", "dataSnapshotId", "featureSchemaHash", "configFingerprint", "adjustmentDependence", "marginConsistencyBlocked", "marginConsistencyOverridden", "marginConsistencyOverrideRule", "marginCheckMeta", "teamAName", "teamBName", "homeTeam", "awayTeam", "pace", "net", "restDays", "restDaysA", "restDaysB", "injuryCountA", "injuryCountB", "foulRisk", "form", "h2h", "formWindowDiagnostics", "recencyWeights", "featureValues", "diagnostics", "omega", "probabilitySource", "probabilityFittedN", "probabilitySigma", "forecastErrorSD", "forecastErrorN", "forecastErrorMarketN", "forecastErrorLeagueN", "forecastErrorCompetitionN", "forecastErrorTeamN", "forecastErrorMatchupN", "forecastErrorBias", "forecastErrorMae", "forecastErrorRmse", "forecastErrorScope", "forecastErrorSource", "fullMarketSimulation", "simulationProbability", "simulationN", "simulationSource", "simulationVersion", "bbP10RawProjection", "bbP10Correction", "bbP10Applied", "bbP10Scope", "bbP10Status", "bbP10ModelVersion", "bbP10Validation", "bbALModelVersion", "bbALAppliedCorrection", "bbBrShadowVeto", "bbBrShadowMode", "bbEvLiveCfg", "bbEvArm", "bbEvCorrection", "bbEvThreshold", "bbEvVersion", "bbEvHonest", "bbEvHonestPush", "bbEvHonestV", "bbEvOldWin", "bbEvFormula", "bbBetterCorrection", "bbBetterNumber", "bbChanceLow", "bbChanceHigh", "bbCentreV", "bbCentre", "bbCentreOn", "bbSwitches", "bbBufV", "bbBufSteps", "bbBufAt", "bbBufMidLine", "bbBufMidEdge", "bbBufMidPick", "bbAdvProjection", "bbAdvBase", "bbAdvCorrection", "bbAdvW", "bbAdvArm", "bbAdvWhy" ];
const features = Object.assign({}, bbRestAndStart());
keys.forEach(k => {
if (Object.prototype.hasOwnProperty.call(p, k)) features[k] = bbALSafeClone(p[k], 0, {
nodes: 0,
maxNodes: 300
});
});
try {
const fwd = features.formWindowDiagnostics;
if (!(fwd && fwd.A && fwd.B) && mk !== "winner" && mk !== "handicap" && typeof bbLast5BuildFormWindowDiagnostics === "function" && typeof bbLast5FormSeries === "function") {
const fwBuilt = bbLast5BuildFormWindowDiagnostics(rawMarketKey, line, pick, bbLast5FormSeries(rawMarketKey, typeof BB_LIVE_FORM_WINDOW === "number" ? BB_LIVE_FORM_WINDOW : 5));
if (fwBuilt && fwBuilt.A && fwBuilt.B && fwBuilt.A.last5 && fwBuilt.B.last5) features.formWindowDiagnostics = Object.assign({}, fwd || {}, { direction: fwBuilt.direction, line: fwBuilt.line, A: fwBuilt.A, B: fwBuilt.B });
}
} catch (_fwCaptureError) {}
if (p.marketIntegrity) features.marketIntegrity = bbALSafeClone(p.marketIntegrity, 0, {
nodes: 0,
maxNodes: 300
});
const marketAllowed = function() {
try {
return typeof getAllowedMarketsForLeague === "function" ? getAllowedMarketsForLeague(league).has(mk) : true;
} catch (_e) {
return true;
}
}();
return {
id: runId + "|" + mk + "|" + index,
marketKey: mk,
marketName: String(p.name || p.marketName || mk),
line: line,
reach: Array.isArray(p.reach) ? p.reach : null,
dq: DataQuality.pack(p) || DataQuality.pack({ marketKey: mk, diagnostics: diagnostics }),
projection: projection,
baseProjection: rawProjection,
appliedCorrection: bbALNum(p.bbALAppliedCorrection) || 0,
edge: edge,
rawEdge: bbALNum(p.rawEdge),
forecastErrorProjection: bbALNum(p.forecastErrorProjection),
forecastErrorProjectionScope: String(p.forecastErrorProjectionScope || p.simulationProjectionScope || "UNKNOWN"),
marketSettlementScope: String(p.marketSettlementScope || "unknown"),
otAllowanceUsed: bbALNum(p.otAllowanceUsed),
marginConsistencyOverridden: !!p.marginConsistencyOverridden,
marginConsistencyOverrideRule: p.marginConsistencyOverrideRule || null,
marginCheckMeta: p.marginCheckMeta ? bbALSafeClone(p.marginCheckMeta, 0, {
nodes: 0,
maxNodes: 80
}) : null,
side: side,
pick: pick,
originalPick: String(p.bbALOriginalPick || p.blockedPick || pick),
decision: pick.toUpperCase() === "NO PLAY" || pick.toUpperCase() === "NAN" ? "NO PLAY" : "PLAY",
gateClass: gateClass,
reason: reason,
confidence: bbNormalizeGradeLabel(p.modelGrade || p.confidence || p.confidenceDisplay || "UNRATED"),
winProbability: bbALNum(p.winProbability != null ? p.winProbability : p.shadowWinProbability),
winProbabilityRaw: bbALNum(p.winProbabilityRaw),
paid: PriceRule.price(p.paid) || undefined,
sportyBook: MoreMarkets.has(mk) && p.sportyBook || undefined,
priceReceipt: p.priceReceipt && typeof p.priceReceipt === "object" ? bbALSafeClone(p.priceReceipt, 0, { nodes: 0, maxNodes: 80 }) : null,
shadowPrice: p.shadowPrice && typeof p.shadowPrice === "object" ? bbALSafeClone(p.shadowPrice, 0, { nodes: 0, maxNodes: 40 }) : undefined,
pushProbability: bbALNum(p.pushProbability),
baseThreshold: baseThreshold,
thresholdUsed: thresholdUsed,
thresholdAddon: Number.isFinite(thresholdAddon) ? thresholdAddon : 0,
thresholdMultiplierUsed: multiplier,
result: null,
actualValue: null,
settlementNote: null,
settledAt: null,
forecastErrorFinalVerified: false,
forecastErrorFinalSource: null,
modelVersion: String(p.modelVersion || captureModelVersion),
pipelineCompatId: capturePipelineCompatId,
configFingerprint: String(p.configFingerprint || ""),
leagueAllowed: marketAllowed,
features: features,
/* Design: A NO PLAY row without a line is kept when it has a projection; it settles as OBSERVED and counts for
   projection accuracy only. */
forecastOnly: line == null && (pick.toUpperCase() === "NO PLAY" || pick.toUpperCase() === "NAN")
};
}).filter(Boolean).filter(m => !(m.line == null && m.decision === "NO PLAY" && m.projection == null));
if (!marketRows.length) {
g_bbAL.lastNotice = "Run not saved: no bookmaker lines or projections were produced for this game, so there was nothing to record.";
return null;
}
