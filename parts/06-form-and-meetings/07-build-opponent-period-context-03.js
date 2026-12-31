/* PART of index.html. */
function bbOpponentAdjustedPeriodValue(context, rec, teamId, period, metric, rawValue) {
var raw = Number(rawValue);
var base = {
value: Number.isFinite(raw) && raw >= 0 ? raw : NaN,
raw: raw,
applied: false,
reason: "raw_fallback",
opponentGames: 0,
leagueTeamGames: 0,
adjustment: 0
};
if (!Number.isFinite(raw) || raw < 0 || !context || context.ok !== true || !rec || !context.includedRecords || !context.includedRecords.has(rec)) return base;
var market = context.markets && context.markets[period];
if (!market) {
base.reason = "period_context_unavailable";
return base;
}
var fixtureId = String(rec.fixtureId || rec.id || "");
var row = market.recordRows && market.recordRows[fixtureId];
if (!row || row.rec !== rec) {
base.reason = "fixture_not_in_period_context";
return base;
}
var bucket = market.bySeason && market.bySeason[row.seasonKey];
if (!bucket) {
base.reason = "season_period_context_unavailable";
return base;
}
var id = String(teamId || ""), isHome = row.hKey === id, isAway = row.aKey === id;
if (!isHome && !isAway) {
base.reason = "team_identity_mismatch";
return base;
}
var teamScored = isHome ? row.homeScored : row.awayScored;
var teamAllowed = isHome ? row.homeAllowed : row.awayAllowed;
if (Math.abs(raw - (metric === "allowed" ? teamAllowed : teamScored)) > .51) {
base.reason = "raw_value_does_not_match_verified_fixture";
return base;
}
var opponentId = isHome ? row.aKey : row.hKey;
var opponent = bucket.byTeam[opponentId];
if (!opponent) {
base.reason = "opponent_history_unavailable";
return base;
}
var isScoredMetric = metric !== "allowed";
var opponentTarget = isScoredMetric ? teamScored : teamAllowed;
var opponentSum = (isScoredMetric ? opponent.allowedSum : opponent.scoredSum) - opponentTarget;
var opponentGames = Number(opponent.n) - 1;
var leagueTargetPair = teamScored + teamAllowed;
var currentLeagueSum = (isScoredMetric ? bucket.leagueAllowedSum : bucket.leagueScoredSum) - leagueTargetPair;
var currentLeagueN = Number(bucket.leagueN) - 2;
var leagueReference = currentLeagueN > 0 ? currentLeagueSum / currentLeagueN : NaN;
var leagueTeamGames = Math.max(0, currentLeagueN), previousSeasonKey = null, previousSeasonGames = 0;
var cfg = typeof BB_TEAM_CONTEXT_CONFIG !== "undefined" && BB_TEAM_CONTEXT_CONFIG && BB_TEAM_CONTEXT_CONFIG.oppAdj || {};
var minOppGames = Math.max(3, Number(cfg.minOppGames) || 3);
var minLeagueTeamGames = Math.max(20, Number(cfg.minLeagueTeamGames) || 20);
if (currentLeagueN < 2 * minLeagueTeamGames) {
previousSeasonKey = bbOpponentPreviousSeasonKey(context, row.seasonKey);
var previousBucket = previousSeasonKey && market.bySeason[previousSeasonKey];
if (previousBucket && previousBucket.leagueN > 0) {
var previousSum = isScoredMetric ? previousBucket.leagueAllowedSum : previousBucket.leagueScoredSum;
var previousAvg = previousSum / previousBucket.leagueN;
if (Number.isFinite(previousAvg)) {
var currentWeight = currentLeagueN / (currentLeagueN + 2 * minLeagueTeamGames);
leagueReference = currentLeagueN > 0 ? currentWeight * leagueReference + (1 - currentWeight) * previousAvg : previousAvg;
previousSeasonGames = previousBucket.leagueN;
leagueTeamGames += previousSeasonGames;
}
}
}
base.opponentGames = Math.max(0, opponentGames);
base.leagueTeamGames = Math.max(0, leagueTeamGames);
base.previousSeasonKey = previousSeasonKey;
base.previousSeasonTeamObservations = previousSeasonGames;
if (opponentGames < minOppGames || leagueTeamGames < minLeagueTeamGames) {
base.reason = "minimum_sample_not_met";
return base;
}
var opponentReference = opponentSum / opponentGames;
if (!Number.isFinite(opponentReference) || !Number.isFinite(leagueReference)) {
base.reason = "reference_average_unavailable";
return base;
}
var isQuarter = /^q[1-4]$/.test(period);
var factor = Number(cfg.factor) > 0 ? Number(cfg.factor) : .7;
var cap = isQuarter ? Math.min(3, Number(cfg.cap) > 0 ? Number(cfg.cap) / 2 : 3) : Number(cfg.cap) > 0 ? Number(cfg.cap) : 6;
var adjustment = factor * (leagueReference - opponentReference);
adjustment = Math.max(-cap, Math.min(cap, adjustment));
var adjusted = Math.max(0, raw + adjustment);
base.value = adjusted;
base.adjustment = adjusted - raw;
base.applied = true;
base.reason = "opponent_adjusted";
base.opponentReference = opponentReference;
base.leagueReference = leagueReference;
return base;
}
