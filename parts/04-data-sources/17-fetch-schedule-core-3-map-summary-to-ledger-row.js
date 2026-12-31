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
if (_completeCount < 5) return false;
const venueSamplesComplete = _homeCompleteCount >= 5 && _awayCompleteCount >= 5;
const venueScanComplete = _poolCursor >= Math.min(_summaryPool.length, _VENUE_HISTORY_SCAN_CAP);
return venueSamplesComplete || venueScanComplete;
};
while (_poolCursor < _summaryPool.length && !_historyTargetReached()) {
const _batchSize = Math.max(1, Math.min(40, _summaryPool.length - _poolCursor, _completeCount >= 5 ? _VENUE_HISTORY_SCAN_CAP - _poolCursor : 40));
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
