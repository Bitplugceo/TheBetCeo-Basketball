/* PART of index.html. */
function getBucketReliabilityScore(decisiveGames = 0) {
const n = Number(decisiveGames) || 0;
if (n <= 0) return 0;
if (n === 1) return 8;
if (n === 2) return 15;
if (n === 3) return 22;
if (n <= 5) return 32;
if (n <= 8) return 45;
if (n <= 12) return 58;
if (n <= 18) return 72;
if (n <= 28) return 84;
if (n <= 45) return 93;
return 100;
}
function getBucketReliabilityTier(score = 0) {
if (score >= 93) return "elite";
if (score >= 84) return "strong";
if (score >= 72) return "trusted";
if (score >= 58) return "building";
if (score >= 45) return "small";
if (score >= 22) return "tiny";
return "none";
}
function getStabilizedBucketWinRate(wins = 0, losses = 0, priorGames = 12, priorWinRate = 50) {
const w = Number(wins) || 0;
const l = Number(losses) || 0;
const decisive = w + l;
if (!decisive) return null;
const priorWins = priorGames * (priorWinRate / 100);
return Number(((w + priorWins) / (decisive + priorGames) * 100).toFixed(2));
}
function getBucketSignalStrength(wins = 0, decisive = 0) {
const w = Number(wins);
const d = Number(decisive);
if (!Number.isFinite(w) || !Number.isFinite(d) || d <= 0 || w < 0 || w > d) return null;
const stdErr = Math.sqrt(.25 * d);
return stdErr > 0 ? Number(((w - .5 * d) / stdErr).toFixed(2)) : null;
}
function getBucketSignalDirection(signalStrength = null) {
if (!bbStrictFinite(signalStrength)) return "neutral";
if (signalStrength >= 1.96) return "positive";
if (signalStrength <= -1.96) return "negative";
return "neutral";
}
function getBucketActionability(decisive = 0, signalStrength = null) {
return decisive >= 8 && bbStrictFinite(signalStrength) && Math.abs(signalStrength) >= 1.96;
}
