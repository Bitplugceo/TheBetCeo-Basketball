/* PART of index.html. */
const bEdge = bbStrictFinite(projBFT) && bbStrictFinite(lines.bLine) && lines.bLine > 0 ? projBFT - lines.bLine + _otAllowB : NaN;
return sanitizePredictionResult({
eb: eb,
appliedConfig: { h2hFactor: _ftAppliedH2h, injuryMult: _injuryConfigScale },
formula: _ftFormula,
projAFT: projAFT,
projBFT: projBFT,
ftProj: ftProj,
homeCourtAdjustment: {
A: _hcaA,
B: _hcaB
},
preAdjustmentProjAFT: _preAdjFT.a,
preAdjustmentProjBFT: _preAdjFT.b,
preAdjustmentFtProj: _preAdjFT.total,
ftSampleTier: ftSampleTier,
ftHasH2H: ftHasH2H,
ftEdge: ftEdge,
otAllowFt: otAllow,
otAllowA: _otAllowA,
otAllowB: _otAllowB,
aEdge: aEdge,
bEdge: bEdge,
marginVol: _ftVolInputsValid ? Math.sqrt(Math.max(0, _aTotalSd * _aTotalSd + _bTotalSd * _bTotalSd - 2 * BB_TEAM_SCORING_CORRELATION * _aTotalSd * _bTotalSd)) : NaN,
ftFullModel: ftSampleTier === "full",
teamFullModel: ftSampleTier === "full",
ftProjectionOnly: false,
blowoutGap: Number.isFinite(projAFT) && Number.isFinite(projBFT) ? Math.abs(projAFT - projBFT) : NaN,
aS: aS,
bS: bS,
aScores: aFTS,
bScores: bFTS,
historyProvenance: {
A: _provA,
B: _provB
},
defensiveFloorFlag: bbStrictFinite(aAllowed) && aAllowed <= leagueBase * .92 || bbStrictFinite(bAllowed) && bAllowed <= leagueBase * .92,
synNetA: synNetA,
synNetB: synNetB,
aVol: _aVolRatio * volLimit,
bVol: _bVolRatio * volLimit,
ftVolRatio: _ftVolRatio,
ftH2HWeight: bbStrictFinite(_ftRealH2HWeight) ? _ftRealH2HWeight : 0,
advancedStatsEligibleFT: _advancedProjectionFT.eligible === true,
advancedStatsRoleFT: _advancedProjectionFT.eligible === true ? "CHALLENGER_ONLY_NOT_SERVED_PENDING_OUT_OF_SAMPLE_VALIDATION" : "UNAVAILABLE",
advancedStatsChallengerFT: _advancedProjectionFT.eligible === true ? {
projA: _advancedProjectionFT.projA,
projB: _advancedProjectionFT.projB,
expectedPacePer48: _advancedProjectionFT.expectedPacePer48,
expectedPossessions: _advancedProjectionFT.expectedPossessions,
sampleA: _advancedProjectionFT.sampleA,
sampleB: _advancedProjectionFT.sampleB,
efficiencyMethod: _advancedProjectionFT.efficiencyMethod || null
} : null,
advancedStatsReason: _advancedProjectionFT.eligible ? "Advanced possession projection is eligible but challenger-only; baseline remains served until chronological out-of-sample superiority is demonstrated." : String(_advancedProjectionFT.reason || _advancedEligibilityFT.reason || "Advanced observations unavailable; existing score-input projection retained."),

}, "ft");
}
