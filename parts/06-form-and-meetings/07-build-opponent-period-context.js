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
