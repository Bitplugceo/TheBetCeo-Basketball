/* PART of index.html. */
_fillSide("b", bStats, teamBName);
g_fetchMeta.A = {
ft: {
source: "korea_kbl"
},
h1: {
source: "korea_kbl"
}
};
g_fetchMeta.B = {
ft: {
source: "korea_kbl"
},
h1: {
source: "korea_kbl"
}
};
setStatusHTML('<span class="spinner"></span>Scanning KBL H2H...', "loading");
try {
window.__bbAutoH2H = null;
} catch (_rstH2) {}
let h2hGames = [];
try {
h2hGames = buildKblH2H(teamAId, teamBId, allGames, league);
} catch (e) {
logDebug("KBL H2H failed", e);
}
{
const _h2hRes = bbApplyAutoH2HToBoxes(h2hGames, teamAId, {
isTeamA: id => String(id) === String(teamAId),
isStillValid: () => _stillValid(teamAId, teamBId)
});
if (_h2hRes.stale) return;
messages.push(_h2hRes.message);
h2hGames = _h2hRes.sameGames;
}
{
const _kblEventDate = String(selectedFixture?.dataset?.eventDate || "");
const _kblRest = st => {
const lastMs = Date.parse(st?.scoredDates?.[0] || "");
const eventMs = Date.parse(_kblEventDate);
if (!bbStrictFinite(lastMs) || !bbStrictFinite(eventMs)) return null;
const rawDays = Math.max(0, Math.round((eventMs - lastMs) / 864e5) - 1);
return rawDays <= 14 ? rawDays : null;
};
const _kblSide = (st, teamId) => ({
teamId: String(teamId || "") || null,
inputIntegrity: st?.inputIntegrity || null,
overall: st ? {
...st,
ftScored5: st.scored5 || st.scored || [],
ftAllowed5: st.allowed5 || st.allowed || [],
ftScoredDates5: st.scoredDates5 || st.scoredDates || [],
ftAllowedDates5: st.allowedDates5 || st.allowedDates || [],
eventIds5: st.eventIds5 || st.eventIds || [],
gameRows5: st.overallGameRows5 || st.overallGameRows || [],
h1Scored5: st.h1Scored5 || st.h1Scored || [],
h1Allowed5: st.h1Allowed5 || st.h1Allowed || [],
h1ScoredDates5: st.h1ScoredDates5 || st.h1ScoredDates || [],
h1AllowedDates5: st.h1AllowedDates5 || st.h1AllowedDates || []
} : null,
roster: [],
ortg5: [],
drtg5: [],
pace5: [],
lastGameDate: st?.scoredDates?.[0] || "",
restDays: _kblRest(st)
});
AppState.context.data = {
league: league,
eventDate: _kblEventDate,
A: _kblSide(aStats, teamAId),
B: _kblSide(bStats, teamBId),
h2hGames: Array.isArray(h2hGames) ? h2hGames.slice(0, 20) : []
};
}
if (!_stillValid(teamAId, teamBId)) return;
bbNoteTeamGames(league, teamAId, teamBId, typeof _otherP === "undefined" ? null : await _otherP);
if (!_stillValid(teamAId, teamBId)) return;
if (typeof applyAvailabilityLayer === "function") applyAvailabilityLayer();
const fetchAuditIssues = typeof buildFetchAuditIssues === "function" ? buildFetchAuditIssues({
league: league,
teamAName: teamAName,
teamBName: teamBName,
aStats: aStats,
bStats: bStats,
h2hGames: h2hGames
}) : [];
setFetchAuditIssues(fetchAuditIssues);
const aGameCount = Math.min(aStats?.scored?.length || 0, aStats?.allowed?.length || 0);
const bGameCount = Math.min(bStats?.scored?.length || 0, bStats?.allowed?.length || 0);
const allGood = aGameCount >= 5 && bGameCount >= 5;
if (allGood) {
g_lastFetchedTeams.A = normalizeTeamName(teamAName);
g_lastFetchedTeams.B = normalizeTeamName(teamBName);
updateSectionLocks();
} else {
const missingMsg = "⚠️ " + safeText(teamAName) + " " + aGameCount + " · " + safeText(teamBName) + " " + bGameCount + " games";
if (!fetchAuditIssues.includes(missingMsg)) fetchAuditIssues.push(missingMsg);
setFetchAuditIssues(fetchAuditIssues);
