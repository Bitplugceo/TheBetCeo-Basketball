/* PART of index.html. */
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
