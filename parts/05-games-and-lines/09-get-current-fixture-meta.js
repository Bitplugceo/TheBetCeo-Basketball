/* PART of index.html. */
function bbAutoMetaOfNow() {
const m = typeof window !== "undefined" ? window.__autoFetchEventMeta : null;
if (!m) return null;
const both = (x, y, h, a) => !!x && !!y && (x === h && y === a || x === a && y === h), ids = typeof selectedTeamIds !== "undefined" && selectedTeamIds || {};
if (both(String(ids.A || ""), String(ids.B || ""), String(m.homeId || ""), String(m.awayId || ""))) return m;
const typed = id => normalizeTeamName(document.getElementById(id)?.value.trim() || "");
return both(typed("teamAName"), typed("teamBName"), normalizeTeamName(m.homeTeam || ""), normalizeTeamName(m.awayTeam || "")) ? m : null;
}
function getCurrentFixtureMeta() {
const fixtureSelect = document.getElementById("fixtureSelect");
const selectedOpt = fixtureSelect && fixtureSelect.selectedIndex >= 0 ? fixtureSelect.options[fixtureSelect.selectedIndex] : null;
const allOpts = fixtureSelect ? [ ...fixtureSelect.options ].filter(o => o && o.value) : [];
const teamAName = document.getElementById("teamAName")?.value.trim() || "";
const teamBName = document.getElementById("teamBName")?.value.trim() || "";
const normA = normalizeTeamName(teamAName), normB = normalizeTeamName(teamBName);
const matchesForward = opt => {
const byIds = String(opt?.dataset?.homeId || "") !== "" && String(opt?.dataset?.awayId || "") !== "" && String(opt.dataset.homeId) === String(selectedTeamIds.A || "") && String(opt.dataset.awayId) === String(selectedTeamIds.B || "");
const byNames = normA !== "" && normB !== "" && normalizeTeamName(opt?.dataset?.home || "") === normA && normalizeTeamName(opt?.dataset?.away || "") === normB;
return !!(byIds || byNames);
};
const matchesReversed = opt => normA !== "" && normB !== "" && normalizeTeamName(opt?.dataset?.home || "") === normB && normalizeTeamName(opt?.dataset?.away || "") === normA;
const matchedOpt = selectedOpt && selectedOpt.value && matchesForward(selectedOpt) ? selectedOpt : allOpts.find(matchesForward) || null;
const reversedOpt = !matchedOpt ? selectedOpt && selectedOpt.value && matchesReversed(selectedOpt) ? selectedOpt : allOpts.find(matchesReversed) || null : null;
const identityOpt = matchedOpt || reversedOpt;
const autoFetchMeta = !identityOpt && String(selectedTeamIds.A || "") && String(selectedTeamIds.B || "") ? bbAutoMetaOfNow() : null;
const homeAwayReversedWarning = !!reversedOpt;
if (homeAwayReversedWarning && typeof engineDebug === "function") engineDebug("Selected fixture has teams reversed relative to Team A/Team B inputs; event home/away identity retained", {
teamAName: teamAName,
teamBName: teamBName
});
const eventDateRaw = identityOpt ? identityOpt.dataset.eventTimestamp || identityOpt.dataset.startTimestamp || identityOpt.dataset.eventDate || "" : autoFetchMeta?.startTimestamp || autoFetchMeta?.timestamp || autoFetchMeta?.eventDate || "";
const eventDate = extractSourceEventTimestamp({
startTimestamp: identityOpt?.dataset?.eventTimestamp || identityOpt?.dataset?.startTimestamp || autoFetchMeta?.startTimestamp,
eventDate: eventDateRaw
}).value || null;
const metaHomeId = identityOpt ? String(identityOpt.dataset.homeId || "") : String(autoFetchMeta?.homeId || "");
const metaAwayId = identityOpt ? String(identityOpt.dataset.awayId || "") : String(autoFetchMeta?.awayId || "");
const metaHomeName = identityOpt ? String(identityOpt.dataset.home || "") : String(autoFetchMeta?.homeTeam || "");
const metaAwayName = identityOpt ? String(identityOpt.dataset.away || "") : String(autoFetchMeta?.awayTeam || "");
return {
eventId: identityOpt ? String(identityOpt.value || "") : String(autoFetchMeta?.eventId || (normA && normB ? `manual-${normA}-vs-${normB}-${(d => [ d.getFullYear(), String(d.getMonth() + 1).padStart(2, "0"), String(d.getDate()).padStart(2, "0") ].join("-"))(new Date)}` : "")),
eventDate: eventDate,
eventDateAvailable: !!eventDate,
eventDateSourceField: identityOpt ? identityOpt.dataset.eventTimestamp || identityOpt.dataset.startTimestamp ? "startTimestamp" : identityOpt.dataset.eventDate ? "eventDate" : null : autoFetchMeta?.startTimestamp ? "startTimestamp" : autoFetchMeta?.timestamp ? "timestamp" : autoFetchMeta?.eventDate ? "eventDate" : null,
homeTeam: metaHomeName || "",
awayTeam: metaAwayName || "",
homeId: metaHomeId || "",
awayId: metaAwayId || "",
homeAwayReversedWarning: homeAwayReversedWarning,
seasonType: bbCoerceSeasonType(identityOpt ? identityOpt.dataset.seasonType : autoFetchMeta?.seasonType),
venueId: identityOpt ? identityOpt.dataset.venueId || identityOpt.dataset.venueID || null : autoFetchMeta?.venueId || autoFetchMeta?.venueID || null,
venue: identityOpt ? identityOpt.dataset.venue || identityOpt.dataset.venueName || null : autoFetchMeta?.venue || autoFetchMeta?.venueName || null,
venueName: identityOpt ? identityOpt.dataset.venueName || identityOpt.dataset.venue || null : autoFetchMeta?.venueName || autoFetchMeta?.venue || null,
venueCity: identityOpt ? identityOpt.dataset.venueCity || null : autoFetchMeta?.venueCity || null,
venueState: identityOpt ? identityOpt.dataset.venueState || null : autoFetchMeta?.venueState || null,
venueCountry: identityOpt ? identityOpt.dataset.venueCountry || null : autoFetchMeta?.venueCountry || null,
neutralSite: function() {
const v = identityOpt ? identityOpt.dataset.neutralSite : autoFetchMeta?.neutralSite;
return v === true || String(v).toLowerCase() === "true" ? true : v === false || String(v).toLowerCase() === "false" ? false : null;
}(),
neutral: function() {
const v = identityOpt ? identityOpt.dataset.neutral : autoFetchMeta?.neutral;
return v === true || String(v).toLowerCase() === "true" ? true : v === false || String(v).toLowerCase() === "false" ? false : null;
}(),
competitionId: identityOpt ? identityOpt.dataset.competitionId || null : autoFetchMeta?.competitionId || null,
competitionName: identityOpt ? identityOpt.dataset.competitionName || null : autoFetchMeta?.competitionName || null,
seasonId: identityOpt ? identityOpt.dataset.seasonId || null : autoFetchMeta?.seasonId || null,
tournamentId: identityOpt ? identityOpt.dataset.tournamentId || null : autoFetchMeta?.tournamentId || null,
sourceProvider: identityOpt ? identityOpt.dataset.sourceProvider || identityOpt.dataset.source || "" : String(autoFetchMeta?.sourceProvider || autoFetchMeta?.source || ""),
srEventId: identityOpt ? [ identityOpt.dataset.srMatchId, identityOpt.dataset.sbEventId, identityOpt.dataset.sportyEventId ].find(v => /^sr:match:\d{4,12}$/.test(String(v || ""))) || "" : "",
sportyEventId: identityOpt ? identityOpt.dataset.sportyEventId || "" : String(autoFetchMeta?.sportyEventId || ""),
sportyTournamentId: identityOpt ? identityOpt.dataset.sportyTournamentId || "" : String(autoFetchMeta?.sportyTournamentId || ""),
sportyTournamentName: identityOpt ? identityOpt.dataset.sportyTournamentName || "" : String(autoFetchMeta?.sportyTournamentName || "")
};
}
