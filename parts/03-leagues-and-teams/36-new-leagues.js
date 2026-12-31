/* PART of index.html. */
/* Design (owner's yes of 31 December 2026 to the plan): a competition the app does not know joins by itself. The server names it (tools/ratings-job.mjs) once it has 40 stored games with results and a
   bookmaker showed one of its games in the last 14 days. It comes with its number at the results source, so its games, scores and earlier meetings are found the usual way.
   Until 100 of its lines are settled every pick of it is a shadow NO PLAY; after that the usual auto-pause decides. A copy stays on the device, so the league is there at the next start. */
(function (root) {
  "use strict";
  var KEY = "BB_NEW_LEAGUES_V1", NEED = 100, joined = {};
  function good(x) { return !!(x && /^[1-9]\d{0,7}$/.test(String(x.ut)) && typeof x.name === "string" && x.name.trim() && x.name.length <= 90 && (x.periods === 2 || x.periods === 4) && Array.isArray(x.sids) && x.sids.length && x.sids.every(function (s) { return Number.isInteger(s) && s > 0; })); }
  function add(list) {
    var all = typeof SR_LEAGUES === "object" && SR_LEAGUES, sel = document.getElementById("leagueSelect"), n = 0; if (!all || !sel || !Array.isArray(list)) return 0;
    var group = null; list.filter(good).slice(0, 60).forEach(function (x) {
      var key = "sr_" + x.ut, own = Object.keys(all).some(function (k) { return k !== key && (all[k].ut || []).map(Number).indexOf(Number(x.ut)) >= 0; }); if (own) return; /* a league of the app's own list keeps its number */
      if (joined[key]) { x.sids.forEach(function (s) { if (all[key].sids.indexOf(s) < 0) all[key].sids.unshift(s); }); return; }
      joined[key] = { periods: x.periods, basis: "VERIFIED", source: "results" }; all[key] = { ut: [Number(x.ut)], sids: x.sids.slice() }; if (typeof LEAGUE_REGULATION_MINUTES === "object") LEAGUE_REGULATION_MINUTES[key] = 40;
      group = group || document.getElementById("bbNewLeagues"); if (!group) { group = document.createElement("optgroup"); group.id = "bbNewLeagues"; group.label = "── New ──────────────────"; sel.appendChild(group); }
      var o = document.createElement("option"); o.value = key; o.textContent = x.name.trim(); group.appendChild(o); n++;
    }); return n;
  }
  function take(list) { if (!Array.isArray(list)) return 0; var n = add(list); try { localStorage.setItem(KEY, JSON.stringify(list.filter(good).slice(0, 60))); } catch (_full) {} return n; }
  /* why a league may not give a pick yet, or null; done: its settled lines */
  function hold(league, done) { var k = String(league || "").toLowerCase(); if (!/^sr_\d+$/.test(k)) return null; var n = Number(done) || 0; return n >= NEED ? null : "new league, " + n + " of " + NEED + " lines settled; it is predicted in shadow until then"; }
  root.bbNewLeagues = { take: take, hold: hold, format: function (k) { return Object.prototype.hasOwnProperty.call(joined, k) ? joined[k] : null; }, keys: function () { return Object.keys(joined); } };
  try { add(JSON.parse(localStorage.getItem(KEY) || "[]")); } catch (_none) {}
})(window);
