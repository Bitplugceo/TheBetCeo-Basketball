/* PART of index.html. Inside , piece 15 of 15. */
function init() {
if (!$("apModal") || S) return;
S = load();
S.run.active = false;
save(true);
bind();
render();
root.__bbApShowAllRows = function() {
try {
ctx.showAllRows = true;
render();
} catch (_eShowAll) {}
};
try {
if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
} catch (ePers) {}
hydrateFromIdb();
try {
apAutoResumeSoon();
} catch (eAr) {}
setInterval(function() {
try {
var m = $("apModal");
if (m && m.classList.contains("open") && !ctx.running && !document.hidden) {
render();
}
} catch (e) {}
}, 6e4);
}
document.addEventListener("engine-mode", function() {
try {
if (S && apForMode(S)) save();
if ($("apModal")) render();
} catch (_apMode) {}
});
/* Design: a tap on a match name opens its full prediction page (shared/match-open.js). */
MatchOpen.start({
  leave: function () { var on = !!(ctx.running || ctx.want); if (on) pauseRun(); var m = $("apModal"), t = $("trackerModal"); if (m && m.classList.contains("open")) closePanel(); if (t && t.classList.contains("open")) $("trackerCloseBtn").click(); return on; },
  busy: function () { return !!(ctx.running || root.__engineRunInProgress); },
  load: async function (x, day) {
    /* the league first, on its own: its change event asks for today's list a moment later, and that list may not come over the one of the match */
    var ls = $("leagueSelect");
    if (ls.value !== x.league) {
      root.__bbParlaySuppressAutoload = true;
      try { ls.value = x.league; ls.dispatchEvent(new Event("input", { bubbles: true })); ls.dispatchEvent(new Event("change", { bubbles: true })); await new Promise(function (r) { setTimeout(r, 200); }); }
      finally { root.__bbParlaySuppressAutoload = false; }
    }
    root.__bbFixtureFetchP = null;
    return ensureFixtures(x.league, day, !(x.id && hasFixture(x.league, x.id)));
  },
  same: function (h, a, x) { return apSameTeams(h, a, x.home, x.away); },
  run: async function () {
    /* the match loads first: this Run does not remember a tap that came too early */
    for (var i = 0; i < 120 && !root.__bbFixtureFetchP; i++) await new Promise(function (r) { setTimeout(r, 25); });
    if (!root.__bbFixtureFetchP) { bbApLog("WARN", "match opened without its numbers; Run was not pressed", {}); return; }
        await withTimeout(root.__bbFixtureFetchP, 45000); $("runBtn").click();
  }
});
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
