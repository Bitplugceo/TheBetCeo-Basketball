/* PART of index.html. */
const _h1TotalVariance = _aTotalSd1 * _aTotalSd1 + _bTotalSd1 * _bTotalSd1 + 2 * BB_TEAM_SCORING_CORRELATION * _aTotalSd1 * _bTotalSd1;
const _h1TotalSd = _h1VolInputsValid ? Math.sqrt(Math.max(0, _h1TotalVariance)) : NaN;
const combinedVol = _h1VolInputsValid && Number.isFinite(_h1TotalSd) ? _h1TotalSd / volLimit : NaN;
let h1HasH2H = maybeReadH2HEnabled("h1", _ctxRoot?.h2hToggleSnapshot);
let _h1PreAdjHw = 0, _h1PreAdjAvgA = NaN, _h1PreAdjAvgB = NaN;
let _h1AppliedH2h = null;
if (h1HasH2H) {
const massacreH2H = getMassacreH2HSeries("h1", _ctxRoot.fixtureMeta || getCurrentFixtureMeta(), parsed, _ctxRoot);
const _verifiedH2HPair = massacreH2H.competitionVerified === true && massacreH2H.A.length >= BB_H2H_MIN_MEETINGS && massacreH2H.B.length === massacreH2H.A.length;
const decayH2HA = _verifiedH2HPair ? massacreH2H.A.slice(0, BB_H2H_WINDOW) : [];
const decayH2HB = _verifiedH2HPair ? massacreH2H.B.slice(0, BB_H2H_WINDOW) : [];
const _h1H2hRaw = bbStrictFinite(config?.h2hFactor) ? Number(config.h2hFactor) : Number(getParam("h2hFactor", league, "h1") ?? 1);
const _h1H2hFactor = clampNumber(_h1H2hRaw, Number(TUNABLE_PARAM_REGISTRY.h2hFactor.min), Number(TUNABLE_PARAM_REGISTRY.h2hFactor.max));
_h1AppliedH2h = _h1H2hFactor;
const _h1H2hW = Array.isArray(massacreH2H.weights) ? massacreH2H.weights.slice(0, decayH2HA.length) : massacreH2H.weights;
const avgH2HA = _h1H2hW && _h1H2hW.length === decayH2HA.length ? (() => {
let sv = 0, sw = 0;
for (let i = 0; i < decayH2HA.length; i++) {
const v = Number(decayH2HA[i]), w = Number(_h1H2hW[i]);
if (bbStrictFinite(v) && bbStrictFinite(w) && w > 0) {
sv += v * w;
sw += w;
}
}
return sw > 0 ? sv / sw : avgOrNaN(decayH2HA, _h1H2hW, league, "h1");
})() : avgOrNaN(decayH2HA, _h1H2hW, league, "h1");
const avgH2HB = _h1H2hW && _h1H2hW.length === decayH2HB.length ? (() => {
let sv = 0, sw = 0;
for (let i = 0; i < decayH2HB.length; i++) {
const v = Number(decayH2HB[i]), w = Number(_h1H2hW[i]);
if (bbStrictFinite(v) && bbStrictFinite(w) && w > 0) {
sv += v * w;
sw += w;
}
}
return sw > 0 ? sv / sw : avgOrNaN(decayH2HB, _h1H2hW, league, "h1");
})() : avgOrNaN(decayH2HB, _h1H2hW, league, "h1");
const _h2hDivergence1 = bbStrictFinite(avgH2HA) && bbStrictFinite(avgH2HB) && bbStrictFinite(projA1H) && bbStrictFinite(projB1H) ? Math.max(Math.abs(Number(avgH2HA) - Number(projA1H)), Math.abs(Number(avgH2HB) - Number(projB1H))) : 0;
const _hwCtx1 = {
marketKey: "h1",
sampleTier: h1SampleTier,
divergence: _h2hDivergence1,
league: league,
h2hFactor: _h1H2hFactor,
enabled: h1HasH2H,
injMultA: injMultA,
injMultB: injMultB,
volRatio: combinedVol,
blowoutGap: Math.abs(projA1H - projB1H),
temporalFactor: massacreH2H.temporalFactor,
contextContinuityFactor: massacreH2H.contextContinuityFactor
};
const _h1H2HInputs = bbH2HWeightInputs(decayH2HA.length, decayH2HB.length, _hwCtx1);
_h1Formula.h = _h1H2HInputs && [ avgH2HA, avgH2HB ].concat(_h1H2HInputs);
const hw = bbTeamPoints(_h1Formula).w;
h1HasH2H = hw > 0;
assertInvariant(bbStrictFinite(hw) && hw >= 0 && hw <= 1, "h1.h2hWeight out of [0,1]", {
hw: hw,
league: league,
decayHA: decayH2HA.length,
decayHB: decayH2HB.length
});
_h1PreAdjHw = getH2HWeight(decayH2HA.length, decayH2HB.length, {
..._hwCtx1,
injMultA: 1,
injMultB: 1
});
_h1PreAdjAvgA = avgH2HA;
_h1PreAdjAvgB = avgH2HB;
}
const _injOppBoostFactorH1 = bbStrictFinite(config?.injuryOppBoostFactor) ? Number(config.injuryOppBoostFactor) : getParam("injuryOppBoostFactor", league, "h1") ?? INJURY_OPPONENT_BOOST_FACTOR;
if (injMultA < 1 || injMultB < 1) _h1Formula.i = [ injMultA, injMultB, bbStrictFinite(_injOppBoostFactorH1) ? Number(_injOppBoostFactorH1) : 0 ];
const _absenceH1 = bbAbsencePoints(.5);
if (_absenceH1) _h1Formula.y = _absenceH1;
({a: projA1H, b: projB1H} = bbTeamPoints(_h1Formula));
let h1Proj = bbStrictFinite(projA1H) && bbStrictFinite(projB1H) ? projA1H + projB1H : NaN;
assertInvariant(bbStrictFinite(h1Proj) && h1Proj >= 0, "h1.h1Proj invalid", {
h1Proj: h1Proj,
projA1H: projA1H,
projB1H: projB1H,
league: league
});
const _preAdjH1 = bbPreAdjustmentPair(_bbPreInjA_H1 - bbFatigueShift("A", _ctxRoot, league, "h1", .5).shift, _bbPreInjB_H1 - bbFatigueShift("B", _ctxRoot, league, "h1", .5).shift, h1HasH2H ? _h1PreAdjHw : 0, _h1PreAdjAvgA, _h1PreAdjAvgB);
