/* PART of index.html. */
function bbQxModel(opts) {
opts = opts || {};
var res = {
ok: false,
reason: "",
tier: "insufficient",
hq: null,
lq: null,
q1: null,
q2: null,
q3: null,
q4: null,
meta: {}
};
try {
var G = Number(opts.ftProj);
if (!Number.isFinite(G) || G <= 0) {
res.reason = "no FT projection (the quarter model scales the FT projection)";
return res;
}
var cutoffMs = typeof bbResolvePredictionCutoffMs === "function" ? bbResolvePredictionCutoffMs(opts.asOf, typeof AppState !== "undefined" ? AppState.context?.data : null) : NaN;
if (!Number.isFinite(cutoffMs)) {
res.reason = "prediction cutoff unavailable; quarter history refused to prevent future-game leakage";
res.meta.cutoffBasis = "unavailable_fail_closed";
return res;
}
var teamAProj = Number(opts.teamAProj), teamBProj = Number(opts.teamBProj);
if (!(Number.isFinite(teamAProj) && teamAProj > 0 && Number.isFinite(teamBProj) && teamBProj > 0)) {
res.reason = "team projections unavailable for weighted quarter shares";
return res;
}
var idx = bbQxIndex();
var idA = String(opts.idA || ""), idB = String(opts.idB || "");
var _qxHaveIds = !!(idA && idB);
if (!_qxHaveIds) {
res.reason = "Quarter markets unavailable: team IDs could not be matched to verified period history, and complete fetched Q1-Q4 data is missing for one or both teams. FT, 1H and 2H remain unaffected.";
return res;
}
var gA = _qxHaveIds ? bbQxTeamGames(idx, idA, (typeof BB_LIVE_FORM_WINDOW === "number" ? BB_LIVE_FORM_WINDOW : 5), cutoffMs) : [], gB = _qxHaveIds ? bbQxTeamGames(idx, idB, (typeof BB_LIVE_FORM_WINDOW === "number" ? BB_LIVE_FORM_WINDOW : 5), cutoffMs) : [];
res.meta.nA = gA.length;
res.meta.nB = gB.length;
var lg = _qxHaveIds ? bbQxLeagueSample(idx, gA, gB, gA, gB, cutoffMs) : {
games: [],
tier: "insufficient",
key: ""
};
res.meta.quarterSource = "stored quarter history";
res.tier = lg.tier;
res.meta.leagueGames = lg.games.length;
res.meta.leagueTier = lg.tier;
res.meta.leagueKey = lg.key;
if (lg.tier === "insufficient") {
res.reason = lg.games.length === 0 ? "Quarter markets unavailable: no complete, validated Q1-Q4 scores are available from this fixture's competition. FT, 1H and 2H remain unaffected." : "Quarter markets unavailable: " + lg.games.length + " verified same-competition full-quarter games are available; at least " + BB_QX.minLeagueGames + " from this season or tournament, or " + BB_QX.minTeamsPool + " from the two teams' own games are required. The model will not mix divisions or competitions.";
return res;
}
var lgShares = bbQxShares(lg.games);
var lgMeanG = lg.games.reduce(function(a, x) {
return a + x.G;
}, 0) / lg.games.length;
var _mqx = null;
try {
_mqx = typeof bbQxManualQuarterGames === "function" ? bbQxManualQuarterGames() : null;
} catch (_mqe) {
_mqx = null;
}
if (_mqx && (_mqx.A && _mqx.A.err || _mqx.B && _mqx.B.err)) {
res.reason = "Quarter inputs invalid: " + (_mqx.A && _mqx.A.err || _mqx.B && _mqx.B.err);
return res;
}
var gAs = _mqx && _mqx.A && _mqx.A.games ? _mqx.A.games : gA, gBs = _mqx && _mqx.B && _mqx.B.games ? _mqx.B.games : gB;
res.meta.manualQuarterInputs = {
A: !!(_mqx && _mqx.A && _mqx.A.games),
B: !!(_mqx && _mqx.B && _mqx.B.games)
};
var sAByQuarter = [], sBByQuarter = [], qMarketKeys = [ "q1", "q2", "q3", "q4" ], i;
for (i = 0; i < 4; i++) {
sAByQuarter.push(bbQxTeamShape(gAs, lgShares, opts.league || "", qMarketKeys[i]));
sBByQuarter.push(bbQxTeamShape(gBs, lgShares, opts.league || "", qMarketKeys[i]));
}
var sA = sAByQuarter[0], sB = sBByQuarter[0];
var shares = [ 0, 0, 0, 0 ], tot = 0;
var weightA = teamAProj / (teamAProj + teamBProj), weightB = 1 - weightA;
var _qxRoot = typeof AppState !== "undefined" ? AppState.context && AppState.context.data : null;
var _qxComp = typeof bbModelCompetitionId === "function" ? bbModelCompetitionId(_qxRoot) : "";
var _qxOppPeriodContext = null;
if (_qxHaveIds && idA.split("::")[0] === idB.split("::")[0]) {
try {
_qxOppPeriodContext = bbBuildOpponentPeriodContext(idx, cutoffMs, bbQxCurrentCompetitionIdentity(), 4, idA.split("::")[0], qMarketKeys);
} catch (_qOppCtxError) {
_qxOppPeriodContext = null;
}
}
var _qxCompetitionIdentity = bbQxCurrentCompetitionIdentity();
var _qxNamespace = idA && idB && idA.split("::")[0] === idB.split("::")[0] ? idA.split("::")[0] : "";
if (!gA.length || !gB.length) {
res.reason = "too few full-quarter games (Team A " + gA.length + ", Team B " + gB.length + ", need " + BB_QX.minTeamGames + " each)";
return res;
}
var _qxRowsHaveVerifiedLineage = function(rows, teamId) {
if (!Array.isArray(rows) || !rows.length || !teamId || !_qxNamespace || !Number.isFinite(cutoffMs) || !_qxCompetitionIdentity || !_qxOppPeriodContext || _qxOppPeriodContext.ok !== true) return false;
