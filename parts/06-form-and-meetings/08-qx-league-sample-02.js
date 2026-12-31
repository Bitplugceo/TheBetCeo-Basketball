/* PART of index.html. */
function bbQxTeamGames(idx, teamId, limit, cutoffMs) {
var id = String(teamId), out = [], _cur = bbQxCurrentCompetitionIdentity();
if (!Number.isFinite(cutoffMs) || !id) return out;
Object.keys(idx.games || {}).forEach(function(k) {
var r = idx.games[k];
if (!r || r.fr || r.hKey !== id && r.aKey !== id || !bbQxSameComp(r, _cur)) return;
if (!(Number(r.t) > 0) || !bbEventStrictlyBeforeCutoff(Number(r.t), cutoffMs)) return;
var g = bbQxGame(r);
if (g) out.push(g);
});
out.sort(function(a, b) {
return b.t - a.t;
});
var _requestedLimit = Number(limit);
var _lim = Math.max(1, Math.min((typeof BB_LIVE_FORM_WINDOW === "number" ? BB_LIVE_FORM_WINDOW : 5), Math.floor(Number.isFinite(_requestedLimit) && _requestedLimit > 0 ? _requestedLimit : Number(BB_QX.teamWindow) || 5)));
return out.slice(0, _lim);
}
function bbQxLeagueSample(idx, gA, gB, poolA, poolB, cutoffMs) {
if (!Number.isFinite(cutoffMs)) return {
games: [],
tier: "insufficient",
key: ""
};
var keys = [], best = null, uts = [];
[ gA, gB ].forEach(function(g) {
if (g && g.length) {
var k = bbSeasonKeyOf(g[0].rec);
if (keys.indexOf(k) < 0) keys.push(k);
var u = String(g[0].rec.ut);
if (uts.indexOf(u) < 0) uts.push(u);
}
});
var _qxCurL = bbQxCurrentCompetitionIdentity();
var isBeforeCutoff = function(r) {
return !!r && Number(r.t) > 0 && bbEventStrictlyBeforeCutoff(Number(r.t), cutoffMs) && bbQxSameComp(r, _qxCurL);
};
var toGames = function(list) {
var o = [];
(list || []).forEach(function(r) {
if (!isBeforeCutoff(r)) return;
var g = bbQxGame(r);
if (g) o.push(g);
});
return o;
};
keys.forEach(function(k) {
var l = toGames(idx.bySeason[k]);
if (!best || l.length > best.games.length) best = {
games: l,
tier: "season",
key: k
};
});
if (best && best.games.length >= BB_QX.minLeagueGames) return best;
var tour = [];
Object.keys(idx.bySeason || {}).forEach(function(k) {
if (uts.indexOf(k.split("|")[0]) >= 0) tour = tour.concat(toGames(idx.bySeason[k]));
});
if (tour.length >= BB_QX.minLeagueGames) return {
games: tour,
tier: "tournament",
key: uts.join(",")
};
var seenP = {}, teamsPool = [];
[].concat(poolA || [], poolB || []).forEach(function(g) {
if (!g || !isBeforeCutoff(g.rec)) return;
var k = g.t + "|" + g.rec.hKey + "|" + g.rec.aKey;
if (!seenP[k]) {
seenP[k] = 1;
teamsPool.push(g);
}
});
if (teamsPool.length >= BB_QX.minTeamsPool) return {
games: teamsPool,
tier: "teams",
key: "matchup"
};
var all = [];
Object.keys(idx.bySeason || {}).forEach(function(k) {
all = all.concat(toGames(idx.bySeason[k]));
});
if (all.length >= BB_QX.minPooledGames) return {
games: all,
tier: "pooled",
key: "all"
};
return {
games: all.length > tour.length ? all : tour.length > teamsPool.length ? tour : teamsPool,
tier: "insufficient",
key: ""
};
}
