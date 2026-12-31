/* PART of index.html. Inside installBBAutonomousLearner, piece 11 of 26. */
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
