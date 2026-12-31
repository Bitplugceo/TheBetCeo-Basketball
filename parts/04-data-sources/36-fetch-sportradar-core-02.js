/* PART of index.html. */
source: "sportradar"
}
};
setStatusHTML('<span class="spinner"></span>Scanning Sportradar H2H...', "loading");
try {
window.__bbAutoH2H = null;
} catch (_rstH2) {}
let h2hGames = [];
let _srH2hIncomplete = null;
try {
h2hGames = srBuildH2H(teamAId, teamBId, allGames, league);
_srH2hIncomplete = h2hGames && h2hGames.bbIncomplete ? h2hGames.bbIncomplete : null;
} catch (e) {
_srH2hIncomplete = {
provider: "sportradar",
reason: String(e && e.message || e)
};
logDebug("Sportradar H2H failed", e);
}
{
const _h2hRes = bbApplyAutoH2HToBoxes(h2hGames, teamAId, {
isTeamA: id => String(id) === String(teamAId),
isStillValid: () => _stillValid(teamAId, teamBId)
});
if (_h2hRes.stale) return;
messages.push(_h2hRes.message);
_srH2hIncomplete = _srH2hIncomplete || _h2hRes.sameGames && _h2hRes.sameGames.bbIncomplete || null;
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
h2hGames: Array.isArray(h2hGames) ? h2hGames.slice(0, 20) : [],
h2hIncomplete: _srH2hIncomplete
};
const _srBindIdentity = (side, teamId, stats) => {
const sideData = AppState.context.data && AppState.context.data[side] || (AppState.context.data[side] = {});
const rows = stats && (stats.overallGameRows5 || stats.overallGameRows) || [];
const rowCompetitionIds = Array.from(new Set(rows.map(r => String(r && r.competitionId || "").trim()).filter(Boolean).filter(cid => typeof bbLedgerCompetitionMatchesLeague === "function" ? bbLedgerCompetitionMatchesLeague(cid, league) === true : true)));
sideData.teamId = String(teamId || "") || null;
sideData.teamCompetitionId = rowCompetitionIds.length === 1 ? rowCompetitionIds[0] : null;
sideData.teamCompetitionIds = rowCompetitionIds; /* some leagues have two or three numbers of their own; all of them are this league */
sideData.p3HistoryIdentityStatus = rowCompetitionIds.length > 1 ? "AMBIGUOUS_COMPETITION" : rowCompetitionIds.length === 1 && sideData.teamId ? "VERIFIED_SOURCE_COMPETITION" : "COMPETITION_ID_UNAVAILABLE";
};
_srBindIdentity("A", teamAId, aStats);
_srBindIdentity("B", teamBId, bStats);
try {
if (typeof bbPrefillSecondHalfInputs === "function") bbPrefillSecondHalfInputs(league, AppState.context?.data || null);
} catch (_prefillH2Sr) {
logDebug("Second-half prefill unavailable (sportradar)", _prefillH2Sr);
}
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
