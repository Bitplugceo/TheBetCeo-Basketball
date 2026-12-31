/* PART of index.html. */
const id = m._id ?? m.id ?? m.eventId ?? m.matchId;
if (id == null || String(id).trim() === "") return null;
return {
id: String(id),
srMatchId: String(id),
utid: eventUtid,
seasonId: seasonId,
date: Number.isFinite(uts) ? new Date(uts * 1e3).toISOString() : m.date || m.startTime || m.start_time || "",
status: played ? "result" : "not-completed",
isStarted: played ? 1 : 0,
isEnded: played ? 1 : 0,
overtime: _statusOvertime || _resultOvertime || _periodOvertime,
venueId: _venueMeta.venueId || null,
venue: _venueMeta.venueName || null,
venueName: _venueMeta.venueName || null,
venueCity: _venueMeta.venueCity || null,
venueCountry: _venueMeta.venueCountry || null,
neutralSite: _venueMeta.neutralSite,
home: {
code: String(m.teams.home.uid || m.teams.home._id || m.teams.home.id || ""),
name: m.teams.home.mediumname || m.teams.home.name || "Home",
shortName: m.teams.home.name || "",
score: played ? Number(homeScore) : null,
quarters: _homePeriods,
regPeriods: _regP === 2 ? 2 : undefined
},
away: {
code: String(m.teams.away.uid || m.teams.away._id || m.teams.away.id || ""),
name: m.teams.away.mediumname || m.teams.away.name || "Away",
shortName: m.teams.away.name || "",
score: played ? Number(awayScore) : null,
quarters: _awayPeriods,
regPeriods: _regP === 2 ? 2 : undefined
}
};
}
/* END LOCKED INPUT */
/* LOCKED INPUT srSeasonIds: owner order, do not change. */
async function srSeasonIds(league) {
const key = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league || "") : String(league || "").toLowerCase().trim();
const spec = SR_LEAGUES[key];
if (!spec) return [];
/* Design: Sportradar has no address that lists a league's seasons, so none is asked; the seasons in the list are used. */
return spec.sids.slice();
}
/* END LOCKED INPUT */
