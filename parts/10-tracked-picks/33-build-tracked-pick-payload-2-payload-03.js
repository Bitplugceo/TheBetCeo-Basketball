/* PART of index.html. Inside buildTrackedPickPayload, piece 2 of 2. */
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
