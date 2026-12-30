/* PART of index.html. */
function bbVerifiedLeagueParam(paramKey, league) {
try {
const _ro = window.__bbTunerReplayOverrides;
if (_ro && Object.prototype.hasOwnProperty.call(_ro, paramKey) && bbStrictFinite(_ro[paramKey]) && Number(_ro[paramKey]) > 0) return Number(_ro[paramKey]);
} catch (_e) {}
try {
const lk = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league) : String(league || "").toLowerCase();
const e = g_tunableParamLeagueOverrides && g_tunableParamLeagueOverrides[lk] && g_tunableParamLeagueOverrides[lk][paramKey];
if (e && e.lastVerifiedAt && bbStrictFinite(e.value) && Number(e.value) > 0) return Number(e.value);
} catch (_e) {}
return NaN;
}
function bbProtectedEdgeFloor(league, bucket) {
const P = BB_PROTECTED_EDGE_POLICY;
const lk = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league || "default") : String(league || "default").toLowerCase();
const row = LEAGUE_EDGE_POINT_THRESHOLDS[lk];
const own = Number(row && row[bucket]);
if (Number.isFinite(own) && own > 0) return own;
const d = Number((LEAGUE_EDGE_POINT_THRESHOLDS.default || {})[bucket]);
if (Number.isFinite(d) && d > 0) return d;
const fallback = Number(P.registryFallback[bucket]);
return Number.isFinite(fallback) && fallback > 0 ? fallback : NaN;
}
const _bbObservedLeagueMarginThresholdCache = new Map;
function bbObservedLeagueMarginThreshold(league) {
const wanted = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league) : String(league || "").toLowerCase().trim();
if (!wanted) return NaN;
const context = typeof AppState !== "undefined" ? AppState.context?.data || {} : {};
const cutoff = typeof bbResolvePredictionCutoffMs === "function" ? bbResolvePredictionCutoffMs(null, context) : NaN;
if (!Number.isFinite(cutoff)) return NaN;
const targetEventId = String(context?.fixtureMeta?.eventId || context?.eventId || "").trim();
const tracker = typeof AppState !== "undefined" ? AppState.tracker || {} : {};
const trackerState = tracker.state || {};
const revision = trackerState.updatedAt || tracker.updatedAt || trackerState.revision || tracker.revision || [ Array.isArray(trackerState.activePicks) ? trackerState.activePicks.length : 0, Array.isArray(trackerState.archivedPicks) ? trackerState.archivedPicks.length : 0 ].join(":");
const cacheKey = [ wanted, String(revision), String(cutoff), targetEventId ].join("|");
if (_bbObservedLeagueMarginThresholdCache.has(cacheKey)) return _bbObservedLeagueMarginThresholdCache.get(cacheKey);
let picks = [];
try {
picks = typeof getAllTrackedPicksForReport === "function" ? getAllTrackedPicksForReport() : [];
} catch (_e) {
picks = [];
}
const games = new Map;
(Array.isArray(picks) ? picks : []).forEach(p => {
if (!p || (typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(p.league) : String(p.league || "").toLowerCase().trim()) !== wanted) return;
if (!p.gameScore || !bbStrictFinite(p.gameScore.a) || !bbStrictFinite(p.gameScore.b)) return;
const event = String(p.eventId || p.gameId || p.fixtureId || p.snapshot?.fixtureMeta?.eventId || p.fixtureMeta?.eventId || "").trim();
if (!event || event === targetEventId || games.has(event)) return;
const createdMs = typeof bbParseEventTimeMs === "function" ? bbParseEventTimeMs(p.createdAt || p.predictedAt || p.timestamp) : Date.parse(p.createdAt || p.predictedAt || "");
const eventDate = p.startTimestamp || p.startTime || p.commenceTime || p.commence_time || p.snapshot?.fixtureMeta?.startTimestamp || p.snapshot?.fixtureMeta?.startTime || p.fixtureMeta?.startTimestamp || p.fixtureMeta?.startTime || p.eventDate || p.snapshot?.fixtureMeta?.eventDate || p.fixtureMeta?.eventDate;
const eventMs = typeof bbParseEventTimeMs === "function" ? bbParseEventTimeMs(eventDate) : Date.parse(eventDate || "");
if (!Number.isFinite(createdMs) || createdMs > cutoff || !Number.isFinite(eventMs) || eventMs >= cutoff) return;
const margin = Math.abs(Number(p.gameScore.a) - Number(p.gameScore.b));
if (Number.isFinite(margin)) games.set(event, margin);
});
const margins = Array.from(games.values()).sort((a, b) => a - b);
let result = NaN;
if (margins.length >= 30) {
const pos = .25 * (margins.length - 1);
const lo = Math.floor(pos), hi = Math.ceil(pos);
const q = margins[lo] + (margins[hi] - margins[lo]) * (pos - lo);
result = Math.max(3, Math.round(q * 2) / 2);
}
if (Number.isFinite(result)) _bbObservedLeagueMarginThresholdCache.set(cacheKey, result);
if (_bbObservedLeagueMarginThresholdCache.size > 100) _bbObservedLeagueMarginThresholdCache.delete(_bbObservedLeagueMarginThresholdCache.keys().next().value);
return result;
}
function _bbLeagueFtEdge(league) {
var lk = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league || "default") : String(league || "default").toLowerCase().trim();
var row = LEAGUE_EDGE_POINT_THRESHOLDS[lk] || LEAGUE_EDGE_POINT_THRESHOLDS.default || {};
var ft = Number(row.ft);
if (!(Number.isFinite(ft) && ft > 0)) ft = Number((LEAGUE_EDGE_POINT_THRESHOLDS.default || {}).ft);
return Number.isFinite(ft) && ft > 0 ? ft : 5;
}
