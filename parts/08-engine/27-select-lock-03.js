/* PART of index.html. */
function getMarginPick(edge, league, marketKey, savedPick = false) {
const mk = String(marketKey || "winner").toLowerCase();
const signal = bbStrictFinite(edge) ? Number(edge) : NaN;
let info = null;
try {
info = computeEffectivePointThreshold(league, mk, Number.isFinite(signal) ? signal : 0, {
directionalMarket: true
});
} catch (_thresholdErr) {}
const threshold = Number(info?.effective);
const baseThreshold = Number(info?.base);
const decision = (pick, reason, dataErrorSuspect = false) => ({
pick: pick,
reason: reason,
threshold: Number.isFinite(threshold) ? threshold : null,
baseThreshold: Number.isFinite(baseThreshold) ? baseThreshold : null,
dataErrorSuspect: !!dataErrorSuspect
});
if (mk !== "winner" && mk !== "handicap") return decision("NO PLAY", "unknown margin market");
let roleA = "";
try {
roleA = typeof getFixtureSideRole === "function" ? getFixtureSideRole("A") : "";
} catch (_e) {}
if (!savedPick && roleA !== "home" && roleA !== "away") return decision("NO PLAY", "home/away side unknown");
if (!Number.isFinite(signal)) return decision("NO PLAY", "no finite margin edge");
const minAbsoluteEdge = Number(BB_PROTECTED_EDGE_POLICY?.minAbsoluteEdge ?? .5);
if (Math.abs(signal) + 1e-9 < minAbsoluteEdge) {
return decision("NO PLAY", `absolute margin edge below ${minAbsoluteEdge.toFixed(2)}-point floor`);
}
if (!Number.isFinite(threshold) || threshold <= 0 || !Number.isFinite(baseThreshold) || baseThreshold <= 0) {
return decision("NO PLAY", "invalid/nonpositive edge threshold");
}
if (signal === 0 || Math.abs(signal) + 1e-9 < threshold) {
const _dg = Math.abs(signal).toFixed(2) === threshold.toFixed(2) ? 4 : 2;
let _dm = _dg; while (_dm < 12 && Math.abs(signal).toFixed(_dm) === threshold.toFixed(_dm)) _dm++;
return decision("NO PLAY", "margin edge " + (signal > 0 ? "+" : "") + signal.toFixed(_dm) + " pts below required " + threshold.toFixed(_dm) + " pts");
}
return decision(signal > 0 ? "HOME" : "AWAY", "margin edge " + (signal > 0 ? "+" : "") + signal.toFixed(2) + " pts clears " + threshold.toFixed(2) + " pt threshold");
}
function selectedSideEdgeForProbability(edge, side) {
if (!bbStrictFinite(edge)) return NaN;
const s = String(side || "").toLowerCase();
return [ "under", "away", "team_b", "h1_team_b" ].includes(s) ? -Number(edge) : Number(edge);
}
const CONFIDENCE_EDGE_PIVOT = .06;
function buildConfidenceFeatures(pickOrArgs) {
const p = pickOrArgs || {};
const edgePctRaw = p.edgePct != null && p.edgePct !== "" ? Number(p.edgePct) : p.godsEyeMemory && p.godsEyeMemory.edgePct != null ? Number(p.godsEyeMemory.edgePct) : NaN;
let edgeFrac = edgePctRaw;
const edgeUnit = String(p.edgePctUnit || p.godsEyeMemory?.edgePctUnit || "").toLowerCase();
if (Number.isFinite(edgeFrac)) {
if (edgeUnit === "percent" || edgeUnit === "percentage_points") edgeFrac /= 100; else if (edgeUnit !== "fraction") edgeFrac = NaN;
}
const ratioCandidates = [ p.volatilityRatio, p.volatilityDiagnostic?.ratio, p.godsEyeMemory?.marketVolatilityRatio, p.godsEyeMemory?.volatilityRatio ];
const rawVolRatio = ratioCandidates.find(value => bbStrictFinite(value));
const volRatioFeat = bbStrictFinite(rawVolRatio) ? Number(rawVolRatio) - 1 : NaN;
const sampleTier = String(p.sampleTier || p.godsEyeMemory?.sampleTier || "").toLowerCase();
const hasH2H = !!(p.hasH2H ?? p.godsEyeMemory?.hasH2H);
const trap = !!(p.trap ?? p.godsEyeMemory?.trap);
return {
edgePct: clampNumber(edgeFrac - CONFIDENCE_EDGE_PIVOT, -.06, .15),
volRatio: clampNumber(volRatioFeat, -1, 2.5),
sampleFull: sampleTier === "full" ? 1 : 0,
h2h: hasH2H ? 1 : 0,
trap: trap ? 1 : 0
};
}
