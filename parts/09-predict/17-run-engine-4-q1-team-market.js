/* PART of index.html. Inside bbRunEngineImpl, piece 4 of 14. */
let hqQ = _qxRow("hq", finalLines.hqLine), lqQ = _qxRow("lq", finalLines.lqLine);
let hqPick = hqQ.pick, lqPick = lqQ.pick, hqEdge = hqQ.edge, lqEdge = lqQ.edge;
const qQ = {};
[ "q1", "q2", "q3", "q4" ].forEach(k => {
qQ[k] = _qxRow(k, finalLines[k + "Line"]);
if (qQ[k].reason) _liveNoPlayReasons[k] = qQ[k].reason;
});
if (hqQ.reason) _liveNoPlayReasons.hq = hqQ.reason;
if (lqQ.reason) _liveNoPlayReasons.lq = lqQ.reason;
const _qxPreOf = mk => qxPre && qxPre[mk] && Number.isFinite(qxPre[mk].mean) ? qxPre[mk].mean : null;
const _q1TeamMarket = (mk, line, side) => {
const out = {
pick: "NO PLAY",
edge: NaN,
proj: NaN,
vol: NaN,
model: null,
reason: "team-specific Q1 model unavailable",
tier: "insufficient"
};
if (!marketAllowedForLeague(mk)) {
out.reason = "Team Q1 requires a verified four-period league";
return out;
}
if (!bbStrictFinite(line) || Number(line) <= 0) {
out.reason = "no Team Q1 market line entered";
return out;
}
if (!qxRes || !qxRes.ok || !qxRes.meta) {
out.reason = qxRes && qxRes.reason || "quarter model unavailable";
return out;
}
if (!(qxRes.meta.quarterLineage && qxRes.meta.quarterLineage.teamA === true && qxRes.meta.quarterLineage.teamB === true && qxRes.meta.opponentPeriodAdjustment && qxRes.meta.opponentPeriodAdjustment.enabled === true)) {
out.reason = "event-lineaged opponent-adjusted quarter defense unavailable";
return out;
}
const teamIsA = side === "A";
const ownShares = teamIsA ? qxRes.meta.teamAScoringShares : qxRes.meta.teamBScoringShares;
const opponentAllowedShares = teamIsA ? qxRes.meta.teamBDefenseAllowedQuarterShares : qxRes.meta.teamADefenseAllowedQuarterShares;
const ownQ1 = Array.isArray(ownShares) ? Number(ownShares[0]) : NaN;
const oppQ1Allowed = Array.isArray(opponentAllowedShares) && Array.isArray(opponentAllowedShares[0]) ? Number(opponentAllowedShares[0][0]) : NaN;
const offenseWeights = Array.isArray(qxRes.meta.learnedOffenseWeights) ? qxRes.meta.learnedOffenseWeights : [];
const q1OffenseWeightRaw = Number(offenseWeights[0]);
const q1OffenseWeight = Number.isFinite(q1OffenseWeightRaw) ? Math.max(.3, Math.min(.7, q1OffenseWeightRaw)) : .5;
const q1MatchupShare = Number.isFinite(ownQ1) && Number.isFinite(oppQ1Allowed) && ownQ1 > 0 && oppQ1Allowed > 0 ? q1OffenseWeight * ownQ1 + (1 - q1OffenseWeight) * oppQ1Allowed : ownQ1;
const stats = teamIsA ? qxRes.meta.teamAQuarterStats : qxRes.meta.teamBQuarterStats;
const fullTeamProj = Number(teamIsA ? ftCalc.projAFT : ftCalc.projBFT);
if (!bbStrictFinite(fullTeamProj) || !(Number(fullTeamProj) > 0)) {
out.reason = "full-game team projection unavailable";
return out;
}
const q1TeamProjection = bbResolveQ1TeamTotalProjection(side, fullTeamProj, qxRes.meta, q1MatchupShare);
if (!q1TeamProjection.available) {
out.reason = q1TeamProjection.reason || "team Q1 scoring-share history unavailable";
return out;
}
out.proj = Math.round(q1TeamProjection.projection * 100) / 100;
out.edge = out.proj - Number(line);
out.vol = stats && bbStrictFinite(stats.q1Sd) ? Number(stats.q1Sd) : NaN;
out.tier = stats && Number(stats.n) >= 5 && (qxRes.meta.leagueTier === "season" || qxRes.meta.leagueTier === "tournament") ? "full" : "thin";
const _p1TeamBundle = qxRes.meta.p1QuarterProjectionBundle || null;
const _p1TeamUsed = q1TeamProjection.usedP1 === true;
out.model = {
mean: out.proj,
sd: out.vol,
line: Number(line),
q1Share: q1TeamProjection.historicalShare,
teamFullProjection: fullTeamProj,
sampleN: stats ? stats.n : 0,
source: q1TeamProjection.source,
p1OpponentAdjustedProjectionUsed: _p1TeamUsed,
p1FallbackReason: q1TeamProjection.fallbackReason || null,
p1QuarterProjectionStatus: !_p1TeamUsed ? "NOT_USED_HISTORICAL_SHARE" : !_p1TeamBundle ? "UNAVAILABLE" : _p1TeamBundle.selfDerived === true ? "SELF_DERIVED_NOT_INDEPENDENTLY_VALIDATED" : _p1TeamBundle.policy && _p1TeamBundle.policy.ok === true ? "INDEPENDENTLY_VALIDATED" : _p1TeamBundle.eligible === true ? "ELIGIBLE_VALIDATION_UNKNOWN" : "UNAVAILABLE",
p1QuarterProjectionProvenance: _p1TeamUsed && _p1TeamBundle ? _p1TeamBundle.provenance || _p1TeamBundle.policy && _p1TeamBundle.policy.provenance || null : null,
p1QuarterProjectionValidated: _p1TeamUsed && !!(_p1TeamBundle && _p1TeamBundle.policy && _p1TeamBundle.policy.ok === true),
p1QuarterProjectionSelfDerived: _p1TeamUsed && !!(_p1TeamBundle && _p1TeamBundle.selfDerived === true),
quarterModelSource: qxRes.meta.quarterSource || "quarter model"
};
if (!Number.isFinite(out.vol) || out.vol <= 0) {
out.reason = "team Q1 scoring volatility unavailable";
return out;
}
if (rangeBlocks(mk)) {
out.reason = "market range gate";
return out;
}
out.pick = getPickForLeague(out.edge, Number(line), mk, {
teamSc: out.proj,
blowoutGap: ftCalc.blowoutGap,
_edgeAlreadyScaled: true
});
if (out.pick === "NO PLAY") out.reason = "team Q1 edge did not clear the market threshold";
return out;
};
