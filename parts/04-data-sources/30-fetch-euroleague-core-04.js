/* PART of index.html. */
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
ftScoredDates5: (bStats.scoredDates || bStats.ftScoredDates || []).slice(0, 20),
ftAllowedDates5: (bStats.allowedDates || bStats.ftAllowedDates || []).slice(0, 20),
eventIds5: bStats.eventIds5 || bStats.eventIds || [],
gameRows5: bStats.overallGameRows5 || bStats.overallGameRows || [],
h1Scored5: bStats.h1Scored5 || bStats.h1Scored || [],
h1Allowed5: bStats.h1Allowed5 || bStats.h1Allowed || [],
h1ScoredDates5: bStats.h1ScoredDates5 || bStats.h1ScoredDates || [],
h1AllowedDates5: bStats.h1AllowedDates5 || bStats.h1AllowedDates || [],
h2Scored5: bStats.h2Scored5 || bStats.h2Scored || [],
h2Allowed5: bStats.h2Allowed5 || bStats.h2Allowed || [],
h2ScoredDates5: bStats.h2ScoredDates || [],
h2AllowedDates5: bStats.h2AllowedDates || []
} : null,
roster: [],
ortg5: [],
drtg5: [],
pace5: [],
lastGameDate: bStats?.lastGameDate || "",
restDays: (() => {
const lastMs = Date.parse(bStats?.lastGameDate || "");
const eventMs = Date.parse(String(selectedFixture?.dataset?.eventDate || ""));
if (!bbStrictFinite(lastMs) || !bbStrictFinite(eventMs)) return null;
const rawDays = Math.max(0, Math.round((eventMs - lastMs) / 864e5) - 1);
return rawDays <= 14 ? rawDays : null;
})()
},
h2hGames: Array.isArray(h2hGames) ? h2hGames.slice(0, 20) : []
};
try {
const _euroTargetMeta = AppState.context.data.fixtureMeta || {};
const _euroTargetIdentity = bbPaceAuditCompetitionIdentity(_euroTargetMeta, league);
const _euroTargetVerified = !!_euroTargetIdentity && _euroTargetIdentity.indexOf("feed:incrowd-euro:") === 0;
const _bindEuroSide = (side, teamCode) => {
const sideData = AppState.context.data[side];
if (!sideData) return;
sideData.teamId = String(teamCode || "");
sideData.selectedTeamId = String(teamCode || "");
sideData.teamCompetitionId = _euroTargetVerified ? _euroTargetIdentity : null;
sideData.competitionIdentityAudit = {
status: _euroTargetVerified ? "VERIFIED_SOURCE_COMPETITION" : "COMPETITION_ID_UNAVAILABLE",
competitionId: _euroTargetVerified ? _euroTargetIdentity : null,
feedScopeVerified: _euroTargetVerified,
source: "incrowd-euro"
};
sideData.p3HistoryIdentityStatus = _euroTargetVerified ? "VERIFIED_SOURCE_COMPETITION" : "COMPETITION_ID_UNAVAILABLE";
sideData.dataSource = _euroMeta.source || "euroleague"; /* EuroCup says EuroCup */
sideData.dataSourceByMarket = Object.assign({}, sideData.dataSourceByMarket || {}, {
ft: _euroMeta.source || "euroleague",
h1: _euroMeta.source || "euroleague"
});
};
_bindEuroSide("A", teamAId);
_bindEuroSide("B", teamBId);
allGames.forEach(g => { const x = euroleagueGameSides(g); bbKnowBoth(league, g, { code: bbEuroGameSideCode(x.home), name: x.home && (x.home.name || x.home.clubName) }, { code: bbEuroGameSideCode(x.away), name: x.away && (x.away.name || x.away.clubName) }, euroleagueGameIsPlayed(g), false); });
const _otherGames = await _otherP;
if (!_stillValid(teamAId, teamBId)) return;
bbNoteTeamGames(league, teamAId, teamBId, _otherGames);
} catch (_euroP3Bind) {
try {
engineDebug("EuroLeague P3 target identity binding failed", String(_euroP3Bind && _euroP3Bind.message || _euroP3Bind));
} catch (_euroP3Log) {}
}
var fetchAuditIssues = [];
if (_seasonWarn) fetchAuditIssues.push(_seasonWarn);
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
if (!messages.includes(missingMsg)) messages.push(missingMsg);
}
[ [ "A", teamAName ], [ "B", teamBName ] ].forEach(([ side, name ]) => { const n = bbL5Note(side, name); if (n && !messages.includes(n)) messages.push(n); });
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
applyLast5SeriesAlert(); /* it shows its own note */
