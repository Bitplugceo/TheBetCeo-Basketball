/* PART of index.html. */
/* LOCKED INPUT fetchSportradarCore: owner order, do not change. */
async function fetchSportradarCore(league, teamAName, teamBName) {
if (typeof window.__espnCoreFetchGen !== "number") window.__espnCoreFetchGen = 0;
const _fetchGen = ++window.__espnCoreFetchGen;
const _fetchLeague = String(league || "");
const _nameA = String(teamAName || "").trim();
const _nameB = String(teamBName || "").trim();
const _stillValid = function(idA, idB) {
if (window.__espnCoreFetchGen !== _fetchGen) return false;
if (window.__abortSignal && window.__abortSignal.aborted) return false;
const curLeague = document.getElementById("leagueSelect") && document.getElementById("leagueSelect").value || _fetchLeague;
if (String(curLeague) !== _fetchLeague) return false;
const curA = String(document.getElementById("teamAName") && document.getElementById("teamAName").value || "").trim();
const curB = String(document.getElementById("teamBName") && document.getElementById("teamBName").value || "").trim();
if (_nameA && curA !== _nameA) return false;
if (_nameB && curB !== _nameB) return false;
if (idA != null && selectedTeamIds && selectedTeamIds.A != null && String(selectedTeamIds.A) !== String(idA)) return false;
if (idB != null && selectedTeamIds && selectedTeamIds.B != null && String(selectedTeamIds.B) !== String(idB)) return false;
return true;
};
try {
if (!_nameA || !_nameB) throw new Error("Enter both team names before fetching.");
setStatusHTML('<span class="spinner"></span>Loading Sportradar stats feed...', "loading");
const allGames0 = await srLoadGamesForStats(league, _nameA, _nameB);
let teamAId = selectedTeamIds.A || srResolveTeam(_nameA, allGames0);
let teamBId = selectedTeamIds.B || srResolveTeam(_nameB, allGames0);
teamAId = teamAId ? String(teamAId) : null;
teamBId = teamBId ? String(teamBId) : null;
if (!teamAId) throw new Error("Can't find \"" + _nameA + "\" in this league's Sportradar teams/games.");
if (!teamBId) throw new Error("Can't find \"" + _nameB + "\" in this league's Sportradar teams/games.");
if (String(teamAId) === String(teamBId)) throw new Error("Team A and Team B cannot be the same team.");
if (!_stillValid()) return;
selectedTeamIds.A = String(teamAId);
selectedTeamIds.B = String(teamBId);
setStatusHTML('<span class="spinner"></span>Building recent games for Last-10 form from Sportradar results...', "loading");
const allGames = allGames0 || []; /* every game the source gave */
if (!_stillValid(teamAId, teamBId)) return;
const selectedFixture = getSelectedFixtureOption();
const _srStatUts = new Set(((SR_LEAGUES[normalizeLeagueKey(league)] || {}).ut || []).map(String));
const statGames = allGames.filter(g => g && g.utid != null && _srStatUts.has(String(g.utid)));
const aStats = buildKblTeamStats(teamAId, statGames);
const bStats = buildKblTeamStats(teamBId, statGames);
try {
const _l10A = await bbPersistProviderL10Window("sportradar", league, teamAId, aStats);
const _l10B = await bbPersistProviderL10Window("sportradar", league, teamBId, bStats);
bbWriteProviderL10VerifiedState("sportradar", league, _fetchGen, teamAId, teamBId, _l10A, _l10B, aStats && aStats.strictPool, bStats && bStats.strictPool);
} catch (_eL10p) {}
if (aStats?.scored?.length) updateLeagueVolCache(league, aStats.scored, aStats.eventIds || null, teamAId);
if (bStats?.scored?.length) updateLeagueVolCache(league, bStats.scored, bStats.eventIds || null, teamBId);
if (aStats?.ftScoredDates?.length) stashSeriesDates("A", "ft", aStats.ftScoredDates, "scored");
if (bStats?.ftScoredDates?.length) stashSeriesDates("B", "ft", bStats.ftScoredDates, "scored");
if (aStats?.h1ScoredDates?.length) stashSeriesDates("A", "h1", aStats.h1ScoredDates, "scored");
if (bStats?.h1ScoredDates?.length) stashSeriesDates("B", "h1", bStats.h1ScoredDates, "scored");
if (!aStats && !bStats) throw new Error("No recent Sportradar results found for these teams." + srNoResultsDiagnosis(allGames0, teamAId, teamBId, _nameA, _nameB));
AppState.injuries.A = defaultInjuryMeta();
AppState.injuries.B = defaultInjuryMeta();
g_fetchMeta = defaultFetchMeta();
hideInjuryBox("A");
hideInjuryBox("B");
clearSideFields("A");
clearSideFields("B");
clearH2HFields();
const messages = [];
if (!_stillValid(teamAId, teamBId)) {
engineDebug("fetchSportradarCore: stale/aborted before DOM write — skipping", {
gen: _fetchGen,
current: window.__espnCoreFetchGen
});
return;
}
function _fillSide(prefix, stats, name) {
if (!(stats?.scored?.length > 0)) {
const _tagNone = document.getElementById(prefix === "a" ? "aAutoTag" : "bAutoTag");
if (_tagNone) _tagNone.style.display = "none";
messages.push(safeText(name) + ": no data ❌");
return;
}
document.getElementById(prefix + "FTScored").value = stats.scored.slice(0, 20).join(",");
if (stats.allowed?.length > 0) document.getElementById(prefix + "FTAllowed").value = stats.allowed.slice(0, 20).join(",");
if (stats.h1Scored?.length > 0) document.getElementById(prefix + "1HScored").value = stats.h1Scored.slice(0, 20).join(",");
if (stats.h1Allowed?.length > 0) document.getElementById(prefix + "1HAllowed").value = stats.h1Allowed.slice(0, 20).join(",");
const tag = document.getElementById(prefix === "a" ? "aAutoTag" : "bAutoTag");
if (tag) tag.style.display = stats.scored.length >= 5 ? "inline" : "none";
messages.push(safeText(name) + ": " + stats.scored.length + " games ✅");
}
_fillSide("a", aStats, teamAName);
_fillSide("b", bStats, teamBName);
g_fetchMeta.A = {
ft: {
source: "sportradar"
},
h1: {
source: "sportradar"
}
};
g_fetchMeta.B = {
ft: {
source: "sportradar"
},
h1: {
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
const bGameCount = Math.min(bStats?.scored?.length || 0, bStats?.allowed?.length || 0);
const _resolvedHistoryCutoff = typeof bbResolvePredictionCutoffMs === "function" ? bbResolvePredictionCutoffMs(null, AppState.context.data) : NaN;
const _historyCutoff = Number.isFinite(_resolvedHistoryCutoff) ? _resolvedHistoryCutoff : (() => {
const _nowEnd = new Date;
_nowEnd.setHours(23, 59, 59, 999);
return _nowEnd.getTime();
})();
const _verifiedHistoryCount = (side, teamId, stats) => {
const rows = stats && (stats.overallGameRows5 || stats.overallGameRows) || [];
const sideData = AppState.context.data && AppState.context.data[side] || {};
const expectedComp = new Set((sideData.teamCompetitionIds || [ sideData.teamCompetitionId ]).map(v => String(v || "")).filter(Boolean));
if (!expectedComp.size || !teamId || !Number.isFinite(_historyCutoff)) return 0;
const seen = new Set;
rows.forEach(row => {
if (!row || row.completed !== true || !String(row.eventId || row.id || "").trim()) return;
const dateMs = bbParseEventTimeMs(row.date);
if (!Number.isFinite(dateMs) || dateMs >= _historyCutoff) return;
if (String(row.teamId || "") !== String(teamId) || !String(row.opponentId || "") || String(row.opponentId) === String(teamId)) return;
if (!expectedComp.has(String(row.competitionId || "")) || String(row.provider || "").toLowerCase() !== "sportradar") return;
if (!bbStrictFinite(row.myFT) || !bbStrictFinite(row.oppFT) || Number(row.myFT) <= 0 || Number(row.oppFT) <= 0) return;
seen.add(String(row.eventId || row.id));
});
return seen.size;
};
const aVerifiedCount = _verifiedHistoryCount("A", teamAId, aStats);
const bVerifiedCount = _verifiedHistoryCount("B", teamBId, bStats);
const requiredVerifiedHistory = 5;
const allGood = aVerifiedCount >= requiredVerifiedHistory && bVerifiedCount >= requiredVerifiedHistory;
if (!allGood) {
const identityWarning = "⚠️ Scores downloaded, but verified history is A " + aVerifiedCount + "/" + requiredVerifiedHistory + " and B " + bVerifiedCount + "/" + requiredVerifiedHistory + ". Competition, event or team provenance is incomplete.";
if (!messages.includes(identityWarning)) messages.push(identityWarning);
if (!fetchAuditIssues.includes(identityWarning)) fetchAuditIssues.push(identityWarning);
setFetchAuditIssues(fetchAuditIssues);
}
if (allGood) {
g_lastFetchedTeams.A = normalizeTeamName(teamAName);
g_lastFetchedTeams.B = normalizeTeamName(teamBName);
updateSectionLocks();
} else {
const missingMsg = "⚠️ " + safeText(teamAName) + " " + aVerifiedCount + "/" + requiredVerifiedHistory + " verified (" + aGameCount + " raw) · " + safeText(teamBName) + " " + bVerifiedCount + "/" + requiredVerifiedHistory + " verified (" + bGameCount + " raw)";
if (!fetchAuditIssues.includes(missingMsg)) fetchAuditIssues.push(missingMsg);
setFetchAuditIssues(fetchAuditIssues);
if (!messages.includes(missingMsg)) messages.push(missingMsg);
}
[ [ "A", teamAName ], [ "B", teamBName ] ].forEach(([ side, name ]) => { const n = bbL10Note(side, name); if (n && !messages.includes(n)) messages.push(n); });
const compactFetchStatus = buildCompactFetchStatus(messages, fetchAuditIssues);
const statusClass = bbFetchStatusClass(allGood, messages, fetchAuditIssues);
setStatusHTML(compactFetchStatus ? '<div style="font-weight:bold;">' + compactFetchStatus + "</div>" : "", statusClass);
try {
bbQxSetDirect("A", teamAId, aStats);
bbQxSetDirect("B", teamBId, bStats);
} catch (_qd) {}
try {
if (typeof bbQxFillQuarterInputs === "function") bbQxFillQuarterInputs();
} catch (_qfe) {}
applyLast5SeriesAlert();
} catch (e) {
logDebug("fetchSportradarCore failed", e);
setStatusText("❌ Sportradar fetch failed: " + (e?.message || String(e)), "err");
}
}
/* END LOCKED INPUT */
const SR_GISMO_BASE = "https://stats.fn.sportradar.com/sportradar/en/Etc:UTC/gismo/";
