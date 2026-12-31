/* PART of index.html. */
function bbQxShares(games) {
var s = [ 0, 0, 0, 0 ], g = 0;
games.forEach(function(x) {
for (var i = 0; i < 4; i++) s[i] += x.tot[i];
g += x.G;
});
return g > 0 ? s.map(function(v) {
return v / g;
}) : [ .25, .25, .25, .25 ];
}
function bbQxTeamShape(games, lgShares, league, market) {
var rows = [ [], [], [], [] ], n = 0, i;
(Array.isArray(games) ? games : []).forEach(function(g, originalIndex) {
if (!g || !(Number(g.G) > 0) || !Array.isArray(g.tot) || g.tot.length < 4) return;
n++;
for (var q = 0; q < 4; q++) {
var value = Number(g.tot[q]) / Number(g.G);
if (Number.isFinite(value) && value >= 0) rows[q].push({
value: value,
originalIndex: originalIndex
});
}
});
var out = [ 0, 0, 0, 0 ], sum = 0, lam = n / (n + BB_QX.shrinkPrior);
for (i = 0; i < 4; i++) {
var teamShare = bbCombineRecentWindows(rows[i], null, league || "", market || "q" + (i + 1));
out[i] = (Number.isFinite(teamShare) ? lam * teamShare : 0) + (1 - (Number.isFinite(teamShare) ? lam : 0)) * Number(lgShares[i] || 0);
sum += out[i];
}
if (!(sum > 0)) return {
shape: lgShares.slice(),
n: n,
lambda: 0
};
return {
shape: out.map(function(v) {
return v / sum;
}),
n: n,
lambda: lam,
windowMode: bbLastWindowMode(league || "", market || "")
};
}
