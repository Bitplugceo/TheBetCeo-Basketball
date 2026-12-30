/* PART of index.html. Inside fetchScheduleCore, piece 6 of 6. */
const _bbOrderCheck = function() {
let prevMs = Infinity;
for (let i = 0; i < overallGameRows.length; i++) {
const t = Date.parse(String(overallGameRows[i] && overallGameRows[i].date || ""));
if (!Number.isFinite(t)) return {
ok: false,
reason: "row_date_unparseable",
index: i
};
if (t > prevMs) return {
ok: false,
reason: "series_not_newest_first",
index: i
};
prevMs = t;
}
if (scored5.length !== overallGameRows.length || allowed5.length !== overallGameRows.length) return {
ok: false,
reason: "series_row_length_mismatch",
index: -1
};
return {
ok: true,
reason: "",
index: -1
};
}();
if (!_bbOrderCheck.ok) {
engineDebug("fetchScheduleCore date-order invariant failed", {
teamId: teamId,
leagueKey: leagueKey,
reason: _bbOrderCheck.reason,
index: _bbOrderCheck.index,
retrying: !_bbOrderRetry
});
try {
if (typeof bbCaptureEngineErrorNote === "function") bbCaptureEngineErrorNote("schedule", "date-order invariant failed: " + _bbOrderCheck.reason, "", false);
} catch (_eInv) {}
if (!_bbOrderRetry) {
const _purgeSchedPrefix = String(base) + ":sched:" + String(teamId) + ":";
const _purgeUrlPrefix = String(base) + "/teams/" + String(teamId) + "/schedule?";
try {
Array.from(_schedCache.keys()).forEach(k => {
if (String(k).indexOf(_purgeSchedPrefix) === 0) _schedCache.delete(k);
});
} catch (_ePurge1) {}
try {
if (typeof _proxyFetchCache !== "undefined" && _proxyFetchCache) Array.from(_proxyFetchCache.keys()).forEach(k => {
if (String(k).indexOf(_purgeUrlPrefix) === 0) _proxyFetchCache.delete(k);
});
} catch (_ePurge2) {}
return fetchScheduleCore(base, teamId, leagueKey, allowFallback, true);
}
return null;
}
return scored5.length >= 1 ? {
recencyGap: _bbSkippedNewer.length > 0,
skippedNewerEvents: _bbSkippedNewer,
seriesDateOrderVerified: true,
scored: scored5.slice(0, 20),
allowed: allowed5.slice(0, 20),
scoredDates5: scoredDates5.slice(0, 20),
allowedDates5: allowedDates5.slice(0, 20),
ftScoredDates5: scoredDates5.slice(0, 20),
ftAllowedDates5: allowedDates5.slice(0, 20),
eventIds5: overallGameRows.slice(0, 20).map(r => r.eventId),
overallGameRows5: overallGameRows.slice(0, 20),
onCourt: onCourtGames.slice(0, 20),
eventIds: overallGameRows.slice(0, 20).map(r => r.eventId),
ortg5: advancedSummaries.map(s => s.advanced.ortg),
drtg5: advancedSummaries.map(s => s.advanced.drtg),
pace5: advancedSummaries.map(s => s.advanced.pace),
advancedEventKeys5: advancedSummaries.map(s => String(s.eventId || "")),
ortgDates5: advancedSummaries.map(s => s.date || null),
drtgDates5: advancedSummaries.map(s => s.date || null),
paceDates5: advancedSummaries.map(s => s.date || null),
scored5: scored5.slice(0, 20),
allowed5: allowed5.slice(0, 20),
qScored: qScored5.map(a => a.slice(0, 20)),
qAllowed: qAllowed5.map(a => a.slice(0, 20)),
qScored5: qScored5.map(a => a.slice(0, 20)),
qAllowed5: qAllowed5.map(a => a.slice(0, 20)),
qGames: qScored5[0].slice(0, 20).length,
qGames5: qScored5[0].slice(0, 20).length,
ftGames: scored5.length,
qSummaryErrors: qSummaryErrors,
activeSeasonId: _seasonLedger.activeSeasonId,
seasonLedgerComplete: _seasonLedger.complete === true,
paceAuditRowsSeason: _seasonLedger.complete === true ? _seasonLedger.rows : [],
seasonLedgerDiagnostics: {
complete: _seasonLedger.complete === true,
reason: _seasonLedger.reason,
activeSeasonId: _seasonLedger.activeSeasonId,
completedEvents: _seasonLedger.completedEvents,
rowCount: _seasonLedger.rowCount,
backfillAttempted: _seasonBackfill.attempted,
backfillErrors: _seasonBackfill.errors,
backfillSkipped: _seasonBackfill.skipped || null
},
overallGameRows: overallGameRows.slice(0, 20),
homeGameRows: homeGameRows5,
homeGameRows5: homeGameRows5,
awayGameRows: awayGameRows5,
awayGameRows5: awayGameRows5,
homeH1GameRows5: homeH1GameRows5,
awayH1GameRows5: awayH1GameRows5,
homeH2GameRows5: homeH2GameRows5,
awayH2GameRows5: awayH2GameRows5,
homeQ1GameRows5: homeQRows5,
homeQ2GameRows5: homeQRows5,
homeQ3GameRows5: homeQRows5,
homeQ4GameRows5: homeQRows5,
awayQ1GameRows5: awayQRows5,
awayQ2GameRows5: awayQRows5,
awayQ3GameRows5: awayQRows5,
awayQ4GameRows5: awayQRows5,
paceAuditRows: overallGameRows.slice(0, 20).map(r => r.paceAudit).filter(Boolean),
paceAuditRows5: overallGameRows.slice(0, 20).map(r => r.paceAudit).filter(Boolean),
inputIntegrity: {
ok: _ftLedgerAligned && overallGameRows.length >= 5,
overallAligned: _ftLedgerAligned,
h1Aligned: _h1Aligned && _periodLedgerAligned,
quartersAligned: _quartersAligned,
completeOverall: overallGameRows.length,
completeOverall5: overallGameRows.length,
venueScanCutShort: _poolCursor >= _VENUE_HISTORY_SCAN_CAP && _summaryPool.length > _VENUE_HISTORY_SCAN_CAP && (homeGameRows5.length < 10 || awayGameRows5.length < 10),
completeHome: homeGameRows5.length,
completeAway: awayGameRows5.length,
overallGameRows: overallGameRows.slice(0, 20),
overallGameRows5: overallGameRows.slice(0, 20)
},
summariesExamined: _allSummaries.length,
completeGames: overallGameRows.length,
selectedCompleteEventIds: overallGameRows.slice(0, 10).map(r => r.eventId),
strictL10: {
status: _bbStrictL10.status,
seasonId: _bbStrictL10.seasonId,
seasonResolution: _bbSeasonResolution,
required: 10,
windowSize: _bbStrictL10.window.length,
currentSeasonRefs: _bbStrictL10.currentSeasonGames,
otherSeasonRefs: _bbStrictL10.previousSeasonGames,
windowEventIds: _bbStrictL10.window.map(r => String(r.eventId)),
selectedEventIds: summaries.map(g => String(g.eventId || "")),
ftVerified: scored5.length,
h1Verified: h1Scored5.length,
qVerified: _needQComplete ? qScored5[0].length : null,
quartersRequired: _needQComplete
},
summaryDiagnostics: _summaryDiagnostics.slice(),
qHistoryAuthoritative: true,
competitionTags: overallGameRows.slice(0, 20).map(g => ({
eventId: g.eventId,
seasonType: g.seasonType ?? null,
competitionId: g.competitionId || null,
competitionName: g.competitionName || null,
competitionClass: bbCompetitionClass(g),
date: g.date || null,
completed: g.completed === true,
provider: g.provider || "espn",
teamId: g.teamId || null,
opponentId: g.opponentId || null
})),
competitionTags5: overallGameRows.slice(0, 20).map(g => ({
eventId: g.eventId,
seasonType: g.seasonType ?? null,
competitionId: g.competitionId || null,
competitionName: g.competitionName || null,
competitionClass: bbCompetitionClass(g),
date: g.date || null,
completed: g.completed === true,
provider: g.provider || "espn",
teamId: g.teamId || null,
opponentId: g.opponentId || null
})),
scoredDates: scoredDates5.slice(0, 20),
ftScoredDates: scoredDates5.slice(0, 20),
allowedDates: allowedDates5.slice(0, 20),
ftAllowedDates: allowedDates5.slice(0, 20),
h1Scored: h1Scored5.slice(0, 20),
h1Allowed: h1Allowed5.slice(0, 20),
h1Scored5: h1Scored5.slice(0, 20),
h1Allowed5: h1Allowed5.slice(0, 20),
h1ScoredDates: h1Scored5Dates.slice(0, 20),
h1AllowedDates: h1Allowed5Dates.slice(0, 20),
h1ScoredDates5: h1Scored5Dates.slice(0, 20),
h1AllowedDates5: h1Allowed5Dates.slice(0, 20),
h1GameRows5: overallGameRows.filter(r => Number.isInteger(r.h1) && Number.isInteger(r.oh1)).slice(0, 20),
lastGameDate: summaries[0]?.date || null,
sos: null
} : null;
}
/* END LOCKED INPUT */
