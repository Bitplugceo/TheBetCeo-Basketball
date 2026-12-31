/* PART of index.html. */
function bbQxTeamScoringShape(games, teamId, lgShares, league, market, scoreMode, opponentContext) {
var valid = [], j, mode = scoreMode === "allowed" ? "allowed" : "own", adjustedGames = 0;
(Array.isArray(games) ? games : []).forEach(function(g, originalIndex) {
if (!g) return;
var own = Array.isArray(g.own) && g.own.length >= 4 ? g.own.slice(0, 4).map(Number) : null;
var allowed = Array.isArray(g.allowed) && g.allowed.length >= 4 ? g.allowed.slice(0, 4).map(Number) : null;
if ((!own || !allowed) && Array.isArray(g.q) && g.q.length >= 4) {
var home = g.rec && String(g.rec.hKey) === String(teamId);
own = g.q.slice(0, 4).map(function(pair) {
return Number(pair && pair[home ? 0 : 1]);
});
allowed = g.q.slice(0, 4).map(function(pair) {
return Number(pair && pair[home ? 1 : 0]);
});
}
if (opponentContext && g.rec && own && allowed && own.every(function(v) {
return Number.isSafeInteger(v) && v >= 0;
}) && allowed.every(function(v) {
return Number.isSafeInteger(v) && v >= 0;
})) {
var rowAdjusted = false;
for (var q = 0; q < 4; q++) {
var period = "q" + (q + 1);
var ownAdj = bbOpponentAdjustedPeriodValue(opponentContext, g.rec, teamId, period, "scored", own[q]);
var allowedAdj = bbOpponentAdjustedPeriodValue(opponentContext, g.rec, teamId, period, "allowed", allowed[q]);
if (ownAdj && ownAdj.applied) {
own[q] = ownAdj.value;
rowAdjusted = true;
}
if (allowedAdj && allowedAdj.applied) {
allowed[q] = allowedAdj.value;
rowAdjusted = true;
}
}
if (rowAdjusted) adjustedGames++;
}
var values = mode === "allowed" ? allowed : own;
if (!values || !values.every(function(v) {
return Number.isFinite(v) && v >= 0;
})) return;
var total = values.reduce(function(a, b) {
return a + b;
}, 0);
if (!(total > 0)) return;
valid.push({
values: values,
total: total,
originalIndex: originalIndex
});
});
var n = valid.length, lam = n / (n + BB_QX.shrinkPrior), out = [ 0, 0, 0, 0 ], sum = 0;
for (j = 0; j < 4; j++) {
var shareRows = valid.map(function(r) {
return {
value: r.values[j] / r.total,
originalIndex: r.originalIndex
};
});
var qMarket = "q" + (j + 1);
var share = bbCombineRecentWindows(shareRows, null, league || "", qMarket);
out[j] = (Number.isFinite(share) ? lam * share : 0) + (1 - (Number.isFinite(share) ? lam : 0)) * Number(lgShares[j] || 0);
sum += out[j];
}
if (!(sum > 0)) return {
shape: lgShares.slice(),
n: n,
lambda: 0,
q1Mean: NaN,
q1Sd: NaN,
scoreMode: mode,
opponentAdjustedGames: adjustedGames
};
var _periodMatch = /^q([1-4])$/.exec(String(market || "q1").toLowerCase());
var _periodIndex = _periodMatch ? Number(_periodMatch[1]) - 1 : 0;
var q1Rows = valid.map(function(r) {
return {
value: r.values[_periodIndex],
originalIndex: r.originalIndex
};
});
var q1Mean = bbCombineRecentWindows(q1Rows, null, league || "", "q" + (_periodIndex + 1));
var q1Window = q1Rows.slice(0, 20).map(function(r) {
return r.value;
});
