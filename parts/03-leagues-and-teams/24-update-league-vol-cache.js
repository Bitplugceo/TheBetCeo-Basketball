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
