/* PART of index.html. */
function isIncrowdEuroAutoFetchLeague(league) {
return bbResolveHistoryProvider(league).provider === "incrowd";
}
function isKblAutoFetchLeague(league) {
return bbResolveHistoryProvider(league).provider === "kbl";
}
function isAutoFetchLeague(league) {
return bbResolveHistoryProvider(league).provider !== "none";
}
const US_ESPN_LEAGUES = [ "nba", "usa_nba_preseason", "wnba", "wnba_pre", "ncaa", "ncaaw", "nba_gl", "nba_summer" ];
function isUsEspnLeague(league) {
return US_ESPN_LEAGUES.indexOf(typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league || "") : String(league || "").toLowerCase().trim()) >= 0;
}
const VOL_CACHE_KEY = "engineVolCache_v1";
const VOL_CACHE_MIN_SAMPLES = 25;
const VOL_CACHE_MAX_SAMPLES = 2e3;
const VOL_CACHE_MAX_SEEN_IDS = 3e3;
const VOL_CACHE_SEEN_HASH_VERSION = 1;
const VOL_CACHE_MAX_LEAGUES = 50;
const VOL_CACHE_MIN_LIMIT = 6;
const VOL_CACHE_MAX_LIMIT = 30;
function bbHistoricalCutoffActive() {
try {
const ctx = typeof AppState !== "undefined" ? AppState.context?.data : null;
const ms = bbResolvePredictionCutoffMs(null, ctx);
return Number.isFinite(ms) && ms < Date.now();
} catch (_e) {
return true;
}
}
/* the league's average and spread from the server's file, the same on every device, or null when that file does not know the league */
function bbSharedLeagueBase(lk) {
try {
return window.bbTeamRatings && window.bbTeamRatings.base ? window.bbTeamRatings.base(lk) : null;
} catch (_e) {
return null;
}
}
function getLeagueVolLimit(league) {
const lk = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league) : String(league || "").toLowerCase().trim();
if (bbStrictFinite(LEAGUE_VOL_LIMITS[lk])) return Number(LEAGUE_VOL_LIMITS[lk]);
/* Design: every device takes the same spread; what this device has loaded itself counts only for a league the server's file does not know. */
const _past = bbHistoricalCutoffActive(), _shared = _past ? null : bbSharedLeagueBase(lk);
const learned = _past ? null : _shared ? _shared.sd > 0 ? { stdev: _shared.sd } : null : getLearnedLeagueStats(lk);
if (learned && bbStrictFinite(learned.stdev) && Number(learned.stdev) >= 0) {
return clampNumber(Number(learned.stdev) * BB_TOTAL_SD_FACTOR, VOL_CACHE_MIN_LIMIT, VOL_CACHE_MAX_LIMIT);
}
const eb = LEAGUE_BASES[lk] || LEAGUE_BASES.unknown;
const scaled = LEAGUE_VOL_LIMITS.default * (eb / LEAGUE_BASES.unknown);
return clampNumber(scaled, VOL_CACHE_MIN_LIMIT, VOL_CACHE_MAX_LIMIT);
}
function safeLocalStorageJSON(key, fallback) {
const fb = fallback === undefined ? null : fallback;
try {
const raw = localStorage.getItem(key);
if (raw == null || raw === "" || raw === "undefined" || raw === "null") return fb;
const parsed = JSON.parse(raw);
if (parsed === undefined) return fb;
return parsed;
} catch (e) {
return fb; /* the damaged entry stays where it is */
}
}
function loadVolCache() {
try {
const parsed = safeLocalStorageJSON(VOL_CACHE_KEY, {});
return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
} catch (e) {
engineDebug("loadVolCache failed: " + (e?.message || String(e)), {
error: e && (e.message || String(e))
});
return {};
}
}
function saveVolCache(cache) {
try {
if (!cache || typeof cache !== "object") return;
localStorage.setItem(VOL_CACHE_KEY, JSON.stringify(cache));
} catch (e) {
engineDebug("saveVolCache failed", {
error: e && (e.message || String(e))
});
}
}
function updateLeagueVolCache(league, values, sampleIds, teamId = null) {
const key = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league) : String(league || "").toLowerCase().trim();
if (!key) return;
if (!Array.isArray(values) || !Array.isArray(sampleIds)) return;
if (values.length !== sampleIds.length) return;
if (teamId == null || String(teamId).trim() === "") {
engineDebug("updateLeagueVolCache skipped a score without a team identity", {
league: key
});
return;
}
const samples = [];
for (let i = 0; i < values.length; i++) {
const value = Number(values[i]);
const rawId = sampleIds[i];
if (!bbStrictFinite(value) || value <= 0 || rawId == null || String(rawId).trim() === "") continue;
const _volTeam = String(teamId).trim();
samples.push({
value: value,
id: _volTeam + "|" + String(rawId),
teamKey: bbCyrb53(_volTeam).toString(36)
});
}
if (!samples.length) return;
const cache = loadVolCache();
const entry = cache[key] || {
n: 0,
mean: 0,
m2: 0,
seenOrder: [],
seenHashVersion: VOL_CACHE_SEEN_HASH_VERSION
};
if (!entry.teamStats || typeof entry.teamStats !== "object" || Array.isArray(entry.teamStats)) entry.teamStats = {};
const sound = r => { if (![ r.n, r.mean, r.m2 ].every(Number.isFinite) || r.n < 0 || r.m2 < 0) { r.n = 0; r.mean = 0; r.m2 = 0; } };
sound(entry);
if (!Array.isArray(entry.seenOrder)) entry.seenOrder = entry.seen && typeof entry.seen === "object" ? Object.keys(entry.seen) : [];
delete entry.seen;
const mustHashExistingIds = entry.seenHashVersion !== VOL_CACHE_SEEN_HASH_VERSION;
const normalizedOrder = [];
const normalizedSet = new Set;
for (const rawSeenId of entry.seenOrder) {
if (rawSeenId == null || String(rawSeenId).trim() === "") continue;
const seenId = mustHashExistingIds ? bbCyrb53(String(rawSeenId)).toString(36) : String(rawSeenId);
if (normalizedSet.has(seenId)) continue;
normalizedSet.add(seenId);
normalizedOrder.push(seenId);
}
entry.seenOrder = normalizedOrder.slice(-VOL_CACHE_MAX_SEEN_IDS);
entry.seenHashVersion = VOL_CACHE_SEEN_HASH_VERSION;
const seenSet = new Set(entry.seenOrder);
samples.forEach(({value: value, id: id, teamKey: teamKey}) => {
const sid = bbCyrb53(String(id)).toString(36);
if (seenSet.has(sid)) return;
seenSet.add(sid);
entry.seenOrder.push(sid);
const team = entry.teamStats[teamKey] || (entry.teamStats[teamKey] = {
n: 0,
mean: 0,
m2: 0,
updatedAt: null
});
sound(team);
if (team.n < VOL_CACHE_MAX_SAMPLES) {
team.n += 1;
const td = value - team.mean;
team.mean += td / team.n;
team.m2 += td * (value - team.mean);
} else {
const alphaTeam = 1 / VOL_CACHE_MAX_SAMPLES;
const td = value - team.mean;
team.mean += alphaTeam * td;
const teamVariance = team.n > 1 ? team.m2 / (team.n - 1) : 0;
const nextTeamVariance = (1 - alphaTeam) * (teamVariance + alphaTeam * td * td);
team.m2 = nextTeamVariance * (VOL_CACHE_MAX_SAMPLES - 1);
}
team.updatedAt = (new Date).toISOString();
if (Object.keys(entry.teamStats).length > 300) {
const oldestTeam = Object.keys(entry.teamStats).sort((a, b) => Date.parse(entry.teamStats[a]?.updatedAt || "") - Date.parse(entry.teamStats[b]?.updatedAt || ""))[0];
if (oldestTeam && oldestTeam !== teamKey) delete entry.teamStats[oldestTeam];
}
if (entry.n >= VOL_CACHE_MAX_SAMPLES) {
const alpha = 1 / VOL_CACHE_MAX_SAMPLES;
const d = value - entry.mean;
entry.mean += alpha * d;
const variance = entry.n > 1 ? entry.m2 / (entry.n - 1) : 0;
const nextVar = (1 - alpha) * (variance + alpha * d * d);
entry.m2 = nextVar * (VOL_CACHE_MAX_SAMPLES - 1);
return;
}
entry.n += 1;
const delta = value - entry.mean;
entry.mean += delta / entry.n;
const delta2 = value - entry.mean;
entry.m2 += delta * delta2;
});
if (entry.seenOrder.length > VOL_CACHE_MAX_SEEN_IDS) {
entry.seenOrder = entry.seenOrder.slice(-VOL_CACHE_MAX_SEEN_IDS);
}
entry.updatedAt = (new Date).toISOString();
cache[key] = entry;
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
function bbLeagueTeamScoreBase(league, fallback, period) {
try {
var per = period === "h1" || period === "h2" ? period : "ft";
var lk = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league) : String(league || "").toLowerCase().trim();
var cut = typeof bbResolvePredictionCutoffMs === "function" ? bbResolvePredictionCutoffMs(null, typeof AppState !== "undefined" ? AppState.context?.data : null) : NaN;
var upTo = Number.isFinite(cut) && cut < Date.now() ? cut : Date.now(), ck = lk + "|" + per + "|" + (upTo === cut ? cut : "now");
/* Design: every device takes the same average; this device's own games count only for a league the server's file does not know, and for a look back. */
var shared = upTo === cut ? null : bbSharedLeagueBase(lk);
if (shared) return shared[per] > 0 ? shared[per] : fallback;
/* Design: a prediction worked out again from its saved inputs takes the averages this league had then, not those of the games on this device. */
var kept = upTo === cut ? null : bbKeptLeagueNumbers(lk);
if (kept) return kept[per] > 0 ? kept[per] : fallback;
var hit = _bbTeamBaseCache[ck];
if (hit && Date.now() - hit.at < 30 * 6e4) return bbStrictFinite(hit.v) ? hit.v : fallback;
var st = typeof bbQxStoreLoad === "function" ? bbQxStoreLoad() : null, sum = 0, n = 0, since = upTo - 150 * 864e5;
if (st && st.games) Object.keys(st.games).forEach(function(k) {
var g = st.games[k];
if (!g) return;
var gl = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(g.utn || g.ut || "") : String(g.utn || g.ut || "").toLowerCase();
if (gl !== lk) return;
var t = Number(g.t), ms = t > 0 && t < 1e11 ? t * 1e3 : t;
if (!(ms >= since) || !(ms < upTo)) return;
var reg = typeof bbQxRegOnlyRecord === "function" ? bbQxRegOnlyRecord(g, lk) : null;
if (!reg || !(Number(reg.hr) > 0) || !(Number(reg.ar) > 0)) return;
var half = Number(reg.rp) === 2 ? 1 : 2, hp = reg.hp || [], ap = reg.ap || [];
var part = function(arr, from, to) { var t = 0; for (var i = from; i < to; i++) t += Number(arr[i]) || 0; return t; };
if (per === "ft") { sum += Number(reg.hr) + Number(reg.ar); n += 2; return; }
if (hp.length < half * 2 || ap.length < half * 2) return;
sum += per === "h1" ? part(hp, 0, half) + part(ap, 0, half) : part(hp, half, half * 2) + part(ap, half, half * 2);
n += 2;
});
var v = n >= 80 ? sum / n : NaN;
_bbTeamBaseCache[ck] = { at: Date.now(), v: v, n: n / 2 };
return bbStrictFinite(v) ? v : fallback;
} catch (_e) {
return fallback;
}
}
