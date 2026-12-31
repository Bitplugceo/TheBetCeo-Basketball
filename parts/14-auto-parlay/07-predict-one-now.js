/* PART of index.html. Inside , piece 6 of 15. */
function leagueLabel(v) {
var o = Array.prototype.filter.call(($("leagueSelect") || { options: [] }).options, function(x) {
return x.value === v;
})[0];
if (!o || !o.value || o.value === "unknown" || typeof bbIsExcludedWomenLeague === "function" && bbIsExcludedWomenLeague(o.value, o.textContent)) return v;
return String(o.textContent || o.value).trim();
}
function readFixtureOptions() {
var sel = $("fixtureSelect");
if (!sel) return [];
return Array.prototype.filter.call(sel.options, function(o) {
return o.value;
}).map(function(o) {
return {
value: String(o.value),
home: o.dataset.home || "",
away: o.dataset.away || "",
eventDate: o.dataset.eventDate || "",
srMatchId: o.dataset.srMatchId || o.dataset.sportyEventId || ""
};
});
}
function hasFixture(league, value) {
var ls = $("leagueSelect"), fs = $("fixtureSelect");
if (!ls || !fs || ls.value !== league) return false;
return Array.prototype.some.call(fs.options, function(o) {
return o.value === value;
});
}
async function ensureFixtures(league, offset, force) {
if (typeof bbIsExcludedWomenLeague === "function" && bbIsExcludedWomenLeague(league)) throw new Error("League excluded from the engine");
var ls = $("leagueSelect");
if (!ls) throw new Error("League list not found");
var key = league + "|" + offset;
if (!force && ctx.loadedKey === key && ctx.loadedAt === _fixtureLoadToken && ls.value === league) return; /* the main screen may have loaded another day since */
var changedLeague = ls.value !== league;
if (changedLeague) {
window.__bbParlaySuppressAutoload = true; ctx.quiet = (ctx.quiet || 0) + 1;
      ls.value = league;
if (ls.value !== league) {
window.__bbParlaySuppressAutoload = false;
throw new Error("League not available in the list");
}
ls.dispatchEvent(new Event("input", {
bubbles: true
}));
ls.dispatchEvent(new Event("change", {
bubbles: true
}));
}
try {
var loading = loadFixtures(offset), late = false, r = await withTimeout(loading, 20000);
      if (r === "__timeout__") { late = true; throw new Error("Match list timed out"); }
      ctx.loadedKey = key; ctx.loadedAt = _fixtureLoadToken;
    } finally {
      if (changedLeague) {
        /* a list that took too long is still loading: the page does not begin a second one beside it until it ends, for a minute at most */
        var turn = ctx.quiet = (ctx.quiet || 0) + 1, open = function () { if (ctx.quiet === turn) window.__bbParlaySuppressAutoload = false; };
        if (late) Promise.race([Promise.resolve(loading), new Promise(function (f) { setTimeout(f, 60000); })]).then(open, open); else open();
      }
    }
}
function apFindSameGame(league, dk, home, away, eventDate) {
var t = Date.parse(String(eventDate || ""));
return scopeGames(dk).filter(function(g) {
var gt = Number(startMs(g));
return g.league === league && (!isFinite(t) || !isFinite(gt) || Math.abs(t - gt) < 2 * 36e5) && (apSameTeams(g.home, g.away, home, away) || bbGameSides(g.home, g.away, gt, home, away, t) === "direct");
})[0] || null;
}
/* the match list of the page counts only for the day its games are on */
function apOfDay(list, dk) {
return list.filter(function(f) { return !isFinite(startMs(f)) || spDayKeyOfMs(startMs(f)) === String(dk); });
}
/* a game that was moved to another day goes to the list of that day and is predicted anew */
function apToDay(g, dk) {
if (g.dayKey === dk) return false;
apWaitAgain(g); g.dayKey = dk; g.at = 0;
return true;
}
