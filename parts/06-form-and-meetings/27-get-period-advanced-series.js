/* PART of index.html. */
/* Design: The full game and both halves are worked out by the shared formula file (BBEvidence), the same one the learner
   uses to replay them. These two functions hand it its inputs: "bbFormulaInputs" the averages, the league average and the
   points for home court and rest; "bbH2HWeightInputs" what decides the weight of the games against each other. */
function bbFormulaInputs(averages, leagueTeamAverage, maxTotalMove, pointsA, pointsB) {
const num = (v, none) => bbStrictFinite(v) ? Number(v) : none;
return { v: (Array.isArray(averages) ? averages : []).map(v => num(v, NaN)), b: num(leagueTeamAverage, NaN), c: num(maxTotalMove, NaN), x: [ num(pointsA, 0), num(pointsB, 0) ], h: null, y: null, i: null };
}
function bbTeamPoints(inputs) {
return window.BBEvidence.teamPoints(window.BBEvidence.soundInputs(inputs)) || { a: NaN, b: NaN, w: 0 };
}
function bbH2HWeightInputs(lenA, lenB, context = {}) {
const nA = bbStrictFinite(lenA) ? Math.max(0, Number(lenA)) : 0;
const nB = bbStrictFinite(lenB) ? Math.max(0, Number(lenB)) : 0;
const n = Math.min(nA, nB);
const league = String(context.league || "");
const minValid = Number(BB_PROTECTED_EDGE_POLICY?.h2h?.minValid ?? 3);
if (n < minValid || context?.enabled === false) return null;
const marketKey = String(context.marketKey || "ft").toLowerCase();
const param = (key, fallback, min, max) => {
let value = fallback;
try {
const candidate = Number(getParam(key, league, marketKey) ?? fallback);
if (Number.isFinite(candidate)) value = candidate;
} catch (_paramErr) {}
return Math.max(min, Math.min(max, value));
};
const volLimit = typeof getMarketVolLimit === "function" ? Number(getMarketVolLimit(league, marketKey)) : NaN;
if (!Number.isFinite(volLimit) || volLimit <= 0) return null;
const volRatio = bbStrictFinite(context.volRatio) ? Math.max(1, Number(context.volRatio)) : 1;
const volatilityPenalty = 1 + Math.max(0, volRatio - 1) * param("h2hVolRiskSlope", .4, 0, 2);
const injuryA = bbStrictFinite(context.injMultA) ? Math.max(0, Math.min(1, Number(context.injMultA))) : 1;
const injuryB = bbStrictFinite(context.injMultB) ? Math.max(0, Math.min(1, Number(context.injMultB))) : 1;
const injuryGapPenalty = 1 + Math.abs(injuryA - injuryB) * param("h2hInjuryRiskSlope", 1.5, 0, 5);
const nbaFtVolLimit = Number(getMarketVolLimit("nba", "ft"));
const blowoutLimit = Number.isFinite(nbaFtVolLimit) && nbaFtVolLimit > 0 ? param("h2hBlowoutGapThreshold", 15, 0, 1e3) * (volLimit / nbaFtVolLimit) : NaN;
const factorRaw = bbStrictFinite(context.h2hFactor) ? Number(context.h2hFactor) : Number(getParam("h2hFactor", league, marketKey) ?? 1);
const factor = clampNumber(factorRaw, Number(TUNABLE_PARAM_REGISTRY.h2hFactor.min), Number(TUNABLE_PARAM_REGISTRY.h2hFactor.max));
const baseScale = bbStrictFinite(context.baseScale) ? Math.max(0, Math.min(1, Number(context.baseScale))) : 1;
const tier = String(context.sampleTier || "").toLowerCase();
let tierFactor = 1;
try {
if (tier === "insufficient") tierFactor = Number(getParam("h2hTierInsufficientPenalty", league, marketKey) ?? .55);
} catch (_tierErr) {
tierFactor = tier === "insufficient" ? .55 : 1;
}
if (!Number.isFinite(tierFactor) || tierFactor < 0) tierFactor = 1;
const temporalFactor = bbStrictFinite(context.temporalFactor) ? Math.max(0, Math.min(1, Number(context.temporalFactor))) : 1;
const contextContinuityFactor = bbStrictFinite(context.contextContinuityFactor) ? Math.max(0, Math.min(1, Number(context.contextContinuityFactor))) : 1;
const capRaw = typeof window !== "undefined" && window.bbOmega && typeof window.bbOmega.coreWeight === "function" ? window.bbOmega.coreWeight("h2h", Number(getParam("h2hMaxWeight", league, marketKey) ?? FIXED_BLEND.h2hWeight), league, marketKey) : Number(getParam("h2hMaxWeight", league, marketKey) ?? FIXED_BLEND.h2hWeight);
const maxWeight = Number.isFinite(capRaw) ? Math.max(0, Math.min(1, capRaw)) : Math.max(0, Math.min(1, FIXED_BLEND.h2hWeight));
const share = bbH2HRampShare(n, league, marketKey) / (volatilityPenalty * injuryGapPenalty) * factor * baseScale * tierFactor * (temporalFactor > 0 ? 1 : 0) * contextContinuityFactor;
return [ maxWeight, share, volLimit, param("h2hDivergenceThreshold", .12, 0, 1), param("h2hDivergenceSlope", 2.5, 0, 10), blowoutLimit, param("h2hBlowoutRisk", .2, 0, 1) ];
}
function getH2HWeight(lenA, lenB, context = {}) {
const inputs = bbH2HWeightInputs(lenA, lenB, context), size = v => bbStrictFinite(v) ? Math.max(0, Number(v)) : 0;
return inputs ? window.BBEvidence.h2hWeight([ NaN, NaN ].concat(inputs), size(context.divergence), size(context.blowoutGap)) : 0;
}
function getCombinedOffDefVolatilityRatio(scoredSeries, allowedSeries, leagueVolLimit) {
const cleanS = Array.isArray(scoredSeries) ? scoredSeries.filter(v => bbStrictFinite(v)).map(Number) : [];
const cleanA = Array.isArray(allowedSeries) ? allowedSeries.filter(v => bbStrictFinite(v)).map(Number) : [];
if (cleanS.length < 3 || cleanA.length < 3) return NaN;
const limit = Number(leagueVolLimit);
if (!Number.isFinite(limit) || limit <= 0) return NaN;
const sdS = stdDev(cleanS);
const sdA = stdDev(cleanA);
if (!Number.isFinite(sdS) || !Number.isFinite(sdA)) return NaN;
return Math.sqrt(.5 * sdS * sdS + .5 * sdA * sdA) / limit;
}
function getSampleTier(...arrays) {
if (!arrays.length) return "insufficient";
const counts = arrays.map(a => Array.isArray(a) ? a.slice(0, 20).reduce((n, v) => n + (bbStrictFinite(v) ? 1 : 0), 0) : 0);
const minCount = Math.min(...counts);
const minValid = Math.max(1, Math.min(5, Number(BB_PROTECTED_EDGE_POLICY?.recentForm?.minValid) || 5));
return minCount < minValid ? "insufficient" : "full";
}
function finiteCount(arr) {
return Array.isArray(arr) ? arr.reduce((n, v) => n + (bbStrictFinite(v) ? 1 : 0), 0) : 0;
}
