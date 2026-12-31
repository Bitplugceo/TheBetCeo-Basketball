/* PART of index.html. Inside fetchScheduleCore, piece 3 of 6. */
const _historyDiagKey = (typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(leagueKey) : String(leagueKey || "").toLowerCase().trim()) + "|" + tId;
try {
window.__bbSummaryFetchDiag = window.__bbSummaryFetchDiag || {};
window.__bbSummaryFetchDiag[_historyDiagKey] = {
teamId: tId,
league: leagueKey,
requiredCompleteGames: 5,
strictL5: {
status: _bbStrictL5.status,
seasonId: _bbStrictL5.seasonId,
seasonResolution: _bbSeasonResolution,
windowSize: _bbStrictL5.window.length,
currentSeasonRefs: _bbStrictL5.currentSeasonGames,
otherSeasonRefs: _bbStrictL5.previousSeasonGames,
selectedEventIds: summaries.map(g => String(g.eventId || "")),
windowEventIds: _bbStrictL5.window.map(r => String(r.eventId))
},
completeFound: _completeCount,
h1CompleteFound: _h1CompleteCount,
quarterCompleteFound: _qCompleteCount,
summariesExamined: _allSummaries.length,
selectedEventIds: summaries.map(g => String(g.eventId || "")),
events: _summaryDiagnostics.slice()
};
_diag.summariesExamined = _allSummaries.length;
_diag.completeFound = _completeCount;
_diag.selectedEventIds = summaries.map(g => String(g.eventId || ""));
} catch (_eDiagC) {}
engineDebug("fetchScheduleCore complete-game sample", {
teamId: tId,
league: leagueKey,
requiredCompleteGames: 5,
completeFound: _completeCount,
h1CompleteFound: _h1CompleteCount,
quarterCompleteFound: _qCompleteCount,
summariesExamined: _allSummaries.length,
selectedEventIds: summaries.map(g => String(g.eventId || ""))
});
const _mapSummaryToLedgerRow = game => ({
eventId: String(game.eventId || ""),
date: game.date || null,
competitionId: game.competitionId || null,
competitionName: game.competitionName || "",
seasonId: game.seasonId || null,
seasonType: game.seasonType ?? null,
teamId: String(game.teamId || ""),
opponentId: String(game.opponentId || ""),
completed: game.completed === true,
provider: game.provider || "",
paceAudit: game.paceAudit || null,
isHome: game.isHome === true ? true : game.isHome === false ? false : null,
myFT: game.ms,
oppFT: game.os,
regulationScore: game.ms,
opponentRegulationScore: game.os,
regulationScoreVerified: game.regulationScoreVerified === true,
overtime: game.overtime === true,
h1: Number.isInteger(game.h1m) && Number.isInteger(game.h1o) && game.h1m > 0 && game.h1o > 0 ? game.h1m : null,
oh1: Number.isInteger(game.h1m) && Number.isInteger(game.h1o) && game.h1m > 0 && game.h1o > 0 ? game.h1o : null,
h2: Number.isInteger(game.h1m) && game.h1m > 0 ? game.ms - game.h1m : null,
oh2: Number.isInteger(game.h1o) && game.h1o > 0 ? game.os - game.h1o : null,
q1: Array.isArray(game.qMine) && game.qMine.length === 4 ? game.qMine[0] : null,
q2: Array.isArray(game.qMine) && game.qMine.length === 4 ? game.qMine[1] : null,
q3: Array.isArray(game.qMine) && game.qMine.length === 4 ? game.qMine[2] : null,
q4: Array.isArray(game.qMine) && game.qMine.length === 4 ? game.qMine[3] : null,
oppQ1: Array.isArray(game.qOpp) && game.qOpp.length === 4 ? game.qOpp[0] : null,
oppQ2: Array.isArray(game.qOpp) && game.qOpp.length === 4 ? game.qOpp[1] : null,
oppQ3: Array.isArray(game.qOpp) && game.qOpp.length === 4 ? game.qOpp[2] : null,
oppQ4: Array.isArray(game.qOpp) && game.qOpp.length === 4 ? game.qOpp[3] : null
});
/* Design: Home and away rows are not restored from the ledger. */
/* the final score of a game counts at home and away also when its quarters are missing; halves and quarters are looked for among all games */
const _homeVenue = _validSummaries.slice().sort(_newestFirst).filter(g => _validFtGame(g) && g.isHome === true).map(_mapSummaryToLedgerRow);
const _awayVenue = _validSummaries.slice().sort(_newestFirst).filter(g => _validFtGame(g) && g.isHome === false).map(_mapSummaryToLedgerRow);
const homeGameRows5 = _homeVenue.slice(0, 5);
const awayGameRows5 = _awayVenue.slice(0, 5);
const homeH1GameRows5 = _homeVenue.filter(row => Number.isSafeInteger(row.h1) && Number.isSafeInteger(row.oh1)).slice(0, 5);
const awayH1GameRows5 = _awayVenue.filter(row => Number.isSafeInteger(row.h1) && Number.isSafeInteger(row.oh1)).slice(0, 5);
const homeH2GameRows5 = _homeVenue.filter(row => Number.isSafeInteger(row.h2) && Number.isSafeInteger(row.oh2)).slice(0, 5);
const awayH2GameRows5 = _awayVenue.filter(row => Number.isSafeInteger(row.h2) && Number.isSafeInteger(row.oh2)).slice(0, 5);
const homeQRows5 = _homeVenue.filter(row => [ row.q1, row.q2, row.q3, row.q4, row.oppQ1, row.oppQ2, row.oppQ3, row.oppQ4 ].every(Number.isSafeInteger)).slice(0, 5);
