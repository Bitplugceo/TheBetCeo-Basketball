/* PART of index.html. */
function isGameOnOrAfter2022(dateLike) {
const ts = typeof bbParseEventTimeMs === "function" ? bbParseEventTimeMs(dateLike) : NaN;
return Number.isFinite(ts) && ts >= BB_GAME_HISTORY_MIN_TS;
}
function bbSchedWhy(ids) {
var d = window.__bbSchedDiag || {}, parts = [];
ids.forEach(function(id) {
var x = d[String(id)];
if (!x) return;
if (x.requests > 0 && x.failed === x.requests) parts.push("team " + id + ": all " + x.requests + " schedule request(s) failed (" + x.firstError + ")"); else if (x.failed > 0) parts.push("team " + id + ": " + x.failed + " of " + x.requests + " schedule request(s) failed (" + x.firstError + ")"); else if (x.eventsSeen === 0) parts.push("team " + id + ": ESPN returned an empty schedule"); else if (x.notFinal === x.eventsSeen) parts.push("team " + id + ": " + x.notFinal + " game(s) listed, none finished yet"); else parts.push("team " + id + ": " + x.eventsSeen + " game(s) listed, " + x.notFinal + " not finished");
});
return parts.length ? " (" + parts.join("; ") + ")" : "";
}
function bbSelectNcaaSeasonPool(events, leagueKey, seasonType) {
const lk = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(leagueKey) : String(leagueKey || "").trim().toLowerCase();
if (lk !== "ncaa" && lk !== "ncaaw") return {
events: events,
preferredCount: events.length,
fallbackCount: 0,
excludedPreseason: 0
};
const scope = typeof bbCoerceSeasonType === "function" ? bbCoerceSeasonType(seasonType) : seasonType == null ? null : Number(seasonType);
const compatible = (Array.isArray(events) ? events : []).filter(g => {
const st = typeof bbCoerceSeasonType === "function" ? bbCoerceSeasonType(g && g.seasonType) : Number(g && g.seasonType);
return st === 2 || st === 3;
});
const excludedPreseason = (Array.isArray(events) ? events : []).filter(g => {
const st = typeof bbCoerceSeasonType === "function" ? bbCoerceSeasonType(g && g.seasonType) : Number(g && g.seasonType);
return st === 1;
}).length;
if (scope === 1) return {
events: [],
preferredCount: 0,
fallbackCount: 0,
excludedPreseason: excludedPreseason
};
if (scope !== 2 && scope !== 3) return {
events: compatible,
preferredCount: compatible.length,
fallbackCount: 0,
excludedPreseason: excludedPreseason
};
const preferred = compatible.filter(g => (typeof bbCoerceSeasonType === "function" ? bbCoerceSeasonType(g.seasonType) : Number(g.seasonType)) === scope);
const fallback = compatible.filter(g => (typeof bbCoerceSeasonType === "function" ? bbCoerceSeasonType(g.seasonType) : Number(g.seasonType)) !== scope);
return {
events: preferred.concat(fallback),
preferredCount: preferred.length,
fallbackCount: fallback.length,
excludedPreseason: excludedPreseason
};
}
