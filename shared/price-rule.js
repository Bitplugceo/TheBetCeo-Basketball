/* === PRICE-RULE BEGIN === */
/* the same text in the five engines that predict lines: shared/price-rule.js */
/* Design (owner's orders of 29 and 31 Dec 2026): when the bookmaker shows a price it is kept and used, and it is known to the engine only: no page shows it.
   A pick stands only when its own win chance times that price is more than 1. A pick without a price is NO PLAY: "any pick without price is NO PLAY".
   chance: the win chance without the part that ends level, 0 to 1; list(): every open price of one game, by market, line and side */
(function (root, make) { var m = make(); if (typeof module === "object" && module.exports) module.exports = m; root.PriceRule = m; })(typeof window !== "undefined" ? window : globalThis, function () {
  "use strict";
  var WHY = "The bookmaker pays too little for this pick: at its own win chance it would not earn money over time.", NO_PRICE = "No bookmaker shows a price for this pick now, so it is no pick.", NO_CHANCE = "The engine has no win chance for this pick, so it is no pick.";
  function price(v) { var n = typeof v === "number" || typeof v === "string" && v.trim() ? Number(v) : NaN; return n > 1 && n < 1000 ? n : null; }
  function shut(v) { return v === false || String(v) === "0" || String(v).toLowerCase() === "false"; }
  /* the least price: a pick at this chance has to be paid better than that. value: what has to stay above it, 0 is break-even (owner, 31 Dec 2026: "minimum price formula binding") */
  function least(chance, value) { var c = typeof chance === "number" ? chance : NaN, v = value === undefined ? 0 : value; return c > 0 && c <= 1 && typeof v === "number" && v >= 0 && v < 10 ? (1 + v) / c : null; }
  /* "": the pick stands; else why it is no pick, in words without a number */
  function stops(chance, paid) { var p = price(paid), m = least(chance); return p === null ? NO_PRICE : m === null ? NO_CHANCE : p > m * (1 + 1e-9) ? "" : WHY; }
  function key(market, spec, outcome) { return [market, String(spec == null ? "" : spec).replace(/&/g, "|"), outcome].join("#"); }
  function list(markets) {
    var out = {};
    (Array.isArray(markets) ? markets : []).forEach(function (m) {
      if (!m || typeof m !== "object" || m.suspended === true || m.derived === true || m.status != null && String(m.status) !== "0") return;
      (Array.isArray(m.outcomes) ? m.outcomes : []).forEach(function (o) {
        var p = o && typeof o === "object" && !shut(o.isActive) && !shut(o.active) && o.id != null ? price(o.paid != null ? o.paid : o.odds) : null;
        if (p !== null) out[key(m._rid != null ? m._rid : m.id, m.specifier, o.id)] = p;
      });
    });
    return out;
  }
  function of(prices, market, spec, outcome) { var k = key(market, spec, outcome); return prices && typeof prices === "object" && Object.prototype.hasOwnProperty.call(prices, k) ? price(prices[k]) : null; }
  return { WHY: WHY, NO_PRICE: NO_PRICE, NO_CHANCE: NO_CHANCE, price: price, least: least, stops: stops, list: list, of: of };
});
/* === PRICE-RULE END === */
