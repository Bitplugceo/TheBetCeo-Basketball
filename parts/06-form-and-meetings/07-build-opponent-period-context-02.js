/* PART of index.html. */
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
