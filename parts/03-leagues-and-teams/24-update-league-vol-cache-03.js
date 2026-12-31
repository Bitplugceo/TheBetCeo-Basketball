/* PART of index.html. */
const cacheKeys = Object.keys(cache);
if (cacheKeys.length > VOL_CACHE_MAX_LEAGUES) {
cacheKeys.sort((a, b) => {
const ta = Date.parse(cache[a]?.updatedAt || "") || 0;
const tb = Date.parse(cache[b]?.updatedAt || "") || 0;
return tb - ta;
});
cacheKeys.slice(VOL_CACHE_MAX_LEAGUES).forEach(oldKey => {
delete cache[oldKey];
});
}
saveVolCache(cache);
}
function bbKeptLeagueNumbers(lk) {
try {
return window.bbFastRepredict && window.bbFastRepredict.own ? window.bbFastRepredict.own(lk) : null;
} catch (_e) {
return null;
}
}
function getLearnedLeagueStats(league) {
const lk = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league) : String(league || "").toLowerCase().trim();
const kept = bbKeptLeagueNumbers(lk);
if (kept) return kept.stats || null;
const cache = loadVolCache();
const entry = cache[lk];
if (!entry || !(entry.n >= VOL_CACHE_MIN_SAMPLES) || !entry.teamStats || typeof entry.teamStats !== "object") return null;
let totalN = 0, totalDf = 0, totalM2 = 0, weightedMean = 0;
Object.values(entry.teamStats).forEach(team => {
if (!team || !Number.isFinite(Number(team.n)) || Number(team.n) <= 0 || !Number.isFinite(Number(team.mean)) || !Number.isFinite(Number(team.m2))) return;
const n = Number(team.n);
totalN += n;
weightedMean += Number(team.mean) * n;
if (n > 1) {
totalDf += n - 1;
totalM2 += Math.max(0, Number(team.m2));
}
});
if (totalN < VOL_CACHE_MIN_SAMPLES || totalDf <= 0) return null;
const variance = totalM2 / totalDf;
return {
n: Math.min(totalN, Math.max(entry.n, VOL_CACHE_MIN_SAMPLES)),
mean: weightedMean / totalN,
stdev: Math.sqrt(Math.max(0, variance))
};
}
function bbFatigueShift(side, ctxRoot, league, marketKey, scale) {
var out = { shift: 0, restDays: null, applied: false };
try {
var root = ctxRoot && typeof ctxRoot === "object" ? ctxRoot : {};
var sd = root[side] || {};
var rd = bbStrictFinite(sd.restDays) ? Number(sd.restDays) : null;
out.restDays = rd;
if (rd !== 0) return out;
var p = Number(typeof getParam === "function" ? getParam("fatigueB2BPenalty", league, marketKey || "ft") : NaN);
if (!bbStrictFinite(p)) p = -2.5;
p = Math.max(-6, Math.min(0, p));
out.shift = p * (bbStrictFinite(scale) && scale > 0 ? Number(scale) : 1);
out.applied = out.shift !== 0;
} catch (_e) {}
return out;
}
var _bbTeamBaseCache = {};
