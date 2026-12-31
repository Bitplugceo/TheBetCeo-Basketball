/* PART of index.html. */
/* LOCKED INPUT srBuildH2H: owner order, do not change. */
function srBuildH2H(teamACode, teamBCode, allGames, league) {
const tA = String(teamACode || ""), tB = String(teamBCode || "");
if (!tA || !tB || tA === tB) { /* a team does not meet itself */
const empty = [];
try {
const coverage = window.__bbSrH2HExtra;
Object.defineProperty(empty, "bbIncomplete", {
value: true,
enumerable: false,
configurable: true
});
Object.defineProperty(empty, "bbFailedSeasons", {
value: (coverage && coverage.failedSeasons || []).slice(),
enumerable: false,
configurable: true
});
Object.defineProperty(empty, "bbFailedRequests", {
value: (coverage && coverage.failedRequests || []).concat([ "team identity unresolved" ]),
enumerable: false,
configurable: true
});
Object.defineProperty(empty, "bbTeamCoverage", {
value: Object.assign({}, coverage && coverage.teamCoverage || {}),
enumerable: false,
configurable: true
});
} catch (_emptyMeta) {}
return empty;
}
let _pool = (allGames || []).filter(g => g && g.home && g.away);
try {
const _ex = window.__bbSrH2HExtra;
if (_ex && String(_ex.A) === tA && String(_ex.B) === tB) {
const _seen = new Set(_pool.map(g => String(g.id)));
(_ex.games || []).filter(g => g && g.home && g.away).forEach(g => {
if (!_seen.has(String(g.id))) _pool.push(g);
});
}
} catch (_exE) {}
let _srFeedIds = [];
try {
const _srK = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league || "") : String(league || "").toLowerCase().trim();
_srFeedIds = ((SR_LEAGUES[_srK] || {}).ut || []).map(function(u) {
return "sportradar:ut:" + String(u);
});
} catch (_srE) {}
const _srSelectedIds = bbH2HSelectedCompetitionIds(league || "", null, _srFeedIds);
const _diag = {
A: tA,
B: tB,
pair: 0,
kept: 0,
conflict: 0,
unverified: 0
};
const _res = _pool.filter(g => g.isEnded && new Set([ g.home.code, g.away.code ]).has(tA) && new Set([ g.home.code, g.away.code ]).has(tB)).map(g => {
const homeIsA = g.home.code === tA, sA = homeIsA ? g.home : g.away, sB = homeIsA ? g.away : g.home;
const _rA = bbH2HRegScore(sA, Number(sA.score), g.overtime === true), _rB = bbH2HRegScore(sB, Number(sB.score), g.overtime === true);
_diag.pair++;
if (_rA.conflict || _rB.conflict) _diag.conflict++; else if (!(_rA.verified && _rB.verified)) _diag.unverified++;
const _finalA = Number(sA.score), _finalB = Number(sB.score);
const _h2hPeriods = getLeagueRegulationPeriods(league);
const _halves = _h2hPeriods === 2;
const _h1Of = sd => {
if (_h2hPeriods !== 2 && _h2hPeriods !== 4) return null;
if (!_halves) return bbQuarterH1(sd);
const q = sd && (sd.quarters || sd.partials);
const v = q ? Number(q.q1 ?? q.partials1) : NaN;
return Number.isFinite(v) && v >= 0 ? v : null;
};
const _h2Of = sd => {
if (!_halves) return null;
const q = sd && (sd.quarters || sd.partials);
const v = q ? Number(q.q2 ?? q.partials2) : NaN;
return Number.isFinite(v) && v >= 0 ? v : null;
};
const h1A = _h1Of(sA), h1B = _h1Of(sB), h2A = _h2Of(sA), h2B = _h2Of(sB);
const _srActualId = bbH2HEventCompetitionId(g);
return {
id: g.id,
eventId: g.id,
competition: league,
league: league,
competitionName: league,
competitionClass: "domestic",
provider: "sportradar",
competitionId: _srActualId,
competitionScoped: bbH2HVerifyEventCompetition(_srActualId, _srSelectedIds).verified,
date: g.date,
teamAId: tA,
teamBId: tB,
scoreA: _rA.verified ? _rA.v : NaN,
scoreB: _rB.verified ? _rB.v : NaN,
regUnverified: !(_rA.verified && _rB.verified),
regulationScoreA: _rA.verified ? _rA.v : null,
regulationScoreB: _rB.verified ? _rB.v : null,
regulationScoreVerified: _rA.verified === true && _rB.verified === true,
overtime: _rA.verified && _rB.verified ? _finalA > _rA.v || _finalB > _rB.v : null,
h1A: _rA.verified && _rB.verified && h1A != null ? h1A : NaN,
