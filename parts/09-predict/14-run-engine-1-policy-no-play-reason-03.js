/* PART of index.html. Inside bbRunEngineImpl, piece 1 of 14. */
const _appliedCfg = o => ({
h2hFactor: bbStrictFinite(o && o.h2hFactor) ? Number(o.h2hFactor) : null,
injuryMult: bbStrictFinite(o && o.injuryMult) ? Number(o.injuryMult) : null
});
const ftCalc = computeFTProjection({
league: league,
parsed: parsed,
lines: finalLines,
injMultA: bbInjMult(g_injA),
injMultB: bbInjMult(g_injB),
config: {
teamWeight: .5,
oppWeight: .5,
recencyWeights: _runFTWeights
},
contextData: AppState.context?.data || null
});
ftCalc.volatilityBlock = !Number.isFinite(ftCalc.ftVolRatio);
if (!bbStrictFinite(ftCalc.ftProj) || !bbStrictFinite(ftCalc.projAFT) || !bbStrictFinite(ftCalc.projBFT)) {
const _ftInputDiag = validateRequiredPredictionData(league, "ft", parsed, AppState.context?.data || null);
ftCalc.projectionDiagnostic = {
ok: false,
reason: String(ftCalc.noPlayReason || _ftInputDiag && _ftInputDiag.reason || "FT projection returned non-finite team/total values"),
inputCheckOk: !!(_ftInputDiag && _ftInputDiag.ok),
counts: _ftInputDiag && _ftInputDiag.counts ? _ftInputDiag.counts : null
};
if (!ftCalc.noPlayReason) ftCalc.noPlayReason = ftCalc.projectionDiagnostic.reason;
engineDebug("FT projection diagnostic", ftCalc.projectionDiagnostic);
} else {
ftCalc.projectionDiagnostic = {
ok: true,
reason: "finite FT team and total projections",
inputCheckOk: true
};
}
let h1Calc;
try {
h1Calc = compute1HProjection({
league: league,
parsed: parsed,
lines: finalLines,
injMultA: bbInjMult(g_injA),
injMultB: bbInjMult(g_injB),
config: {
teamWeight: .5,
oppWeight: .5,
recencyWeights: _runH1Weights
},
contextData: AppState.context?.data || null
});
} catch (_h1Err) {
engineDebug("H1 projection failed; 1H markets NO PLAY", {
error: _h1Err?.message || String(_h1Err)
});
try {
window.__engineInvariantFailed = false;
} catch (_e) {}
h1Calc = {
h1Proj: NaN,
h1Edge: NaN,
aS1: NaN,
bS1: NaN,
projA1H: NaN,
projB1H: NaN,
h1SampleTier: "insufficient",
sampleTier1H: "invalid",
volatilityError: true
};
}
if (!h1Calc || typeof h1Calc !== "object") h1Calc = {
h1Proj: NaN,
h1Edge: NaN,
projA1H: NaN,
projB1H: NaN,
h1SampleTier: "insufficient",
volatilityError: true
};
if (!bbStrictFinite(h1Calc.h1Proj) && h1Calc.h1SampleTier !== "insufficient") h1Calc.h1SampleTier = "insufficient";
if (!bbStrictFinite(h1Calc.h1Proj) || !bbStrictFinite(h1Calc.projA1H) || !bbStrictFinite(h1Calc.projB1H)) {
const _h1InputDiag = validateRequiredPredictionData(league, "h1", parsed, AppState.context?.data || null);
h1Calc.projectionDiagnostic = {
ok: false,
reason: String(h1Calc.noPlayReason || _h1InputDiag && _h1InputDiag.reason || "1H projection returned non-finite team/total values"),
inputCheckOk: !!(_h1InputDiag && _h1InputDiag.ok),
counts: _h1InputDiag && _h1InputDiag.counts ? _h1InputDiag.counts : null
};
if (!h1Calc.noPlayReason) h1Calc.noPlayReason = h1Calc.projectionDiagnostic.reason;
engineDebug("1H projection diagnostic", h1Calc.projectionDiagnostic);
} else {
h1Calc.projectionDiagnostic = {
ok: true,
reason: "finite 1H team and total projections",
inputCheckOk: true
};
}
const _h1VolRatio = bbStrictFinite(h1Calc.h1VolRatio) ? Number(h1Calc.h1VolRatio) : NaN;
engineDebug("line resolution", {
resolvedLines: finalLines
});
