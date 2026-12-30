/* PART of index.html. Inside fetchScheduleCore, piece 4 of 6. */
const awayQRows5 = _awayVenue.filter(row => [ row.q1, row.q2, row.q3, row.q4, row.oppQ1, row.oppQ2, row.oppQ3, row.oppQ4 ].every(Number.isSafeInteger)).slice(0, 10);
const h1Scored5Dates = [];
summaries.filter(Boolean).forEach(game => {
if (!(bbStrictFinite(game.ms) && bbStrictFinite(game.os) && Number.isSafeInteger(game.ms) && Number.isSafeInteger(game.os) && game.ms > 0 && game.os > 0)) return;
scored5.push(game.ms);
allowed5.push(game.os);
overallGameRows.push(_mapSummaryToLedgerRow(game));
onCourtGames.push(game.onCourt || null);
scoredDates5.push(game.date || null);
allowedDates5.push(game.date || null);
if (Array.isArray(game.qMine) && game.qMine.length === 4 && Array.isArray(game.qOpp) && game.qOpp.length === 4) {
for (let _qi = 0; _qi < 4; _qi++) {
qScored5[_qi].push(game.qMine[_qi]);
qAllowed5[_qi].push(game.qOpp[_qi]);
}
}
if (game.h1m !== null && game.h1o !== null) {
h1Scored5.push(game.h1m);
h1Allowed5.push(game.h1o);
h1Scored5Dates.push(game.date || null);
h1Allowed5Dates.push(game.date || null);
}
});
const _h1Aligned = !_needH1Complete || h1Scored5.length === scored5.length && h1Allowed5.length === scored5.length;
const _quartersAligned = !_needQComplete || qScored5.every(a => a.length === scored5.length) && qAllowed5.every(a => a.length === scored5.length);
const _ftLedgerAligned = overallGameRows.length === scored5.length && scored5.length === allowed5.length && overallGameRows.every((r, i) => r.myFT === scored5[i] && r.oppFT === allowed5[i]);
const _periodLedgerAligned = !_needH1Complete || overallGameRows.every((r, i) => Number.isInteger(r.h1) && Number.isInteger(r.oh1) && r.h1 === h1Scored5[i] && r.oh1 === h1Allowed5[i]);
try {
const _bbDiagEntry = (window.__bbSummaryFetchDiag || {})[_historyDiagKey];
if (_bbDiagEntry) {
_bbDiagEntry.windowInputCounts = {
windowSize: _bbStrictL10.window.length,
summarizedWindowGames: summaries.length,
ft: scored5.length,
h1: h1Scored5.length,
q: _needQComplete ? qScored5[0].length : null,
quartersRequired: _needQComplete
};
_bbDiagEntry.windowGamesWithoutVerifiedScores = _bbStrictL10.window.filter(r => {
const g = _validSummaryById.get(String(r.eventId));
return !g || !_validFtGame(g);
}).map(r => String(r.eventId));
}
} catch (_eDiagW) {}
