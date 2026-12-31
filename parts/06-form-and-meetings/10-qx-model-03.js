/* PART of index.html. */
const _p1MaxRel = typeof BB_PACE_SELF_DERIVED_PERIOD_MAX_REL_DEVIATION === "number" ? BB_PACE_SELF_DERIVED_PERIOD_MAX_REL_DEVIATION : NaN;
if (Number.isFinite(G) && G > 0 && _p1Rem > 0 && _p1FbBase > 0 && _p1BaseTotal > 0 && Math.abs(_p1Total - _p1BaseTotal) / _p1BaseTotal <= _p1MaxRel) {
shares = shares.map((v, i) => _p1Idx[i] ? (Number(_p1Idx[i].v.projA) + Number(_p1Idx[i].v.projB)) / G : v * (_p1Rem / G) / _p1FbBase);
res.meta.p1QuarterProjectionMarketsUsed = _p1Partial.map(x => x.k);
res.meta.p1QuarterProjectionPartial = true;
res.meta.p1QuarterProjectionBundle = _p1QuarterBundle;
} else {
res.meta.p1QuarterProjectionPartial = false;
res.meta.p1QuarterProjectionPartialReason = "partial_p1_quarter_totals_failed_remainder_or_15pct_bound";
}
}
}
if (_p1QuarterBundle && _p1QuarterBundle.eligible === true && Array.isArray(_p1QuarterBundle.projections) && _p1QuarterBundle.projections.length === 4) {
const _p1QuarterTotals = _p1QuarterBundle.projections.map(x => Number(x.projA) + Number(x.projB));
const _p1QuarterSum = _p1QuarterTotals.reduce((a, b) => a + b, 0);
if (_p1QuarterTotals.every(x => Number.isFinite(x) && x > 0) && Number.isFinite(_p1QuarterSum) && _p1QuarterSum > 0 && Math.abs(_p1QuarterSum - G) <= Number(_p1QuarterBundle.policy && (_p1QuarterBundle.policy.simulationTolerancePoints != null ? _p1QuarterBundle.policy.simulationTolerancePoints : _p1QuarterBundle.policy.tolerancePoints))) {
shares = _p1QuarterTotals.map(x => x / _p1QuarterSum);
res.meta.p1QuarterProjectionUsed = true;
res.meta.p1QuarterProjectionBundle = _p1QuarterBundle;
} else {
res.meta.p1QuarterProjectionUsed = false;
res.meta.p1QuarterProjectionReason = "P1 quarter totals do not reconcile to the simulation full-game total.";
}
} else {
res.meta.p1QuarterProjectionUsed = false;
res.meta.p1QuarterProjectionReason = _p1QuarterBundle && _p1QuarterBundle.reason || "validated period-native P1 quarter projections unavailable";
}
res.meta.shares = shares;
res.meta.leagueShares = lgShares;
res.meta.leagueMeanG = lgMeanG;
res.meta.G = G;
res.meta.teamAProj = teamAProj;
res.meta.teamBProj = teamBProj;
res.meta.weightA = weightA;
res.meta.teamAOffenseQuarterShares = _qxOffA.map(function(x) {
return x.shape;
});
res.meta.teamBDefenseAllowedQuarterShares = _qxDefB.map(function(x) {
return x.shape;
});
res.meta.teamBOffenseQuarterShares = _qxOffB.map(function(x) {
return x.shape;
});
res.meta.teamADefenseAllowedQuarterShares = _qxDefA.map(function(x) {
return x.shape;
});
res.meta.learnedOffenseWeights = _qxQuarterWeights;
res.meta.competitionId = _qxComp;
res.meta.teamAScoringShares = _qxOffA[0].shape;
res.meta.teamBScoringShares = _qxOffB[0].shape;
res.meta.teamAQuarterStats = {
n: _qxOffA[0].n,
q1Mean: _qxOffA[0].q1Mean,
q1Sd: _qxOffA[0].q1Sd,
opponentAdjustedGames: _qxOffA[0].opponentAdjustedGames || 0
};
res.meta.teamBQuarterStats = {
n: _qxOffB[0].n,
q1Mean: _qxOffB[0].q1Mean,
q1Sd: _qxOffB[0].q1Sd,
opponentAdjustedGames: _qxOffB[0].opponentAdjustedGames || 0
};
res.meta.teamAQuarterStatsByPeriod = _qxOffA.map(function(x) {
return {
n: x.n,
mean: x.q1Mean,
sd: x.q1Sd,
opponentAdjustedGames: x.opponentAdjustedGames || 0
};
});
res.meta.teamBQuarterStatsByPeriod = _qxOffB.map(function(x) {
return {
n: x.n,
mean: x.q1Mean,
sd: x.q1Sd,
opponentAdjustedGames: x.opponentAdjustedGames || 0
};
});
res.meta.opponentAdjustedQuarterGames = {
teamA: _qxOffA[0].opponentAdjustedGames || 0,
teamB: _qxOffB[0].opponentAdjustedGames || 0
};
const _qxAppliedCounts = [ _qxOffA[0], _qxOffB[0], _qxDefA[0], _qxDefB[0] ].map(x => Number(x && x.opponentAdjustedGames || 0));
const _qxAdjustmentActuallyApplied = _qxOppPeriodContext && _qxOppPeriodContext.ok === true && _qxAppliedCounts.every(x => Number.isFinite(x) && x > 0);
res.meta.opponentPeriodAdjustment.enabled = !!_qxAdjustmentActuallyApplied;
res.meta.opponentPeriodAdjustment.reason = _qxAdjustmentActuallyApplied ? "verified_opponent_adjustment_applied_to_all_four_team_roles" : "verified_opponent_context_did_not_reach_all_team_period_histories";
res.meta.opponentPeriodAdjustment.appliedGameCounts = {
teamAOffense: _qxAppliedCounts[0],
teamBOffense: _qxAppliedCounts[1],
teamADefense: _qxAppliedCounts[2],
teamBDefense: _qxAppliedCounts[3]
};
var zvecs = lg.games.map(function(x) {
return x.tot.map(function(v, k) {
return v - x.G * lgShares[k];
});
});
var ftParams = bbSignalModelParams(opts.league, "ft");
var sdG = Number(ftParams.sd) > 0 ? Number(ftParams.sd) : 16.5, kShr = Number(ftParams.k);
if (!Number.isFinite(kShr) || kShr <= 0) kShr = .25;
