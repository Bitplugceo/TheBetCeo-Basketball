/* PART of index.html. */
function bbBuildOpponentPeriodContext(idx, cutoffMs, competitionIdentity, regulationPeriods, namespace, marketKeys) {
var ctx = {
ok: false,
reason: "insufficient_verified_period_context",
cutoffMs: cutoffMs,
regulationPeriods: regulationPeriods,
namespace: String(namespace || ""),
competitionIdentity: competitionIdentity || null,
markets: Object.create(null),
includedRecords: new Set,
seasonRecords: Object.create(null),
meta: {
records: 0,
teamObservations: 0,
byMarket: Object.create(null)
}
};
if (!idx || !idx.games || !Number.isFinite(cutoffMs)) {
ctx.reason = "history_or_cutoff_unavailable";
return ctx;
}
if (!competitionIdentity) {
ctx.reason = "verified_competition_identity_unavailable";
return ctx;
}
if (!ctx.namespace || /\|unknown$/i.test(ctx.namespace)) {
ctx.reason = "provider_namespace_unverified";
return ctx;
}
if (regulationPeriods !== 2 && regulationPeriods !== 4) {
ctx.reason = "regulation_format_unverified";
return ctx;
}
var keys = Array.isArray(marketKeys) ? marketKeys.filter(function(m, i, a) {
return (m === "h2" || /^q[1-4]$/.test(String(m))) && a.indexOf(m) === i && !(String(m).charAt(0) === "q" && regulationPeriods !== 4);
}) : [];
if (!keys.length) {
ctx.reason = "no_supported_period_markets";
return ctx;
}
keys.forEach(function(market) {
ctx.markets[market] = {
bySeason: Object.create(null),
recordRows: Object.create(null),
records: 0,
leagueN: 0
};
});
var seenByMarket = Object.create(null), seenSeasonRecord = new Set;
keys.forEach(function(market) {
seenByMarket[market] = Object.create(null);
});
function seasonKeyOf(rec) {
try {
return typeof bbSeasonKeyOf === "function" ? String(bbSeasonKeyOf(rec)) : String(rec.ut || "") + "|" + String(rec.se || "");
} catch (_sk) {
return String(rec.ut || "") + "|" + String(rec.se || "");
}
}
function addTeam(bucket, teamId, scored, allowed) {
var pack = bucket.byTeam[teamId] || (bucket.byTeam[teamId] = {
scoredSum: 0,
allowedSum: 0,
n: 0
});
pack.scoredSum += scored;
pack.allowedSum += allowed;
pack.n += 1;
}
Object.keys(idx.games).forEach(function(key) {
var rec = idx.games[key];
if (!rec || rec.fr || !rec.hKey || !rec.aKey || String(rec.ns || "") !== ctx.namespace) return;
if (!bbQxSameComp(rec, competitionIdentity)) return;
if (!(Number(rec.t) > 0) || !bbEventStrictlyBeforeCutoff(Number(rec.t), cutoffMs)) return;
var fixtureId = String(rec.fixtureId || rec.id || key || "");
if (!fixtureId) return;
var seasonKey = seasonKeyOf(rec);
if (!seasonKey || seasonKey === "undefined|undefined") return;
keys.forEach(function(marketKey) {
var m = ctx.markets[marketKey];
if (seenByMarket[marketKey][fixtureId]) return;
var homeScored = bbPerVal(rec, true, marketKey, regulationPeriods);
var awayScored = bbPerVal(rec, false, marketKey, regulationPeriods);
if (!Number.isFinite(homeScored) || !Number.isFinite(awayScored) || homeScored < 0 || awayScored < 0) return;
var homeAllowed = awayScored, awayAllowed = homeScored;
seenByMarket[marketKey][fixtureId] = true;
var bucket = m.bySeason[seasonKey] || (m.bySeason[seasonKey] = {
byTeam: Object.create(null),
leagueScoredSum: 0,
leagueAllowedSum: 0,
leagueN: 0,
records: 0
});
m.recordRows[fixtureId] = {
rec: rec,
seasonKey: seasonKey,
hKey: String(rec.hKey),
aKey: String(rec.aKey),
homeScored: homeScored,
homeAllowed: homeAllowed,
awayScored: awayScored,
awayAllowed: awayAllowed
};
addTeam(bucket, String(rec.hKey), homeScored, homeAllowed);
addTeam(bucket, String(rec.aKey), awayScored, awayAllowed);
bucket.leagueScoredSum += homeScored + awayScored;
bucket.leagueAllowedSum += homeAllowed + awayAllowed;
bucket.leagueN += 2;
bucket.records += 1;
m.records += 1;
m.leagueN += 2;
if (!seenSeasonRecord.has(rec)) {
seenSeasonRecord.add(rec);
(ctx.seasonRecords[seasonKey] = ctx.seasonRecords[seasonKey] || []).push(rec);
}
ctx.includedRecords.add(rec);
});
});
var totalRecords = 0, totalObservations = 0, anyMarket = false;
keys.forEach(function(marketKey) {
var m = ctx.markets[marketKey], teamCount = Object.create(null);
Object.keys(m.bySeason).forEach(function(sk) {
Object.keys(m.bySeason[sk].byTeam).forEach(function(id) {
teamCount[id] = true;
});
});
ctx.meta.byMarket[marketKey] = {
records: m.records,
teamObservations: m.leagueN,
teams: Object.keys(teamCount).length,
seasonCount: Object.keys(m.bySeason).length
};
totalRecords += m.records;
totalObservations += m.leagueN;
if (m.records > 0) anyMarket = true;
});
ctx.meta.records = totalRecords;
ctx.meta.teamObservations = totalObservations;
if (!anyMarket) {
ctx.reason = "no_valid_same_competition_period_rows";
return ctx;
}
ctx.ok = true;
ctx.reason = "competition_and_season_scoped_history_available";
return ctx;
}
function bbOpponentPreviousSeasonKey(context, seasonKey) {
if (!context || !context.seasonRecords || !seasonKey) return null;
var ut = String(seasonKey).split("|")[0], cur = context.seasonRecords[seasonKey] || [];
var curT = cur.length ? Math.min.apply(null, cur.map(function(r) {
return Number(r.t) || Infinity;
})) : Infinity;
var best = null, bestT = -Infinity;
Object.keys(context.seasonRecords).forEach(function(key) {
if (key === seasonKey || String(key).split("|")[0] !== ut) return;
var rows = context.seasonRecords[key] || [];
var maxT = rows.length ? Math.max.apply(null, rows.map(function(r) {
return Number(r.t) || -Infinity;
})) : -Infinity;
if (maxT < curT && maxT > bestT) {
bestT = maxT;
best = key;
}
});
return best;
}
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
