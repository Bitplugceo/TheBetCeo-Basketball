/* PART of index.html. Inside bbRunEngineImpl, piece 2 of 14. */
try {
if (marketAllowedForLeague("hq") || marketAllowedForLeague("lq") || marketAllowedForLeague("q1") || marketAllowedForLeague("q1_team_a") || marketAllowedForLeague("q1_team_b")) {
const _qxBase = {
league: league,
idA: _qxIds.A,
idB: _qxIds.B,
ftLine: finalLines.ftLine,
hqLine: finalLines.hqLine,
lqLine: finalLines.lqLine,
q1Line: finalLines.q1Line,
q2Line: finalLines.q2Line,
q3Line: finalLines.q3Line,
q4Line: finalLines.q4Line,
asOf: typeof resolvePredictionAsOf === "function" ? resolvePredictionAsOf(null, AppState.context?.data) : null,
teamAProj: ftCalc.projAFT,
teamBProj: ftCalc.projBFT,
p1QuarterProjectionBundle: bbPaceAuditBuildQuarterProjectionBundle(league, AppState.context?.data || {}, ftCalc.projAFT, ftCalc.projBFT, "score_fallback")
};
_qxBaseSnapshot = _qxBase;
qxRes = bbQxModel(Object.assign({
ftProj: ftCalc.ftProj
}, _qxBase));
const _pre = Number(ftCalc.preAdjustmentFtProj);
if (Number.isFinite(_pre) && _pre > 0) qxPre = bbQxModel(Object.assign({
ftProj: _pre
}, _qxBase));
}
} catch (_qxErr) {
qxRes = {
ok: false,
reason: "quarter model error: " + String(_qxErr && _qxErr.message || _qxErr)
};
}
