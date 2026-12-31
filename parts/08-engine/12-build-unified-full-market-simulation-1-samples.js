/* PART of index.html. Inside bbBuildUnifiedFullMarketSimulation, piece 1 of 3. */
async function bbBuildUnifiedFullMarketSimulation(opts) {
opts = opts || {};
var aMean = Number(opts.teamAFT), bMean = Number(opts.teamBFT);
var fail = function(reason) {
return {
ok: false,
reason: reason,
version: BB_UNIFIED_SIM_CONFIG.version,
simulations: 0,
markets: {},
samples: null,
meta: {}
};
};
if (!(Number.isFinite(aMean) && aMean > 0 && Number.isFinite(bMean) && bMean > 0)) return fail("Both full-game team projections are required.");
if (typeof bbQxRng !== "function" || typeof bbQxSeedOf !== "function") return fail("Deterministic simulation utilities are unavailable.");
var league = String(opts.league || ""), periods = Number(opts.periods) || 0, n = BB_UNIFIED_SIM_CONFIG.simulations;
var _regMinutes = typeof getLeagueRegulationMinutes === "function" ? Number(getLeagueRegulationMinutes(league)) : NaN;
var _otFormatKnown = _regMinutes === 40 || _regMinutes === 48;
var _otMarginSeed = bbStrictFinite(opts.marginMean) ? Number(opts.marginMean) : aMean - bMean;
var _configuredOtTeamA = _otFormatKnown && typeof bbOtAllowance === "function" ? bbStrictFinite(opts.overtimeTeamAAllowance) ? Number(opts.overtimeTeamAAllowance) : Number(bbOtAllowance(league, "team_a", _otMarginSeed)) || 0 : 0;
var _configuredOtTeamB = _otFormatKnown && typeof bbOtAllowance === "function" ? bbStrictFinite(opts.overtimeTeamBAllowance) ? Number(opts.overtimeTeamBAllowance) : Number(bbOtAllowance(league, "team_b", _otMarginSeed)) || 0 : 0;
var _otTeamA = 0, _otTeamB = 0, _otTotal = 0;
var _bbSimMean = function(xs) {
if (!Array.isArray(xs) || !xs.length) return NaN;
return xs.reduce(function(a, b) {
return a + Number(b || 0);
}, 0) / xs.length;
};
var ftP = bbUnifiedSimParam(league, "ft", 16), aP = bbUnifiedSimParam(league, "team_a", 11), bP = bbUnifiedSimParam(league, "team_b", 11);
var h1P = bbUnifiedSimParam(league, "h1", Math.max(6, ftP.sd * .62)), h1aP = bbUnifiedSimParam(league, "h1_team_a", Math.max(4, aP.sd * .62)), h1bP = bbUnifiedSimParam(league, "h1_team_b", Math.max(4, bP.sd * .62));
var qTeamParams = {
q1_team_a: bbUnifiedSimParam(league, "q1_team_a", Math.max(2, aP.sd * .28)),
q1_team_b: bbUnifiedSimParam(league, "q1_team_b", Math.max(2, bP.sd * .28))
};
var qAParam = qTeamParams.q1_team_a, qBParam = qTeamParams.q1_team_b;
var winnerP = bbUnifiedSimParam(league, "winner", Math.max(4, Math.sqrt(aP.sd * aP.sd + bP.sd * bP.sd)));
var handicapP = bbUnifiedSimParam(league, "handicap", Math.max(4, Math.sqrt(aP.sd * aP.sd + bP.sd * bP.sd)));
var q1TotalP = bbUnifiedSimParam(league, "q1", Math.max(3, ftP.sd * .2)), q2TotalP = bbUnifiedSimParam(league, "q2", Math.max(3, ftP.sd * .2));
var q3TotalP = bbUnifiedSimParam(league, "q3", Math.max(3, ftP.sd * .2)), q4TotalP = bbUnifiedSimParam(league, "q4", Math.max(3, ftP.sd * .2));
var qExtFallback = Math.max(3, Math.sqrt(q1TotalP.sd * q1TotalP.sd + q2TotalP.sd * q2TotalP.sd + q3TotalP.sd * q3TotalP.sd + q4TotalP.sd * q4TotalP.sd) / 2);
var hqP = bbUnifiedSimParam(league, "hq", qExtFallback), lqP = bbUnifiedSimParam(league, "lq", qExtFallback);
/* Design: a quarter is cut from a half that already varies, so it gets only the spread that is still missing up to its own set spread. */
var q34TeamSd = Math.sqrt((q3TotalP.sd * q3TotalP.sd + q4TotalP.sd * q4TotalP.sd) / 4), h2TeamSd = Math.max(6, ftP.sd * .62) / Math.SQRT2;
var quarterNoise = function(teamSd, split, halfSd) {
return Math.sqrt(Math.max(1, teamSd * teamSd - split * split * halfSd * halfSd));
};
var rho = 0, rawRho = 0;
if (aP.sd > 0 && bP.sd > 0 && ftP.sd > 0) {
rawRho = (ftP.sd * ftP.sd - aP.sd * aP.sd - bP.sd * bP.sd) / (2 * aP.sd * bP.sd);
if (!Number.isFinite(rawRho) || rawRho < -.85 - 1e-9 || rawRho > .85 + 1e-9) return fail("Full-game team-score covariance is infeasible under the configured correlation bound; simulation refused instead of clipping covariance.");
rho = rawRho;
}
var h1Rho = 0, rawH1Rho = 0;
if (h1aP.sd > 0 && h1bP.sd > 0 && h1P.sd > 0) {
rawH1Rho = (h1P.sd * h1P.sd - h1aP.sd * h1aP.sd - h1bP.sd * h1bP.sd) / (2 * h1aP.sd * h1bP.sd);
if (!Number.isFinite(rawH1Rho) || rawH1Rho < -.85 - 1e-9 || rawH1Rho > .85 + 1e-9) return fail("First-half team-score covariance is infeasible under the configured correlation bound; simulation refused instead of clipping covariance.");
h1Rho = rawH1Rho;
}
var h1MeanA = Number(opts.teamA1H), h1MeanB = Number(opts.teamB1H), h2MeanA = Number(opts.teamA2H), h2MeanB = Number(opts.teamB2H);
var hasH1 = Number.isFinite(h1MeanA) && h1MeanA >= 0 && Number.isFinite(h1MeanB) && h1MeanB >= 0;
var hasH2 = Number.isFinite(h2MeanA) && h2MeanA >= 0 && Number.isFinite(h2MeanB) && h2MeanB >= 0;
var h2SplitSdA = Math.max(4, aP.sd * .62), h2SplitSdB = Math.max(4, bP.sd * .62);
var h2TotalP = bbUnifiedSimParam(league, "h2", Math.max(6, ftP.sd * .62));
if (hasH1) {
var targetH2A = Number.isFinite(h2MeanA) && h2MeanA >= 0 ? h2MeanA : Math.max(0, aMean - h1MeanA);
var targetH2B = Number.isFinite(h2MeanB) && h2MeanB >= 0 ? h2MeanB : Math.max(0, bMean - h1MeanB);
var sa = h1MeanA + targetH2A, sb = h1MeanB + targetH2B;
h1MeanA = sa > 0 ? aMean * h1MeanA / sa : aMean * .5;
h1MeanB = sb > 0 ? bMean * h1MeanB / sb : bMean * .5;
h2MeanA = Math.max(0, aMean - h1MeanA);
h2MeanB = Math.max(0, bMean - h1MeanB);
}
var qMeta = opts.quarterMeta || null, quarterEnabled = false, aShape = null, bShape = null;
if (periods === 4 && opts.quarterModelOk === true && qMeta) {
var aOffRows = Array.isArray(qMeta.teamAOffenseQuarterShares) ? qMeta.teamAOffenseQuarterShares : [];
var bDefRows = Array.isArray(qMeta.teamBDefenseAllowedQuarterShares) ? qMeta.teamBDefenseAllowedQuarterShares : [];
var bOffRows = Array.isArray(qMeta.teamBOffenseQuarterShares) ? qMeta.teamBOffenseQuarterShares : [];
var aDefRows = Array.isArray(qMeta.teamADefenseAllowedQuarterShares) ? qMeta.teamADefenseAllowedQuarterShares : [];
var aMatch = [], bMatch = [];
for (var qiShape = 0; qiShape < 4; qiShape++) {
var aOffShape = bbUnifiedSimNormShape(aOffRows[qiShape]), bDefShape = bbUnifiedSimNormShape(bDefRows[qiShape]);
var bOffShape = bbUnifiedSimNormShape(bOffRows[qiShape]), aDefShape = bbUnifiedSimNormShape(aDefRows[qiShape]);
var wq = Number(qMeta.learnedOffenseWeights && qMeta.learnedOffenseWeights[qiShape]);
if (!Number.isFinite(wq)) wq = .5;
wq = bbUnifiedSimClamp(wq, .3, .7);
if (!aOffShape || !bDefShape || !bOffShape || !aDefShape) {
aMatch = [];
bMatch = [];
break;
}
aMatch.push(wq * aOffShape[qiShape] + (1 - wq) * bDefShape[qiShape]);
bMatch.push(wq * bOffShape[qiShape] + (1 - wq) * aDefShape[qiShape]);
}
if (aMatch.length === 4 && bMatch.length === 4) {
aShape = bbUnifiedSimNormShape(aMatch);
bShape = bbUnifiedSimNormShape(bMatch);
quarterEnabled = !!(aShape && bShape);
}
}
