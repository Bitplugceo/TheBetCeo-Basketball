/* PART of index.html. Inside , piece 15 of 15. */
root.BBAutoParlay = { _dayKey: dayKeyOf, _render: function () { render(); },
leagueForTournament: function(t) {
return bbMatchBookTournamentToLeague(t, leagueOptions());
},
_best: bestOfGame,
_label: pickLabel,
_state: function() {
return S;
},
drawLeagues: drawLeagues,
matchSportyTournamentToLeague: matchSportyTournamentToLeague,
shadowSlatePicksFor: apShadowSlatePicksFor,
ready: {
ok: apReadyRowOk,
merge: apImportShadowFastRows,
show: apShowReady,
of: apReadyOf,
leagues: apReadyLeagues
},
bbAllLeaguesForDay: bbAllLeaguesForDay,
leagueTier: leagueTier,
buildTrackRecord: buildTrackRecord,
calibrate: calibrate,
candKey: candKey,
parlayText: parlayText,
slipStats: slipStats,
CAL: CAL,
open: openPanel,
isFullPlay: isFullPlay,
bestOfGame: bestOfGame,
attachSportyBook: apAttachSportyBook,
resolveSportyBook: apResolveSportyBookAsync,
selectParlay: selectParlay,
selectParlayEx: selectParlayEx,
resolveMarketIdentity: resolveMarketIdentity,
candidateRejectReason: candidateRejectReason,
preflightLegs: preflightLegs,
pickLabel: pickLabel,
marketLabel: marketLabel,
_t: {
load: function() {
S = load();
return S;
},
state: function() {
return S;
},
runLoop: runLoop,
ctx: ctx,
predictOne: predictOne,
discover: discover,
pendingFor: pendingFor,
dayKeyOf: dayKeyOf,
clearAll: clearAll,
forgetAll: forgetAll,
renderBook: renderBook,
validateLegs: validateLegs,
snapshot: makeSlipSnapshot,
fillBooks: fillBooks,
bookSafe: bookSafe,
sameSlip: sameSlip,
bookSlip: bookSlip,
postBook: postBook
}
};
if (typeof document !== "undefined" && document.addEventListener) {
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
}
})(typeof window !== "undefined" ? window : globalThis);
