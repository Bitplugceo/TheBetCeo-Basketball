/* PART of index.html. */
/* LOCKED INPUT bbEspnScoreboardUrl: owner order, do not change. */
function bbEspnScoreboardUrl(base, dateStr, league) {
var urlBase = String(base || "").replace(/\/$/, "");
var key = "";
try {
key = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league || "") : String(league || "").toLowerCase();
} catch (_e) {
key = String(league || "").toLowerCase();
}
var isNcaaMen = key === "ncaa" || /\/mens-college-basketball(?:\/|$)/i.test(urlBase);
var qs = [];
if (dateStr) qs.push("dates=" + encodeURIComponent(String(dateStr)));
if (isNcaaMen || key === "ncaaw" || /\/womens-college-basketball(?:\/|$)/i.test(urlBase)) qs.push("groups=50");
qs.push("limit=500");
return urlBase + "/scoreboard?" + qs.join("&");
}
/* END LOCKED INPUT */
/* LOCKED INPUT loadFixturesESPN: owner order, do not change. */
async function loadFixturesESPN(league, offset, myToken, absoluteDateKey) {
const sel = document.getElementById("fixtureSelect");
const leagueSlug = getEspnLeagueSlug(league);
if (!leagueSlug) {
if (myToken !== _fixtureLoadToken) return;
engineDebug("loadFixturesESPN: no ESPN slug for league", {
league: league
});
return;
}
const base = "https://site.api.espn.com/apis/site/v2/sports/basketball/" + leagueSlug;
const targetLocalKey = absoluteDateKey || getLocalDateKey(offset);
const queryDates = [ bbShiftDateKey(targetLocalKey, -1), targetLocalKey, bbShiftDateKey(targetLocalKey, 1) ].filter(Boolean);
try {
if (myToken !== _fixtureLoadToken) return;
const payloadResults = await Promise.allSettled(queryDates.map(dateStr => {
const cacheKey = "fixtures:" + league + ":" + dateStr;
if (_fixtureCache.has(cacheKey)) return _fixtureCache.get(cacheKey);
const p = proxyFetch(bbEspnScoreboardUrl(base, dateStr, league)).catch(err => {
_fixtureCache.delete(cacheKey);
if (String(err?.message || "").includes("HTTP 400")) return {
events: []
};
throw err;
});
cacheSet(_fixtureCache, cacheKey, p);
return p;
}));
const payloads = payloadResults.filter(r => r.status === "fulfilled").map(r => r.value);
if (!payloads.length) throw new Error("All fixture feeds failed");
const _targetDayFailed = payloadResults.length > 1 && payloadResults[1] && payloadResults[1].status === "rejected";
if (myToken !== _fixtureLoadToken) return;
const seen = new Set;
const merged = [];
payloads.forEach(data => {
const _lgST = data?.leagues?.[0]?.season?.type?.type;
(data?.events || []).forEach(ev => {
if (!ev?.id || seen.has(ev.id)) return;
seen.add(ev.id);
if (_lgST != null && ev.__bbLeagueSeasonType == null) {
try {
ev.__bbLeagueSeasonType = _lgST;
} catch (_eLs) {}
}
merged.push(ev);
});
});
const _isMainLeague = typeof isUsEspnLeague === "function" ? isUsEspnLeague(league) : [ "nba", "wnba", "wnba_pre", "ncaa", "ncaaw", "nba_gl", "nba_summer" ].includes(league);
if (!merged.length && !_isMainLeague) {
try {
const _fbData = await proxyFetch(bbEspnScoreboardUrl(base, "", league)).catch(() => null);
if (_fbData?.events) {
_fbData.events.forEach(ev => {
if (!ev?.id || seen.has(ev.id)) return;
seen.add(ev.id);
merged.push(ev);
});
}
} catch (_fbErr) {
engineDebug("event merge fallback failed", {
error: _fbErr?.message || String(_fbErr)
});
}
}
const events = merged.filter(ev => {
const comp = ev?.competitions?.[0];
if (!comp || (comp.competitors || []).length < 2) return false;
const eventTime = new Date(ev.date);
if (isNaN(eventTime.getTime()) || eventTime.getTime() <= Date.now()) return false;
if (getLocalDateKeyFromISO(ev.date) !== targetLocalKey) return false;
{
const _normalizedSeasonLeague = normalizeLeagueKey(league);
const _st = Number(ev?.season?.type ?? ev?.__bbLeagueSeasonType);
if (Number.isFinite(_st)) {
if ((_normalizedSeasonLeague === "usa_nba_preseason" || _normalizedSeasonLeague === "wnba_pre") && _st !== 1) return false;
if ((_normalizedSeasonLeague === "nba" || _normalizedSeasonLeague === "wnba") && _st === 1) return false;
}
}
const state = String(comp?.status?.type?.state || "").toLowerCase();
const statusName = String(comp?.status?.type?.name || "").toUpperCase();
const isPreGame = state === "pre" || statusName === "STATUS_SCHEDULED" || statusName === "STATUS_PRE";
return isPreGame;
