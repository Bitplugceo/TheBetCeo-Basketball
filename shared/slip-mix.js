/* === SLIP-MIX BEGIN === */
/* Design (owner's order of 30 Dec 2026): the engine looks at every game of all chosen leagues together and puts the picks that go best together on one slip. The same text in all six engines.
   Strong picks come first. Each time a league or a market stands on the slip already, another pick of it counts one point of chance less: a league or a market the engine reads wrong goes wrong in several
   games at once. So of picks that are nearly as good the one of another league or another market is taken, and of one game the market that fits the others best. Kickoff keeps the order of the starts.
   EV, off or on: EV is what a pick brings on average for each 1 that is staked: chance x price - 1. On, a pick needs a price the engine knows and an EV of at least the chosen level, and what pays best for
   its chance comes first. A pick without a known price has no EV: it is left out, never guessed. No price is shown (the price rule stays). */
(function (root, make) { var m = make(); if (typeof module === "object" && module.exports) module.exports = m; root.SlipMix = m; })(typeof window !== "undefined" ? window : globalThis, function () {
  "use strict";
  var LEVELS = ["OFF", "0", "3", "5", "10"], REPEAT = 0.01, ORDERED = 60;
  function num(v) { return typeof v === "number" && isFinite(v) ? v : NaN; }
  function level(v) { v = String(v == null ? "" : v).toUpperCase(); return LEVELS.indexOf(v) >= 0 ? v : "OFF"; }
  /* p: the win chance without the part that ends level, 0 to 1 (as in the price rule); push: the chance that the stake comes back */
  function ev(p, price, push) { var c = num(p), o = num(price), b = num(push); return c > 0 && c <= 1 && o > 1 && o < 1000 ? (1 - (b > 0 && b < 1 ? b : 0)) * (c * o - 1) : NaN; }
  function allows(x, lv) { lv = level(lv); return lv === "OFF" || ev(x.p, x.price, x.push) >= Number(lv) / 100 - 1e-9; }
  function worth(x, lv) { return !allows(x, lv) ? NaN : level(lv) === "OFF" ? num(x.p) : num(x.p) * (1 + ev(x.p, x.price, x.push)); }
  /* pool: [{ game, league, market, p, price, push }] in the engine's own order: of two equals the first is taken. Returns the places in the pool of the picks for the slip, one of each game */
  function pick(pool, legs, lv) {
    var n = Math.max(0, Math.floor(Number(legs)) || 0), out = [], games = {}, L = {}, M = {}, w = pool.map(function (x) { return worth(x, lv); });
    while (out.length < n) {
      var best = -1, top = -Infinity;
      for (var i = 0; i < pool.length; i++) { if (!(w[i] > 0) || games["g" + pool[i].game]) continue; var v = w[i] - REPEAT * ((L["l" + pool[i].league] || 0) + (M["m" + pool[i].market] || 0)); if (v > top + 1e-9) { top = v; best = i; } }
      if (best < 0) break; var y = pool[best]; out.push(best); games["g" + y.game] = 1; L["l" + y.league] = (L["l" + y.league] || 0) + 1; M["m" + y.market] = (M["m" + y.market] || 0) + 1;
    }
    return out;
  }
  /* the rows of Auto Parlay: groups [{ g, picks, main, backups }] in the engine's own order. The slip stands at the top, then the other games, last (off) what the EV leaves out */
  function table(groups, legs, lv, byTime) {
    var pool = [], first = [], rest = [], off = [];
    groups.forEach(function (gr, i) {
      var can = gr.picks.filter(function (x) { var k = x.book; return x === gr.main || !(Number(x.rank) < Number(gr.main.rank)) && !!(k && k.eventId && k.marketId && k.outcomeId); }); /* a pick of a market that is still being tested never takes the place of a real play (football: rank) */
      can.sort(function (a, b) { return Number(b === gr.main) - Number(a === gr.main); }).forEach(function (x) {
        var own = Number(x.evp != null ? x.evp : x.pAdj != null ? x.pAdj : x.win); pool.push({ i: i, x: x, game: i, league: String(gr.g.league || ""), market: String(x.marketKey || "").toLowerCase(), p: own, price: Number(x.paid), push: Number(x.pPush) || 0 });
      });
    });
    function take(gr, x) { if (gr.main !== x) { gr.main = x; gr.backups = gr.picks.filter(function (y) { return y !== x; }); } }
    if (!byTime) pick(pool, Math.max(Number(legs) || 0, ORDERED), lv).forEach(function (k) { var gr = groups[pool[k].i]; take(gr, pool[k].x); gr.done = 1; first.push(gr); });
    groups.forEach(function (gr, i) {
      if (gr.done) { delete gr.done; return; } if (level(lv) === "OFF") { rest.push(gr); return; }
      var own = pool.filter(function (y) { return y.i === i && worth(y, lv) > 0; }).sort(function (a, b) { return worth(b, lv) - worth(a, lv); })[0];
      if (own) { take(gr, own.x); rest.push(gr); } else { gr.off = 1; off.push(gr); }
    });
    return first.concat(rest, off);
  }
  function said(off, lv) { return level(lv) === "OFF" ? "" : " · EV " + level(lv) + "%+" + (off ? " leaves out " + off + (off === 1 ? " game" : " games") : ""); }
  return { LEVELS: LEVELS, REPEAT: REPEAT, level: level, ev: ev, allows: allows, worth: worth, pick: pick, table: table, said: said };
});
/* === SLIP-MIX END === */
