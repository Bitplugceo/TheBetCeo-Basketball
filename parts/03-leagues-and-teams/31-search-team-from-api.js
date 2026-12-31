/* PART of index.html. */
/* LOCKED INPUT bbLiveFetchEspnEvents: owner order, do not change. */
async function bbLiveFetchEspnEvents(base, league, eventIds, signal) {
const found = new Map;
const urls = bbLiveEspnDateKeys(league, eventIds).map(k => bbEspnScoreboardUrl(base, k, league));
const boards = await Promise.all(urls.map(u => bbLiveFetchJson(u, signal, 8e3).catch(() => null)));
boards.forEach(data => {
(data && data.events || []).forEach(ev => {
const id = String(ev && ev.id || "");
if (id && eventIds.has(id) && !found.has(id)) found.set(id, ev);
});
});
const missing = [ ...eventIds ].filter(id => /^\d+$/.test(String(id)) && !found.has(String(id)));
await Promise.all(missing.map(async id => {
const d = await bbLiveFetchJson(base + "/summary?event=" + encodeURIComponent(id), signal, 8e3).catch(() => null);
const comp = d && d.header && d.header.competitions && d.header.competitions[0];
if (comp && comp.status) found.set(String(id), {
id: String(id),
competitions: [ comp ]
});
}));
return [ ...found.values() ];
}
/* END LOCKED INPUT */
function getTrackedLeagueApiBase(league) {
const l = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league || "") : String(league || "").toLowerCase().trim();
if (l === "euroleague" || l === "eurocup") return "";
if (l === "korea_kbl") return "";
const slug = getEspnLeagueSlug(l);
return slug ? "https://site.api.espn.com/apis/site/v2/sports/basketball/" + slug : "";
}
function getLeagueBase(league) {
const slug = getEspnLeagueSlug(league);
if (!slug) return "";
return "https://site.api.espn.com/apis/site/v2/sports/basketball/" + slug;
}
/* LOCKED INPUT bbTmFetchCompetition: owner order, do not change. */
async function bbTmFetchCompetition(league, eventId) {
if (typeof isIncrowdEuroAutoFetchLeague === "function" && isIncrowdEuroAutoFetchLeague(league)) {
return typeof fetchIncrowdEuroCompetitionForEvent === "function" ? await fetchIncrowdEuroCompetitionForEvent(league, eventId) : null;
}
if (typeof isKblAutoFetchLeague === "function" && isKblAutoFetchLeague(league)) {
return typeof fetchKblCompetitionForEvent === "function" ? await fetchKblCompetitionForEvent(league, eventId) : null;
}
if (typeof isSportradarAutoFetchLeague === "function" && isSportradarAutoFetchLeague(league)) {
return typeof fetchSportradarCompetitionForEvent === "function" ? await fetchSportradarCompetitionForEvent(league, eventId) : null;
}
const base = typeof getTrackedLeagueApiBase === "function" ? getTrackedLeagueApiBase(league) : "";
if (!base || typeof proxyFetch !== "function") return null;
if (!/^\d+$/.test(String(eventId || ""))) return null;
const data = await proxyFetch(base + "/summary?event=" + encodeURIComponent(eventId), 6e3).catch(() => null);
return data && data.header && data.header.competitions && data.header.competitions[0] || null;
}
/* END LOCKED INPUT */
