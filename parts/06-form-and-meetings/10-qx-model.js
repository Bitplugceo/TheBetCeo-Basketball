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
var gA = _qxHaveIds ? bbQxTeamGames(idx, idA, (typeof BB_LIVE_FORM_WINDOW === "number" ? BB_LIVE_FORM_WINDOW : 10), cutoffMs) : [], gB = _qxHaveIds ? bbQxTeamGames(idx, idB, (typeof BB_LIVE_FORM_WINDOW === "number" ? BB_LIVE_FORM_WINDOW : 10), cutoffMs) : [];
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
var seen = new Set;
return rows.every(function(game) {
var rec = game && game.rec;
if (!rec || rec.fr || String(rec.ns || "") !== _qxNamespace) return false;
if (String(rec.hKey || "") !== String(teamId) && String(rec.aKey || "") !== String(teamId)) return false;
if (!bbQxSameComp(rec, _qxCompetitionIdentity)) return false;
var t = Number(rec.t), fixtureId = String(rec.fixtureId || rec.id || "").trim();
if (!(t > 0) || !bbEventStrictlyBeforeCutoff(t, cutoffMs) || !fixtureId || seen.has(fixtureId)) return false;
seen.add(fixtureId);
return true;
});
};
var _qxLineageAValid = _qxRowsHaveVerifiedLineage(gAs, idA);
var _qxLineageBValid = _qxRowsHaveVerifiedLineage(gBs, idB);
if (!_qxLineageAValid || !_qxLineageBValid) {
res.meta.quarterSource = "unavailable_unverified_event_lineage";
res.meta.quarterLineage = {
teamA: _qxLineageAValid,
teamB: _qxLineageBValid,
source: res.meta.manualQuarterInputs && (res.meta.manualQuarterInputs.A || res.meta.manualQuarterInputs.B) ? "manual_numeric_inputs_without_event_ids" : "stored_event_history_missing_required_provenance"
};
res.meta.opponentPeriodAdjustment = {
enabled: false,
reason: "Quarter history lacks complete event-level team, opponent, competition, provider-namespace and cutoff lineage required for verified opponent adjustment.",
competitionScoped: true
};
res.reason = "Quarter markets unavailable: event-identified, exact-competition opponent-adjusted Q1-Q4 histories are required for both selected teams. Unlineaged manual/box inputs cannot be treated as verified. Full-game and half markets remain unaffected.";
return res;
}
res.meta.quarterLineage = {
teamA: true,
teamB: true,
source: "verified_event_ledger",
eventIdentityRequired: true,
exactCompetition: true,
preCutoff: true
};
res.meta.opponentPeriodAdjustment = _qxOppPeriodContext ? {
enabled: false,
reason: _qxOppPeriodContext.ok === true ? "verified_context_available_adjustment_application_not_yet_confirmed" : _qxOppPeriodContext.reason,
competitionScoped: true,
providerNamespace: _qxOppPeriodContext.namespace,
byMarket: _qxOppPeriodContext.meta && _qxOppPeriodContext.meta.byMarket || {}
} : {
enabled: false,
reason: "verified_period_context_unavailable",
competitionScoped: true
};
var _qxOffA = [], _qxOffB = [], _qxDefA = [], _qxDefB = [], _qxQuarterWeights = [];
for (i = 0; i < 4; i++) {
var _mk = qMarketKeys[i];
var _w = window.bbOmega && typeof window.bbOmega.coreWeight === "function" ? Number(window.bbOmega.coreWeight("offense", .5, opts.league || "", _mk, _qxComp)) : .5;
if (!Number.isFinite(_w)) _w = .5;
_w = Math.max(.3, Math.min(.7, _w));
var _aOwn = bbQxTeamScoringShape(gAs, idA, lgShares, opts.league || "", _mk, "own", _qxOppPeriodContext);
var _bAllowed = bbQxTeamScoringShape(gBs, idB, lgShares, opts.league || "", _mk, "allowed", _qxOppPeriodContext);
var _bOwn = bbQxTeamScoringShape(gBs, idB, lgShares, opts.league || "", _mk, "own", _qxOppPeriodContext);
var _aAllowed = bbQxTeamScoringShape(gAs, idA, lgShares, opts.league || "", _mk, "allowed", _qxOppPeriodContext);
_qxQuarterWeights.push(_w);
_qxOffA.push(_aOwn);
_qxDefB.push(_bAllowed);
_qxOffB.push(_bOwn);
_qxDefA.push(_aAllowed);
var _aShare = _w * _aOwn.shape[i] + (1 - _w) * _bAllowed.shape[i];
var _bShare = _w * _bOwn.shape[i] + (1 - _w) * _aAllowed.shape[i];
shares[i] = weightA * _aShare + weightB * _bShare;
tot += shares[i];
}
shares = shares.map(function(v) {
return v / tot;
});
const _p1QuarterBundle = opts.p1QuarterProjectionBundle;
const _p1ByMarket = _p1QuarterBundle && _p1QuarterBundle.byMarket && typeof _p1QuarterBundle.byMarket === "object" ? _p1QuarterBundle.byMarket : {};
if (_p1QuarterBundle && _p1QuarterBundle.partialMarketUseAllowed === true && Object.keys(_p1ByMarket).length) {
const _p1Partial = [ "q1", "q2", "q3", "q4" ].map((k, i) => ({
k: k,
i: i,
v: _p1ByMarket[k]
})).filter(x => x.v && x.v.eligible === true && Number.isFinite(Number(x.v.projA)) && Number.isFinite(Number(x.v.projB)) && Number(x.v.projA) + Number(x.v.projB) > 0);
if (_p1Partial.length > 0 && _p1Partial.length < 4) {
const _p1Total = _p1Partial.reduce((s, x) => s + Number(x.v.projA) + Number(x.v.projB), 0);
const _p1BaseTotal = _p1Partial.reduce((s, x) => s + shares[x.i] * G, 0);
const _p1Rem = G - _p1Total;
const _p1Idx = {};
_p1Partial.forEach(x => {
_p1Idx[x.i] = x;
});
const _p1FbBase = shares.reduce((s, v, i) => _p1Idx[i] ? s : s + v, 0);
const _p1MaxRel = typeof BB_PACE_SELF_DERIVED_PERIOD_MAX_REL_DEVIATION === "number" ? BB_PACE_SELF_DERIVED_PERIOD_MAX_REL_DEVIATION : NaN;
if (Number.isFinite(G) && G > 0 && _p1Rem > 0 && _p1FbBase > 0 && _p1BaseTotal > 0 && Math.abs(_p1Total - _p1BaseTotal) / _p1BaseTotal <= _p1MaxRel) {
shares = shares.map((v, i) => _p1Idx[i] ? (Number(_p1Idx[i].v.projA) + Number(_p1Idx[i].v.projB)) / G : v * (_p1Rem / G) / _p1FbBase);
res.meta.p1QuarterProjectionMarketsUsed = _p1Partial.map(x => x.k);
res.meta.p1QuarterProjectionPartial = true;
res.meta.p1QuarterProjectionBundle = _p1QuarterBundle;
} else {
res.meta.p1QuarterProjectionPartial = false;
res.meta.p1QuarterProjectionPartialReason = "partial_p1_quarter_totals_failed_remainder_or_15pct_bound";
}
}
}
if (_p1QuarterBundle && _p1QuarterBundle.eligible === true && Array.isArray(_p1QuarterBundle.projections) && _p1QuarterBundle.projections.length === 4) {
const _p1QuarterTotals = _p1QuarterBundle.projections.map(x => Number(x.projA) + Number(x.projB));
const _p1QuarterSum = _p1QuarterTotals.reduce((a, b) => a + b, 0);
if (_p1QuarterTotals.every(x => Number.isFinite(x) && x > 0) && Number.isFinite(_p1QuarterSum) && _p1QuarterSum > 0 && Math.abs(_p1QuarterSum - G) <= Number(_p1QuarterBundle.policy && (_p1QuarterBundle.policy.simulationTolerancePoints != null ? _p1QuarterBundle.policy.simulationTolerancePoints : _p1QuarterBundle.policy.tolerancePoints))) {
shares = _p1QuarterTotals.map(x => x / _p1QuarterSum);
res.meta.p1QuarterProjectionUsed = true;
res.meta.p1QuarterProjectionBundle = _p1QuarterBundle;
} else {
res.meta.p1QuarterProjectionUsed = false;
res.meta.p1QuarterProjectionReason = "P1 quarter totals do not reconcile to the simulation full-game total.";
}
} else {
res.meta.p1QuarterProjectionUsed = false;
res.meta.p1QuarterProjectionReason = _p1QuarterBundle && _p1QuarterBundle.reason || "validated period-native P1 quarter projections unavailable";
}
res.meta.shares = shares;
res.meta.leagueShares = lgShares;
res.meta.leagueMeanG = lgMeanG;
res.meta.G = G;
res.meta.teamAProj = teamAProj;
res.meta.teamBProj = teamBProj;
res.meta.weightA = weightA;
res.meta.teamAOffenseQuarterShares = _qxOffA.map(function(x) {
return x.shape;
});
res.meta.teamBDefenseAllowedQuarterShares = _qxDefB.map(function(x) {
return x.shape;
});
res.meta.teamBOffenseQuarterShares = _qxOffB.map(function(x) {
return x.shape;
});
res.meta.teamADefenseAllowedQuarterShares = _qxDefA.map(function(x) {
return x.shape;
});
res.meta.learnedOffenseWeights = _qxQuarterWeights;
res.meta.competitionId = _qxComp;
res.meta.teamAScoringShares = _qxOffA[0].shape;
res.meta.teamBScoringShares = _qxOffB[0].shape;
res.meta.teamAQuarterStats = {
n: _qxOffA[0].n,
q1Mean: _qxOffA[0].q1Mean,
q1Sd: _qxOffA[0].q1Sd,
opponentAdjustedGames: _qxOffA[0].opponentAdjustedGames || 0
};
res.meta.teamBQuarterStats = {
n: _qxOffB[0].n,
q1Mean: _qxOffB[0].q1Mean,
q1Sd: _qxOffB[0].q1Sd,
opponentAdjustedGames: _qxOffB[0].opponentAdjustedGames || 0
};
res.meta.teamAQuarterStatsByPeriod = _qxOffA.map(function(x) {
return {
n: x.n,
mean: x.q1Mean,
sd: x.q1Sd,
opponentAdjustedGames: x.opponentAdjustedGames || 0
};
});
res.meta.teamBQuarterStatsByPeriod = _qxOffB.map(function(x) {
return {
n: x.n,
mean: x.q1Mean,
sd: x.q1Sd,
opponentAdjustedGames: x.opponentAdjustedGames || 0
};
});
res.meta.opponentAdjustedQuarterGames = {
teamA: _qxOffA[0].opponentAdjustedGames || 0,
teamB: _qxOffB[0].opponentAdjustedGames || 0
};
const _qxAppliedCounts = [ _qxOffA[0], _qxOffB[0], _qxDefA[0], _qxDefB[0] ].map(x => Number(x && x.opponentAdjustedGames || 0));
const _qxAdjustmentActuallyApplied = _qxOppPeriodContext && _qxOppPeriodContext.ok === true && _qxAppliedCounts.every(x => Number.isFinite(x) && x > 0);
res.meta.opponentPeriodAdjustment.enabled = !!_qxAdjustmentActuallyApplied;
res.meta.opponentPeriodAdjustment.reason = _qxAdjustmentActuallyApplied ? "verified_opponent_adjustment_applied_to_all_four_team_roles" : "verified_opponent_context_did_not_reach_all_team_period_histories";
res.meta.opponentPeriodAdjustment.appliedGameCounts = {
teamAOffense: _qxAppliedCounts[0],
teamBOffense: _qxAppliedCounts[1],
teamADefense: _qxAppliedCounts[2],
teamBDefense: _qxAppliedCounts[3]
};
var zvecs = lg.games.map(function(x) {
return x.tot.map(function(v, k) {
return v - x.G * lgShares[k];
});
});
var ftParams = bbSignalModelParams(opts.league, "ft");
var sdG = Number(ftParams.sd) > 0 ? Number(ftParams.sd) : 16.5, kShr = Number(ftParams.k);
if (!Number.isFinite(kShr) || kShr <= 0) kShr = .25;
var ot = Number(bbOtAllowance(opts.league, "ft", Math.abs(Number(teamAProj) - Number(teamBProj)))) || 0;
var ftRef = Number(opts.ftLine) > 0 ? Number(opts.ftLine) - ot : lgMeanG;
var Gc = ftRef + kShr * (G - ftRef);
res.meta.sdG = sdG;
res.meta.k = kShr;
res.meta.ftRef = ftRef;
res.meta.Gcal = Gc;
var seed = bbQxSeedOf([ idA, idB, G.toFixed(2), lg.games.length ].join("|"));
var rng = bbQxRng(seed), N = BB_QX.sims;
var hqRaw = new Array(N), lqRaw = new Array(N), hqCal = new Array(N), lqCal = new Array(N);
var qRaw = [ new Array(N), new Array(N), new Array(N), new Array(N) ], qCal = [ new Array(N), new Array(N), new Array(N), new Array(N) ];
var gauss = function() {
var u = Math.max(1e-12, rng()), v = rng();
return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
};
for (var d = 0; d < N; d++) {
var z = zvecs[Math.floor(rng() * zvecs.length)], eps = gauss() * sdG;
var Gd = Math.max(60, G + eps), Gk = Math.max(60, Gc + eps);
var scR = Math.sqrt(Gd / lgMeanG), scC = Math.sqrt(Gk / lgMeanG);
var mxR = -1e9, mnR = 1e9, mxC = -1e9, mnC = 1e9, qr, qc;
for (i = 0; i < 4; i++) {
qr = Math.max(0, Math.round(Gd * shares[i] + z[i] * scR));
qc = Math.max(0, Math.round(Gk * shares[i] + z[i] * scC));
qRaw[i][d] = qr;
qCal[i][d] = qc;
if (qr > mxR) mxR = qr;
if (qr < mnR) mnR = qr;
if (qc > mxC) mxC = qc;
if (qc < mnC) mnC = qc;
}
hqRaw[d] = mxR;
lqRaw[d] = mnR;
hqCal[d] = mxC;
lqCal[d] = mnC;
}
/* Design: past meetings do not move the quarters. The simulation makes the final quarter numbers and does not know the meetings, so no quarter pick may say that they were used. */
res.meta.h2hBlend = {};
var hl = bbStrictFinite(opts.hqLine) ? Number(opts.hqLine) : NaN, ll = bbStrictFinite(opts.lqLine) ? Number(opts.lqLine) : NaN;
res.hq = bbQxSummarise(hqRaw, hl, hqCal);
res.lq = bbQxSummarise(lqRaw, ll, lqCal);
res.hq.line = Number.isFinite(hl) ? hl : null;
res.lq.line = Number.isFinite(ll) ? ll : null;
for (var qi = 0; qi < 4; qi++) {
var qk = "q" + (qi + 1), qlv = bbStrictFinite(opts[qk + "Line"]) ? Number(opts[qk + "Line"]) : NaN;
res[qk] = bbQxSummarise(qRaw[qi], qlv, qCal[qi]);
res[qk].line = Number.isFinite(qlv) ? qlv : null;
}
res.ok = true;
res.reason = "";
if (sA.n < BB_QX.minTeamGames || sB.n < BB_QX.minTeamGames) {
res.ok = false;
res.reason = "too few full-quarter games (Team A " + sA.n + ", Team B " + sB.n + ", need " + BB_QX.minTeamGames + " each)";
} else if (lg.tier === "pooled") {
res.ok = false;
res.reason = "too few games of this season; only games of several seasons together (" + lg.games.length + ") - projection only";
}
return res;
} catch (e) {
res.ok = false;
res.reason = "quarter model error: " + String(e && e.message || e);
return res;
}
}
