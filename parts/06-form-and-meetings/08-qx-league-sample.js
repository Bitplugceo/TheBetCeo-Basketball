/* PART of index.html. */
var BB_QX = {
keys: [ "hq", "lq" ],
minLeagueGames: 30,
minPooledGames: 60,
minTeamsPool: 14,
minTeamGames: 5,
teamWindow: 5,
shrinkPrior: 8,
sims: 6e3,
volScale: .45,
thresholdFactor: .6,
thresholdFloor: 2,
singleQuarterSpread: 1.5,
lineMin: 20,
lineMax: 90
};
function bbQxIsKey(mk) {
mk = String(mk || "").toLowerCase();
return mk === "hq" || mk === "lq" || /^q[1-4]$/.test(mk);
}
function bbQxName(mk) {
var l = String(mk).toLowerCase();
return /^q[1-4]$/.test(l) ? l.toUpperCase() + " Total" : l === "hq" ? "Highest Quarter" : "Lowest Quarter";
}
function bbQxRec4(rec) {
if (!rec || !rec.hp || !rec.ap) return null;
var q = [], i, h, a, sh = 0, sa = 0;
for (i = 0; i < 4; i++) {
h = rec.hp[i];
a = rec.ap[i];
if (!bbStrictFinite(h) || !bbStrictFinite(a)) return null;
h = Number(h);
a = Number(a);
if (!bbStrictFinite(h) || !bbStrictFinite(a) || h < 0 || a < 0) return null;
q.push([ h, a ]);
sh += h;
sa += a;
}
if (!bbStrictFinite(rec.hr) || !bbStrictFinite(rec.ar)) return null;
var rh = Number(rec.hr), ra = Number(rec.ar);
if (!bbStrictFinite(rh) || !bbStrictFinite(ra) || rh < 0 || ra < 0) return null;
if (sh !== rh || sa !== ra) return null;
return q;
}
function bbQxGame(rec) {
var q = bbQxRec4(rec);
if (!q) return null;
var tot = q.map(function(x) {
return x[0] + x[1];
});
return {
rec: rec,
q: q,
tot: tot,
G: tot[0] + tot[1] + tot[2] + tot[3],
t: Number(rec.t) || 0
};
}
function bbQxCurrentCompetitionIdentity() {
try {
const root = typeof AppState !== "undefined" && AppState.context && AppState.context.data || null;
const league = root && (root.league || root.leagueKey) || String((document.getElementById("leagueSelect") || {}).value || "");
return typeof getCurrentCompetitionIdentity === "function" ? getCurrentCompetitionIdentity(league, root) : null;
} catch (_e) {
return null;
}
}
function bbQxSameComp(r, cur) {
if (!r) return false;
if (cur && typeof cur === "object") {
const id = cur.competitionId == null ? "" : String(cur.competitionId).trim();
const rid = r.competitionId ?? r.competitionID ?? r.competition_id ?? r.tournamentId ?? r.uniqueTournamentId ?? null;
const rt = bbCoerceSeasonType(r.sty ?? r.seasonType), ct = bbCoerceSeasonType(cur.seasonType);
const euroMatch = /^feed:incrowd-euro:([EU])$/.exec(id);
if (euroMatch) {
const code = euroMatch[1], season = String(r.feedSeasonCode || r.se || "").toUpperCase();
return (rid == null || String(rid).trim() === "") && String(r.src || "").toLowerCase() === "euroleague" && String(r.ns || "") === "euroleague|el_" + code && String(r.ut || "") === "el_" + code && r.feedScopeVerified === true && String(r.feedScopeProvider || "") === "incrowd-euro:" + code && String(r.feedCompetitionCode || "").toUpperCase() === code && String(r.feedScopeKey || "") === "incrowd-euro:" + code && new RegExp("^" + code + "\\d{4}$").test(season);
}
if (id === "kbl:domestic-regular") {
const category = String(r.sc || r.seasonCategory || "").toUpperCase();
return (rid == null || String(rid).trim() === "") && String(r.src || "").toLowerCase() === "kbl" && String(r.ns || "") === "kbl|korea_kbl" && String(r.ut || "") === "korea_kbl" && r.feedScopeVerified === true && String(r.feedScopeProvider || "") === "kbl-official-domestic-regular" && String(r.feedScopeKey || "") === "kbl:domestic-regular" && [ "R", "P", "PO", "PS" ].includes(category);
}
if (!id || rid == null || String(rid).trim() !== id) return false;
if (ct != null && rt != null && rt !== ct) return false;
return true;
}
if (cur == null) return false;
if (r.sty == null || r.sty === "") return false;
return Number(r.sty) === Number(cur);
}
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
var _lim = Math.max(1, Math.min((typeof BB_LIVE_FORM_WINDOW === "number" ? BB_LIVE_FORM_WINDOW : 10), Math.floor(Number.isFinite(_requestedLimit) && _requestedLimit > 0 ? _requestedLimit : Number(BB_QX.teamWindow) || 5)));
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
