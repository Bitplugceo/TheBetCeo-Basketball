/* PART of index.html. */
let _ftAppliedH2h = null;
if (ftHasH2H) {
const massacreH2H = getMassacreH2HSeries("ft", _ctxRoot.fixtureMeta || getCurrentFixtureMeta(), parsed, _ctxRoot);
const _verifiedH2HPair = massacreH2H.competitionVerified === true && massacreH2H.A.length >= BB_H2H_MIN_MEETINGS && massacreH2H.B.length === massacreH2H.A.length;
const decayH2HA = _verifiedH2HPair ? massacreH2H.A.slice(0, BB_H2H_WINDOW) : [];
const decayH2HB = _verifiedH2HPair ? massacreH2H.B.slice(0, BB_H2H_WINDOW) : [];
const _ftH2hRaw = bbStrictFinite(config?.h2hFactor) ? Number(config.h2hFactor) : Number(getParam("h2hFactor", league, "ft") ?? 1);
const _ftH2hFactor = clampNumber(_ftH2hRaw, Number(TUNABLE_PARAM_REGISTRY.h2hFactor.min), Number(TUNABLE_PARAM_REGISTRY.h2hFactor.max));
_ftAppliedH2h = _ftH2hFactor;
const _ftH2hW = Array.isArray(massacreH2H.weights) ? massacreH2H.weights.slice(0, decayH2HA.length) : massacreH2H.weights;
const avgH2HA = _ftH2hW && _ftH2hW.length === decayH2HA.length ? (() => {
let sv = 0, sw = 0;
for (let i = 0; i < decayH2HA.length; i++) {
const v = Number(decayH2HA[i]), w = Number(_ftH2hW[i]);
if (bbStrictFinite(v) && bbStrictFinite(w) && w > 0) {
sv += v * w;
sw += w;
}
}
return sw > 0 ? sv / sw : avgOrNaN(decayH2HA, _ftH2hW, league, "ft");
})() : avgOrNaN(decayH2HA, _ftH2hW, league, "ft");
const avgH2HB = _ftH2hW && _ftH2hW.length === decayH2HB.length ? (() => {
let sv = 0, sw = 0;
for (let i = 0; i < decayH2HB.length; i++) {
const v = Number(decayH2HB[i]), w = Number(_ftH2hW[i]);
if (bbStrictFinite(v) && bbStrictFinite(w) && w > 0) {
sv += v * w;
sw += w;
}
}
return sw > 0 ? sv / sw : avgOrNaN(decayH2HB, _ftH2hW, league, "ft");
})() : avgOrNaN(decayH2HB, _ftH2hW, league, "ft");
const _h2hDivergence = bbStrictFinite(avgH2HA) && bbStrictFinite(avgH2HB) && bbStrictFinite(aS) && bbStrictFinite(bS) ? Math.max(Math.abs(Number(avgH2HA) - Number(aS)), Math.abs(Number(avgH2HB) - Number(bS))) : 0;
const _hwCtx = {
marketKey: "ft",
sampleTier: ftSampleTier,
divergence: _h2hDivergence,
league: league,
h2hFactor: _ftH2hFactor,
injMultA: injMultA,
injMultB: injMultB,
volRatio: _ftVolRatio,
blowoutGap: Math.abs(aS - bS),
temporalFactor: massacreH2H.temporalFactor,
contextContinuityFactor: massacreH2H.contextContinuityFactor,
enabled: ftHasH2H
};
const _ftH2HInputs = bbH2HWeightInputs(decayH2HA.length, decayH2HB.length, _hwCtx);
_ftFormula.h = _ftH2HInputs && [ avgH2HA, avgH2HB ].concat(_ftH2HInputs);
const {a: _ftTiltedA, b: _ftTiltedB, w: hw} = bbTeamPoints(_ftFormula);
ftHasH2H = hw > 0;
assertInvariant(bbStrictFinite(hw) && hw >= 0 && hw <= 1, "ft.h2hWeight out of [0,1]", {
hw: hw,
league: league,
decayHA: decayH2HA.length,
decayHB: decayH2HB.length
});
projAFT = _ftTiltedA;
projBFT = _ftTiltedB;
_ftRealH2HWeight = hw;
_ftPreAdjHw = getH2HWeight(decayH2HA.length, decayH2HB.length, {
..._hwCtx,
injMultA: 1,
injMultB: 1
});
_ftPreAdjAvgA = avgH2HA;
_ftPreAdjAvgB = avgH2HB;
}
const _injOppBoostFactor = bbStrictFinite(config?.injuryOppBoostFactor) ? Number(config.injuryOppBoostFactor) : getParam("injuryOppBoostFactor", league, "ft") ?? INJURY_OPPONENT_BOOST_FACTOR;
if (injMultA < 1 || injMultB < 1) _ftFormula.i = [ injMultA, injMultB, bbStrictFinite(_injOppBoostFactor) ? Number(_injOppBoostFactor) : 0 ];
const _absence = bbAbsencePoints(1);
if (_absence) _ftFormula.y = _absence;
({a: projAFT, b: projBFT} = bbTeamPoints(_ftFormula));
aS = projAFT;
bS = projBFT;
let ftProj = bbStrictFinite(projAFT) && bbStrictFinite(projBFT) ? projAFT + projBFT : NaN;
assertInvariant(bbStrictFinite(ftProj) && ftProj >= 0, "ft.ftProj invalid", {
ftProj: ftProj,
projAFT: projAFT,
projBFT: projBFT,
league: league
});
const _preAdjFT = bbPreAdjustmentPair(_bbPreInjA_FT, _bbPreInjB_FT, ftHasH2H ? _ftPreAdjHw : 0, _ftPreAdjAvgA, _ftPreAdjAvgB);
const _rawAllowedAvgA = getDateAwareOrFallbackAverage(aFTA, "A", "ft", _ctxRoot, league, config?.recencyWeights ?? null, "overall", "allowed");
const _rawAllowedAvgB = getDateAwareOrFallbackAverage(bFTA, "B", "ft", _ctxRoot, league, config?.recencyWeights ?? null, "overall", "allowed");
const synNetA = bbStrictFinite(aOverallAvg) && bbStrictFinite(_rawAllowedAvgA) ? Number(aOverallAvg) - Number(_rawAllowedAvgA) : NaN;
const synNetB = bbStrictFinite(bOverallAvg) && bbStrictFinite(_rawAllowedAvgB) ? Number(bOverallAvg) - Number(_rawAllowedAvgB) : NaN;
const _otMargin = bbStrictFinite(projAFT) && bbStrictFinite(projBFT) ? Number(projAFT) - Number(projBFT) : null;
const otAllow = typeof bbOtAllowance === "function" ? bbOtAllowance(league, "ft", _otMargin) : 0;
const _otAllowA = typeof bbOtAllowance === "function" ? bbOtAllowance(league, "team_a", _otMargin) : 0;
const _otAllowB = typeof bbOtAllowance === "function" ? bbOtAllowance(league, "team_b", _otMargin) : 0;
const ftEdge = bbStrictFinite(ftProj) && bbStrictFinite(lines.ftLine) && lines.ftLine > 0 ? ftProj - lines.ftLine + otAllow : NaN;
const aEdge = bbStrictFinite(projAFT) && bbStrictFinite(lines.aLine) && lines.aLine > 0 ? projAFT - lines.aLine + _otAllowA : NaN;
