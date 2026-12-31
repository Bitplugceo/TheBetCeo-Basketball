/* PART of index.html. Inside installBBAutonomousLearner, piece 11 of 26. */
function bbALCapturePredictionBatch(args) {
if (window.__bbViewRun === true) return null; /* a table that is only shown again (bbShowPredicted) */
try {
args = args || {};
const finalPicks = Array.isArray(args.finalPicks) ? args.finalPicks : [];
const meta = args.fixtureMeta || (typeof getCurrentFixtureMeta === "function" ? getCurrentFixtureMeta() : {}) || {};
const league = String(args.league || window.__lastRunLeague || document.getElementById("leagueSelect")?.value || "unknown");
const names = bbALReadInputNames(meta);
const roleA = function() {
try {
const r = typeof getFixtureSideRole === "function" ? getFixtureSideRole("A") : "";
if (r === "home" || r === "away") return r;
} catch (_e) {}
if (bbALNormalizeName(names.teamAName) && bbALNormalizeName(names.teamAName) === bbALNormalizeName(meta.homeTeam)) return "home";
if (bbALNormalizeName(names.teamAName) && bbALNormalizeName(names.teamAName) === bbALNormalizeName(meta.awayTeam)) return "away";
return "unknown";
}();
const capturedAtMs = Date.now();
const captureModelVersion = typeof getCurrentModelVersion === "function" ? String(getCurrentModelVersion() || "legacy") : String(ENGINE_MODEL_VERSION || "legacy");
const capturePipelineCompatId = typeof getCurrentPipelineCompatId === "function" ? String(getCurrentPipelineCompatId() || "") : "";
const eventDateMs = bbALDateMs(meta.eventDate || meta.startTimestamp || meta.eventTimestamp);
const rawEventId = String(meta.eventId || "");
const verifiedEventId = rawEventId && !/^manual-/i.test(rawEventId) ? rawEventId : "";
const eventKey = verifiedEventId || bbALNormalizeName(league) + "|" + bbALNormalizeName(names.teamAName) + "|" + bbALNormalizeName(names.teamBName) + "|" + (eventDateMs ? new Date(eventDateMs).toISOString().slice(0, 10) : new Date(capturedAtMs).toISOString().slice(0, 10));
const identityWarning = !!meta.homeAwayReversedWarning;
const finalLines = bbALSafeClone(args.finalLines || {}, 0, {
nodes: 0,
maxNodes: 1800
}) || {};
const _captureRound = v => {
const n = bbALNum(v);
return n == null ? null : Math.round(n * 1e4) / 1e4;
};
const _captureMarkets = finalPicks.filter(p => p && typeof p === "object").map(p => {
const rawKey = String(p.marketKey || "unknown").toLowerCase();
const marketKey = bbALLegacyMarketKey(rawKey);
const rawLine = p.displayLineUsed != null && p.displayLineUsed !== "" ? p.displayLineUsed : p.line != null ? p.line : finalLines[rawKey] != null ? finalLines[rawKey] : finalLines[marketKey];
return {
marketKey: marketKey,
line: _captureRound(rawLine),
pick: String(p.pick || p.displayPick || "NO PLAY").trim().toUpperCase(),
projection: _captureRound((marketKey === "winner" || marketKey === "handicap") && p.marginProjection != null ? p.marginProjection : p.proj != null ? p.proj : p.projection != null ? p.projection : p.expectedPoints),
edge: _captureRound(p.edge != null ? p.edge : p.rawEdge),
winProbability: _captureRound(p.winProbability),
pushProbability: _captureRound(p.pushProbability),
forecastErrorProjection: _captureRound(p.forecastErrorProjection),
forecastErrorProjectionScope: String(p.forecastErrorProjectionScope || p.simulationProjectionScope || "UNKNOWN"),
confidence: String(p.confidence || p.confidenceGrade || p.confidenceDisplay || "UNRATED"),
modelVersion: String(p.modelVersion || captureModelVersion),
configFingerprint: String(p.configFingerprint || "")
};
}).filter(m => !(m.line == null && (m.pick === "NO PLAY" || m.pick === "NAN") && m.projection == null)).sort((a, b) => String(a.marketKey).localeCompare(String(b.marketKey)) || bbALCanonicalJson(a).localeCompare(bbALCanonicalJson(b)));
const captureIdentity = bbALCanonicalJson({
competitionId: String(meta.competitionId || meta.tournamentId || ""),
event: String(verifiedEventId || eventKey),
eventDateMs: eventDateMs || null,
teamA: bbALNormalizeName(names.teamAName),
teamB: bbALNormalizeName(names.teamBName),
roleA: String(roleA),
league: bbALNormalizeName(league),
modelVersion: String(captureModelVersion),
markets: _captureMarkets
});
const _older = bbALShadowPrior(verifiedEventId, capturedAtMs);
const runId = _older ? String(_older.id) : "BBAL-" + bbALHash(captureIdentity) + "-" + bbALHash("BBAL-CAPTURE-V2|" + captureIdentity);
const _existingCapture = _older ? null : (Array.isArray(g_bbAL.batches) ? g_bbAL.batches : []).find(prior => prior && String(prior.id || "") === runId);
if (_existingCapture) {
g_bbAL.lastNotice = "Identical forecast capture retry ignored; the original event-market batch and sealed snapshot were preserved.";
return _existingCapture;
}
const diagnostics = bbALSafeClone(args.diagnostics || {}, 0, {
nodes: 0,
maxNodes: 2500
}) || {};
const marketRows = finalPicks.map((p, index) => {
if (!p || typeof p !== "object") return null;
const rawMarketKey = String(p.marketKey || "unknown").toLowerCase();
const mk = bbALLegacyMarketKey(rawMarketKey);
const lineRaw = p.displayLineUsed != null && p.displayLineUsed !== "" ? p.displayLineUsed : p.line != null ? p.line : finalLines[rawMarketKey] != null ? finalLines[rawMarketKey] : finalLines[mk];
const line = bbALNum(lineRaw);
const projection = bbALNum((mk === "winner" || mk === "handicap") && p.marginProjection != null ? p.marginProjection : p.proj != null ? p.proj : p.projection != null ? p.projection : p.expectedPoints);
const rawProjection = bbALNum(p.bbALRawProjection != null ? p.bbALRawProjection : projection);
const edge = bbALNum(p.edge != null ? p.edge : p.rawEdge);
const pick = String(p.pick || p.displayPick || "NO PLAY").trim() || "NO PLAY";
const side = bbALInferSide(Object.assign({}, p, {
marketKey: mk
}), names.teamAName, names.teamBName, roleA);
const baseThreshold = function() {
try {
if (bbALOriginalGetLeagueEdgePointThreshold) {
const v = bbALOriginalGetLeagueEdgePointThreshold(league, mk);
return bbALNum(v);
}
} catch (_e) {}
return bbALNum(p.baseThreshold != null ? p.baseThreshold : p.effectiveThreshold);
}();
const multiplier = 1; /* the threshold served to a pick is never multiplied (see getLeagueEdgePointThreshold below) */
const thresholdUsed = bbALNum(p.effectiveThreshold != null ? p.effectiveThreshold : p.baseThreshold);
const thresholdAddon = Number(p.bbEvThreshold) > 0 ? 0 : baseThreshold != null && thresholdUsed != null ? thresholdUsed - baseThreshold * multiplier : 0;
const reason = bbALReason(p);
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
confidence: bbNormalizeGradeLabel(p.confidence || p.confidenceDisplay || "UNRATED"),
winProbability: bbALNum(p.winProbability),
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
const configSnapshot = {
tunables: bbALConfigInventory(),
thresholdMultipliers: Object.assign({}, g_bbAL.thresholdMultipliers),
appliedThresholds: marketRows.reduce((a, m) => {
if (m.baseThreshold != null) a[m.marketKey] = {
base: m.baseThreshold,
used: m.thresholdUsed,
multiplier: m.thresholdMultiplierUsed,
addon: m.thresholdAddon
};
return a;
}, {}),
modelVersions: Object.keys(g_bbAL.models).reduce((a, k) => {
a[k] = g_bbAL.models[k] && g_bbAL.models[k].version || null;
return a;
}, {}),
diagnostics: diagnostics
};
const _appDataForCompetition = window.AppState && window.AppState.context ? window.AppState.context.data || {} : {};
const _autoMetaForCompetition = window.__autoFetchEventMeta || {};
const _batchCompetitionId = window.__bbResolvedCompetitionId || (typeof bbModelCompetitionId === "function" ? bbModelCompetitionId(meta) || bbModelCompetitionId(_appDataForCompetition) || bbModelCompetitionId(_autoMetaForCompetition) : "") || null;
const _batchCompetitionName = String(meta.competitionName || meta.tournamentName || meta.competition?.name || meta.comp?.name || _appDataForCompetition.competitionName || "").trim() || null;
const batch = {
id: runId,
schemaVersion: BB_AL_SCHEMA_VERSION,
modelVersion: captureModelVersion,
inputSource: function() { try { return typeof getTrackedInputSource === "function" ? String(getTrackedInputSource("ft") || "unknown") : "unknown"; } catch (_isE) { return "unknown"; } }(),
competitionId: _batchCompetitionId,
competitionName: _batchCompetitionName,
eventId: verifiedEventId || null,
rawEventId: rawEventId,
eventKey: eventKey,
eventDate: eventDateMs ? new Date(eventDateMs).toISOString() : null,
eventDateMs: eventDateMs,
eventDateVerified: !!eventDateMs,
eventIdVerified: !!verifiedEventId,
eventIdentityVerified: !!verifiedEventId && !identityWarning && !!names.teamAName && !!names.teamBName && bbALNormalizeName(names.teamAName) !== bbALNormalizeName(names.teamBName),
homeAwayReversedWarning: identityWarning,
teamAId: String(roleA === "away" ? meta.awayId || meta.awayTeamId || "" : roleA === "home" ? meta.homeId || meta.homeTeamId || "" : meta.teamAId || ""),
teamBId: String(roleA === "away" ? meta.homeId || meta.homeTeamId || "" : roleA === "home" ? meta.awayId || meta.awayTeamId || "" : meta.teamBId || ""),
eventDateSourceField: meta.eventDateSourceField || null,
capturedAt: new Date(capturedAtMs).toISOString(),
capturedAtMs: capturedAtMs,
rule: engineRule.tag(),
league: league,
homeTeam: String(meta.homeTeam || (roleA === "home" ? names.teamAName : roleA === "away" ? names.teamBName : "") || ""),
awayTeam: String(meta.awayTeam || (roleA === "home" ? names.teamBName : roleA === "away" ? names.teamAName : "") || ""),
teamAName: names.teamAName,
teamBName: names.teamBName,
roleA: roleA,
seasonType: meta.seasonType || null,
fixtureMeta: bbALSafeClone(meta, 0, {
nodes: 0,
maxNodes: 700
}),
predictionIntegrity: bbALSafeClone(window.__lastPredictionIntegrity || null, 0, {
nodes: 0,
maxNodes: 250
}),
sourceSnapshots: {
appContext: bbALSafeClone(window.AppState && window.AppState.context ? window.AppState.context.data || null : null, 0, {
nodes: 0,
maxNodes: 1e3
}),
visibleModelInputs: bbALSafeClone(bbALCaptureVisibleInputs(), 0, {
nodes: 0,
maxNodes: 900
}),
autoFetchEventMeta: bbALSafeClone(window.__autoFetchEventMeta || null, 0, {
nodes: 0,
maxNodes: 500
}),
sportBookLineSummary: null,
lastPredictionIntegrity: bbALSafeClone(window.__lastPredictionIntegrity || null, 0, {
nodes: 0,
maxNodes: 350
})
},
modelInputs: {
finalLines: finalLines,
diagnostics: diagnostics,
appliedConfig: diagnostics.appliedConfig || null,
recencyWeightsByMarket: diagnostics.recencyWeightsByMarket || null,
ftHasH2H: diagnostics.ftHasH2H ?? null,
h1HasH2H: diagnostics.h1HasH2H ?? null,
ftFullModel: diagnostics.ftFullModel ?? null,
h1FullModel: diagnostics.h1FullModel ?? null,
netA: diagnostics.netA ?? null,
netB: diagnostics.netB ?? null,
injuryAdjustment: diagnostics.injuryAdjustment || null,
injMultA: diagnostics.injMultA ?? null,
injMultB: diagnostics.injMultB ?? null
},
configSnapshot: configSnapshot,
marketCount: marketRows.length,
markets: marketRows,
status: "PENDING",
origin: window.__bbAutoParlayRun ? "auto_parlay" : "manual",
settledMarketCount: 0,
trainingEligibleCount: 0
};
const _captureShape = marketRows.map(m => [ m.marketKey, m.line, m.pick, m.edge, m.baseProjection ]).sort((a, b) => String(a[0]).localeCompare(String(b[0])));
const _captureFingerprint = bbALHash(bbALCanonicalJson({
eventKey: eventKey,
league: league,
modelVersion: captureModelVersion,
markets: _captureShape
}));
batch.captureFingerprint = _captureFingerprint;
batch.contentHash = bbALHash(bbALCanonicalJson({
eventKey: eventKey,
league: league,
capturedAtMs: capturedAtMs,
markets: _captureShape
}));
try {
if (window.bbOmega && window.bbOmega.onCapture) batch.omegaCtx = window.bbOmega.onCapture(batch, args);
} catch (_omE) {}
if (window.__bbShadowRun === true) {
batch.shadowSlate = true;
batch.shadowSlateRunId = String(window.__bbShadowSlateRunId || "");
}
/* Design: an answer that only says something was not read or not checked never takes the place of a real one */
if (_older && BBCompact.hasLine(_older) && !BBCompact.broken(_older) && (BBCompact.broken(batch) || !BBCompact.hasLine(batch))) {
window.__bbShadowKeptOlder = verifiedEventId;
g_bbAL.lastNotice = "The older prediction of this game stays: the new one could not be checked.";
return _older;
}
bbALSealOriginalPredictionSnapshot(batch, true);
if (!bbALAddBatch(batch)) {
g_bbAL.lastNotice = "Run not saved: the game has no date.";
return null;
}
g_bbAL.lastNotice = "Saved " + marketRows.length + " markets from " + (names.teamAName || "Team A") + " vs " + (names.teamBName || "Team B") + ", including NO PLAY decisions.";
bbALSaveMeta();
return batch;
} catch (e) {
g_bbAL.lastNotice = "Prediction capture warning: " + String(e && e.message || e);
try {
if (typeof engineDebug === "function") engineDebug("BBAL: prediction capture failed", {
error: String(e && e.message || e)
});
} catch (_e) {}
return null;
}
}
