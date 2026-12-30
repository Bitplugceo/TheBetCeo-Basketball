/* PART of index.html. Inside fetchESPNCore, piece 2 of 3. */
AppState.injuries.A = injALive || Object.assign(defaultInjuryMeta(), {
fetchFailed: true,
highUncertainty: true,
minutesUnknownDTD: true,
availabilityStatus: "UNAVAILABLE"
});
AppState.injuries.B = injBLive || Object.assign(defaultInjuryMeta(), {
fetchFailed: true,
highUncertainty: true,
minutesUnknownDTD: true,
availabilityStatus: "UNAVAILABLE"
});
AppState.context.data = {
league: league,
fixtureMeta: {
eventId: String(selectedFixture?.value || window.__autoFetchEventMeta?.eventId || ""),
homeTeam: String(selectedFixture?.dataset?.home || teamAName),
awayTeam: String(selectedFixture?.dataset?.away || teamBName),
competitionId: window.__bbResolvedCompetitionId || selectedFixture?.dataset?.competitionId || window.__autoFetchEventMeta?.competitionId || null,
competitionName: window.__bbResolvedCompetitionId ? "NCAA division-verified fixture" : selectedFixture?.dataset?.competitionName || window.__autoFetchEventMeta?.competitionName || null,
seasonId: selectedFixture?.dataset?.seasonId || window.__autoFetchEventMeta?.seasonId || null,
seasonType: selectedFixture?.dataset?.seasonType || window.__autoFetchEventMeta?.seasonType || null,
tournamentId: selectedFixture?.dataset?.tournamentId || window.__autoFetchEventMeta?.tournamentId || null,
/* Design: Home advantage applies when the provider confirms the venue; an unknown venue counts as neutral. */
venueId: selectedFixture?.dataset?.venueId || null,
venueName: selectedFixture?.dataset?.venueName || selectedFixture?.dataset?.venue || null,
neutralSite: selectedFixture?.dataset?.neutralSite === "true" ? true : selectedFixture?.dataset?.neutralSite === "false" ? false : null
},
eventDate: String(selectedFixture?.dataset?.eventDate || ""),
A: {
inputIntegrity: aStats?.inputIntegrity || null,
overall: aStats ? {
...aStats,
ftScored5: aStats.scored5 || aStats.scored || [],
ftAllowed5: aStats.allowed5 || aStats.allowed || [],
ftScoredDates5: aStats.scoredDates5 || aStats.scoredDates || [],
ftAllowedDates5: aStats.allowedDates5 || aStats.allowedDates || [],
eventIds5: aStats.eventIds5 || aStats.eventIds || [],
gameRows5: aStats.overallGameRows5 || aStats.overallGameRows || [],
h1Scored5: aStats.h1Scored5 || aStats.h1Scored || [],
h1Allowed5: aStats.h1Allowed5 || aStats.h1Allowed || [],
h1ScoredDates5: aStats.h1ScoredDates5 || aStats.h1ScoredDates || [],
h1AllowedDates5: aStats.h1AllowedDates5 || aStats.h1AllowedDates || []
} : null,
ortg5: aStats?.ortg5 || [],
drtg5: aStats?.drtg5 || [],
pace5: aStats?.pace5 || [],
ortg5_h1: aStats?.ortg5_h1 || [],
drtg5_h1: aStats?.drtg5_h1 || [],
pace5_h1: aStats?.pace5_h1 || [],
lastGameDate: aStats?.lastGameDate || "",
restDays: (() => {
const lastMs = Date.parse(aStats?.lastGameDate || "");
const _autoRd = window.__autoFetchEventMeta?.eventDate || "";
const eventMs = Date.parse(String(selectedFixture?.dataset?.eventDate || (Date.parse(_autoRd) > Date.now() - 108e5 ? _autoRd : "")));
if (!bbStrictFinite(lastMs) || !bbStrictFinite(eventMs)) return null;
const rawDays = Math.max(0, Math.round((eventMs - lastMs) / 864e5) - 1);
return rawDays <= 14 ? rawDays : null;
})()
},
B: {
inputIntegrity: bStats?.inputIntegrity || null,
overall: bStats ? {
...bStats,
ftScored5: bStats.scored5 || bStats.scored || [],
ftAllowed5: bStats.allowed5 || bStats.allowed || [],
ftScoredDates5: bStats.scoredDates5 || bStats.scoredDates || [],
ftAllowedDates5: bStats.allowedDates5 || bStats.allowedDates || [],
eventIds5: bStats.eventIds5 || bStats.eventIds || [],
gameRows5: bStats.overallGameRows5 || bStats.overallGameRows || [],
h1Scored5: bStats.h1Scored5 || bStats.h1Scored || [],
h1Allowed5: bStats.h1Allowed5 || bStats.h1Allowed || [],
h1ScoredDates5: bStats.h1ScoredDates5 || bStats.h1ScoredDates || [],
h1AllowedDates5: bStats.h1AllowedDates5 || bStats.h1AllowedDates || []
} : null,
ortg5: bStats?.ortg5 || [],
drtg5: bStats?.drtg5 || [],
pace5: bStats?.pace5 || [],
ortg5_h1: bStats?.ortg5_h1 || [],
drtg5_h1: bStats?.drtg5_h1 || [],
pace5_h1: bStats?.pace5_h1 || [],
lastGameDate: bStats?.lastGameDate || "",
restDays: (() => {
const lastMs = Date.parse(bStats?.lastGameDate || "");
const _autoRd = window.__autoFetchEventMeta?.eventDate || "";
const eventMs = Date.parse(String(selectedFixture?.dataset?.eventDate || (Date.parse(_autoRd) > Date.now() - 108e5 ? _autoRd : "")));
if (!bbStrictFinite(lastMs) || !bbStrictFinite(eventMs)) return null;
const rawDays = Math.max(0, Math.round((eventMs - lastMs) / 864e5) - 1);
return rawDays <= 14 ? rawDays : null;
})()
},
h2hGames: Array.isArray(h2hGames) ? h2hGames.slice(0, 20) : [],
h2hIncomplete: _espnH2hIncomplete,
competition: {
seasonType: bbCoerceSeasonType(window.__bbResolvedSeasonType)
}
};
