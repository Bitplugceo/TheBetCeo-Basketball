/* PART of index.html. Inside fetchESPNCore, piece 3 of 3. */
const _bindP3SideIdentity = (side, teamId, stats) => {
const rows = Array.isArray(stats?.overallGameRows5) && stats.overallGameRows5.length ? stats.overallGameRows5 : Array.isArray(stats?.overallGameRows) ? stats.overallGameRows : [];
const rowTeamIds = Array.from(new Set(rows.map(r => String(r?.teamId || "").trim()).filter(Boolean)));
const rowCompetitionIds = Array.from(new Set(rows.map(r => {
const identity = String((typeof bbPaceAuditCompetitionIdentity === "function" ? bbPaceAuditCompetitionIdentity(r, league) : r?.competitionId) || "").trim();
if (!identity) return "";
if (typeof bbLedgerRowHasVerifiedCompetition === "function" && !bbLedgerRowHasVerifiedCompetition(r, league)) return "";
return identity;
}).filter(Boolean)));
const selectedId = String(teamId || "").trim();
const uniqueRowTeam = rowTeamIds.length === 1 ? rowTeamIds[0] : "";
const _otherTeam = !!selectedId && !!uniqueRowTeam && selectedId !== uniqueRowTeam, teamIdentity = selectedId || uniqueRowTeam;
const sideData = AppState.context.data[side] || (AppState.context.data[side] = {});
sideData.teamId = teamIdentity || null;
sideData.teamCompetitionId = rowCompetitionIds.length === 1 ? rowCompetitionIds[0] : null;
sideData.p3HistoryIdentityStatus = _otherTeam ? "IDENTITY_CONFLICT" : rowCompetitionIds.length > 1 ? "AMBIGUOUS_COMPETITION" : rowCompetitionIds.length === 1 && teamIdentity ? "VERIFIED_SOURCE_COMPETITION" : "COMPETITION_ID_UNAVAILABLE";
if (selectedId && typeof selectedTeamIds !== "undefined" && selectedTeamIds) selectedTeamIds[side] = selectedId;
sideData.p3HistoryIdentityDiagnostics = {
selectedTeamId: selectedId || null,
rowTeamIds: rowTeamIds,
rowCompetitionIds: rowCompetitionIds,
rows: rows.length
};
};
_bindP3SideIdentity("A", teamAId, aStats);
_bindP3SideIdentity("B", teamBId, bStats);

{
try {
bbPrefillSecondHalfInputs(league, AppState.context?.data || null);
} catch (_prefillH2) {
engineDebug("Second-half prefill unavailable", String(_prefillH2 && _prefillH2.message || _prefillH2));
}
}
if (aStats?.sos != null) AppState.context.data.A.sos = aStats.sos;
if (bStats?.sos != null) AppState.context.data.B.sos = bStats.sos;
await _nextP;
if (!_espnFetchStillValid(teamAId, teamBId)) return;
bbNoteTeamGames(league, teamAId, teamBId);
renderInjuryBox("injuryBoxA", "injuryContentA", AppState.injuries.A);
renderInjuryBox("injuryBoxB", "injuryContentB", AppState.injuries.B);
if (typeof applyAvailabilityLayer === "function") applyAvailabilityLayer();
const fetchAuditIssues = buildFetchAuditIssues({
league: league,
teamAName: teamAName,
teamBName: teamBName,
aStats: aStats,
bStats: bStats,
h2hGames: h2hGames
});
setFetchAuditIssues(fetchAuditIssues);
const aGameCount = Math.min(aStats?.scored?.length || 0, aStats?.allowed?.length || 0);
const bGameCount = Math.min(bStats?.scored?.length || 0, bStats?.allowed?.length || 0);
const allGood = aGameCount >= 5 && bGameCount >= 5;
if (allGood) {
g_lastFetchedTeams.A = normalizeTeamName(teamAName);
g_lastFetchedTeams.B = normalizeTeamName(teamBName);
updateSectionLocks();
} else {
const missingMsg = `⚠️ ${safeText(teamAName)} ${aGameCount} · ${safeText(teamBName)} ${bGameCount} games`;
if (!fetchAuditIssues.includes(missingMsg)) fetchAuditIssues.push(missingMsg);
setFetchAuditIssues(fetchAuditIssues);
if (!messages.includes(missingMsg)) messages.push(missingMsg);
}
[ [ "A", teamAName ], [ "B", teamBName ] ].forEach(([ side, name ]) => { const n = bbL10Note(side, name); if (n && !messages.includes(n)) messages.push(n); });
const compactFetchStatus = buildCompactFetchStatus(messages, fetchAuditIssues);
const statusClass = bbFetchStatusClass(allGood, messages, fetchAuditIssues);
setStatusHTML(compactFetchStatus ? `<div style="font-weight:bold;">${compactFetchStatus}</div>` : "", statusClass);
try {
bbQxSetDirect("A", teamAId, aStats);
bbQxSetDirect("B", teamBId, bStats);
} catch (_qd) {}
try {
if (typeof bbQxFillQuarterInputs === "function") bbQxFillQuarterInputs();
} catch (_qfe) {}
const _last5Issues = applyLast5SeriesAlert();
if (_last5Issues.length) {
}
if (!allGood) {
engineDebug("CRITICAL: Incomplete fetch - insufficient games retrieved", {
teamA: teamAName,
aGames: aGameCount,
teamB: teamBName,
bGames: bGameCount,
aStatsScoredLen: aStats?.scored?.length,
bStatsScoredLen: bStats?.scored?.length
});
}
} catch (e) {
if (e.name !== "AbortError" && _espnFetchStillValid()) {
const _msg = e.message || String(e);
setFetchAuditIssues([ _msg ]);
setStatusText("❌ " + _msg, "err");
}
} finally {
if (!window.__abortSignal || window.__abortSignal === _espnMySignal) btn.disabled = false; /* a newer fetch keeps its button */
}
}
/* END LOCKED INPUT */
