/* PART of index.html. Inside fetchScheduleCore, piece 3 of 6. */
const _needH1Complete = _verifiedRegP === 4 || _verifiedRegP === 2;
const _needQComplete = _verifiedRegP === 4;
const _validFtGame = g => !!g && g.regulationScoreVerified === true && Number.isSafeInteger(g.ms) && Number.isSafeInteger(g.os) && g.ms > 0 && g.os > 0;
const _hasH1Game = g => _validFtGame(g) && Number.isSafeInteger(g.h1m) && Number.isSafeInteger(g.h1o) && g.h1m >= 0 && g.h1o >= 0 && g.h1m <= g.ms && g.h1o <= g.os;
const _hasQGame = g => !!g && Array.isArray(g.qMine) && g.qMine.length === 4 && Array.isArray(g.qOpp) && g.qOpp.length === 4 && g.qMine.every(v => Number.isSafeInteger(v) && v >= 0) && g.qOpp.every(v => Number.isSafeInteger(v) && v >= 0) && g.qMine.reduce((a, v) => a + v, 0) === g.ms && g.qOpp.reduce((a, v) => a + v, 0) === g.os;
const _hasAlignedPeriodGame = g => _validFtGame(g) && _hasH1Game(g) && g.h1m + (g.ms - g.h1m) === g.ms && g.h1o + (g.os - g.h1o) === g.os && (!_needQComplete || _hasQGame(g) && g.h1m === g.qMine[0] + g.qMine[1] && g.h1o === g.qOpp[0] + g.qOpp[1] && g.ms - g.h1m === g.qMine[2] + g.qMine[3] && g.os - g.h1o === g.qOpp[2] + g.qOpp[3]);
const _isCompleteGame = g => _validFtGame(g) && (!_needH1Complete || _hasH1Game(g)) && (!_needQComplete || _hasAlignedPeriodGame(g));
const _allSummaries = [];
const _summaryDiagnostics = [];
let _poolCursor = 0;
let _completeCount = 0;
let _h1CompleteCount = 0;
let _qCompleteCount = 0;
let _homeCompleteCount = 0;
let _awayCompleteCount = 0;
const _VENUE_HISTORY_SCAN_CAP = 90;
const _historyTargetReached = () => {
if (_completeCount < 10) return false;
const venueSamplesComplete = _homeCompleteCount >= 10 && _awayCompleteCount >= 10;
const venueScanComplete = _poolCursor >= Math.min(_summaryPool.length, _VENUE_HISTORY_SCAN_CAP);
return venueSamplesComplete || venueScanComplete;
};
while (_poolCursor < _summaryPool.length && !_historyTargetReached()) {
const _batchSize = Math.max(1, Math.min(40, _summaryPool.length - _poolCursor, _completeCount >= 10 ? _VENUE_HISTORY_SCAN_CAP - _poolCursor : 40));
const _batch = _summaryPool.slice(_poolCursor, _poolCursor + _batchSize);
_poolCursor += _batch.length;
const _batchOut = await Promise.all(_batch.map(_summarizeRef));
_batchOut.forEach((g, _batchIndex) => {
const _ref = _batch[_batchIndex] || {};
const _complete = _isCompleteGame(g);
const _reasons = [];
if (!g) _reasons.push(_ref.summaryError || "summary row returned no valid score record"); else {
if (!_validFtGame(g)) _reasons.push("invalid FT score pair");
if (_needH1Complete && !_hasH1Game(g)) _reasons.push("missing or invalid 1H score pair");
if (_needQComplete && !_hasQGame(g)) _reasons.push("missing or invalid Q1-Q4 score pair");
if (_needQComplete && _hasQGame(g) && _hasH1Game(g) && (g.h1m !== g.qMine[0] + g.qMine[1] || g.h1o !== g.qOpp[0] + g.qOpp[1])) {
_reasons.push("1H does not reconcile to Q1+Q2 from the same game");
}
}
const _entry = {
eventId: String(_ref.id || g?.eventId || ""),
date: _ref.date || g?.date || null,
attempts: Number(_ref.summaryAttempts) || 0,
summaryResponseReceived: _ref.summaryResponseReceived === true,
periodLinesValidated: _ref.summaryFetchOk === true,
hasFT: _validFtGame(g),
hasH1: _hasH1Game(g),
hasQ1Q4: _hasQGame(g),
h1Required: _needH1Complete,
quartersRequired: _needQComplete,
complete: _complete,
reason: _reasons.join("; ")
};
_summaryDiagnostics.push(_entry);
if (!_complete) engineDebug("fetchScheduleCore skipped incomplete history event while backfilling", {
teamId: tId,
league: leagueKey,
..._entry
});
_allSummaries.push(g);
if (_complete) {
_completeCount++;
if (g.isHome === true) _homeCompleteCount++; else if (g.isHome === false) _awayCompleteCount++;
}
if (_hasH1Game(g)) _h1CompleteCount++;
if (_hasQGame(g)) _qCompleteCount++;
});
}
const _errorsBefore = qSummaryErrors;
const _seasonBackfill = {
sid: null,
extra: [],
attempted: 0,
errors: 0,
skipped: ""
};
if (_bbSeasonScope != null) _seasonBackfill.skipped = "season_type_scoped_pool"; else if (qSummaryErrors !== 0 || Number(_diag.failed) > 0 || Number(_diag.unverifiedCompetition) > 0) _seasonBackfill.skipped = "earlier_errors_or_excluded_events"; else {
try {
let _newestRef = null, _newestMs = -Infinity;
chosen.forEach(function(g) {
const t = Date.parse(String(g && g.date || ""));
if (Number.isFinite(t) && t > _newestMs) {
_newestMs = t;
_newestRef = g;
}
});
const _sid = _newestRef ? String(_newestRef.seasonId || "").trim() : "";
_seasonBackfill.sid = _sid || null;
const _inSeason = g => String(g && g.seasonId || "").trim() === _sid;
if (!_sid) _seasonBackfill.skipped = "active_season_unknown"; else if (chosen.filter(_inSeason).length !== _summaryPool.filter(_inSeason).length) _seasonBackfill.skipped = "season_exceeds_summary_pool"; else {
const _examinedIds = new Set(_summaryDiagnostics.map(e => String(e.eventId || "")));
const _pending = _summaryPool.filter(r => _inSeason(r) && !_examinedIds.has(String(r.id)));
for (let _bi = 0; _bi < _pending.length; _bi += 20) {
if (window.__abortSignal && window.__abortSignal.aborted) {
_seasonBackfill.skipped = "aborted";
break;
}
const _bBatch = _pending.slice(_bi, _bi + 20);
const _bOut = await Promise.all(_bBatch.map(_summarizeRef));
_bBatch.forEach((r, i) => {
_seasonBackfill.attempted++;
_seasonBackfill.extra.push({
ref: r,
game: _bOut[i] || null
});
});
}
}
} catch (_eBackfill) {
_seasonBackfill.skipped = "backfill_error";
}
_seasonBackfill.errors = Math.max(_seasonBackfill.skipped === "backfill_error" ? 1 : 0, qSummaryErrors - _errorsBefore);
qSummaryErrors = _errorsBefore;
if (_seasonBackfill.skipped) _seasonBackfill.extra = [];
}
const _newestFirst = (a, b) => new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime();
const _validSummaryById = new Map;
_allSummaries.concat(_seasonBackfill.extra.map(x => x && x.game).filter(Boolean)).forEach(game => {
if (!game) return;
const eventId = String(game.eventId || "").trim();
if (eventId && !_validSummaryById.has(eventId)) _validSummaryById.set(eventId, game);
});
const _bbTargetSeason = String(getCurrentSeasonYear(leagueKey));
const _bbSeasonResolution = "league_calendar";
const _bbStrictL10 = bbStrictL10Window(chosen.map(r => ({
eventId: String(r.id),
ts: Date.parse(String(r.date || "")),
seasonId: String(r.seasonId || "")
})), _bbTargetSeason);
const _bbRefById = new Map(chosen.map(r => [String(r.id), r]));
const _bbUnexaminedWindow = _bbStrictL10.window.filter(r => !_validSummaryById.has(String(r.eventId)));
if (_bbUnexaminedWindow.length) {
try {
const _bbTopUp = await Promise.all(_bbUnexaminedWindow.map(r => _summarizeRef(_bbRefById.get(String(r.eventId)) || {
id: r.eventId,
date: null
})));
_bbTopUp.forEach(g => {
if (g && g.eventId && !_validSummaryById.has(String(g.eventId))) _validSummaryById.set(String(g.eventId), g);
});
} catch (_eTopUp) {}
}
const _validSummaries = Array.from(_validSummaryById.values());
const summaries = _bbStrictL10.window.map(r => _validSummaryById.get(String(r.eventId))).filter(Boolean);
const advancedSummaries = _validSummaries.filter(s => _isCompleteGame(s) && s.advanced && [ s.advanced.ortg, s.advanced.drtg, s.advanced.pace ].every(v => bbStrictFinite(v) && Number(v) > 0)).sort(_newestFirst).slice(0, 20);
const _bbOldestSelMs = summaries.reduce((m, g) => {
const t = Date.parse(String(g && g.date || ""));
return Number.isFinite(t) && t < m ? t : m;
}, Infinity);
const _bbSkippedNewer = _summaryDiagnostics.filter(e => !e.complete && Number.isFinite(_bbOldestSelMs) && Date.parse(String(e.date || "")) > _bbOldestSelMs).map(e => ({
eventId: e.eventId,
date: e.date,
reason: e.reason
}));
_diag.skippedNewer = _bbSkippedNewer;
const _historyDiagKey = (typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(leagueKey) : String(leagueKey || "").toLowerCase().trim()) + "|" + tId;
try {
window.__bbSummaryFetchDiag = window.__bbSummaryFetchDiag || {};
window.__bbSummaryFetchDiag[_historyDiagKey] = {
teamId: tId,
league: leagueKey,
requiredCompleteGames: 10,
strictL10: {
status: _bbStrictL10.status,
seasonId: _bbStrictL10.seasonId,
seasonResolution: _bbSeasonResolution,
windowSize: _bbStrictL10.window.length,
currentSeasonRefs: _bbStrictL10.currentSeasonGames,
otherSeasonRefs: _bbStrictL10.previousSeasonGames,
selectedEventIds: summaries.map(g => String(g.eventId || "")),
windowEventIds: _bbStrictL10.window.map(r => String(r.eventId))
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
requiredCompleteGames: 10,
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
const homeGameRows5 = _homeVenue.slice(0, 10);
const awayGameRows5 = _awayVenue.slice(0, 10);
const homeH1GameRows5 = _homeVenue.filter(row => Number.isSafeInteger(row.h1) && Number.isSafeInteger(row.oh1)).slice(0, 10);
const awayH1GameRows5 = _awayVenue.filter(row => Number.isSafeInteger(row.h1) && Number.isSafeInteger(row.oh1)).slice(0, 10);
const homeH2GameRows5 = _homeVenue.filter(row => Number.isSafeInteger(row.h2) && Number.isSafeInteger(row.oh2)).slice(0, 10);
const awayH2GameRows5 = _awayVenue.filter(row => Number.isSafeInteger(row.h2) && Number.isSafeInteger(row.oh2)).slice(0, 10);
const homeQRows5 = _homeVenue.filter(row => [ row.q1, row.q2, row.q3, row.q4, row.oppQ1, row.oppQ2, row.oppQ3, row.oppQ4 ].every(Number.isSafeInteger)).slice(0, 10);
