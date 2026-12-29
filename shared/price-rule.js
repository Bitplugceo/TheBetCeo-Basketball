/* === PRICE-RULE BEGIN === */
/* the same text in the five engines that predict lines: shared/price-rule.js */
/* Design (owner's order of 29 Dec 2026): when the bookmaker shows a price it is kept and used, and it is known to the engine only: no page shows it.
   A pick whose own win chance does not pay for itself at that price (chance times price below 1) is NO PLAY. A pick without a price is made as always.
   chance: the win chance without the part that ends level, 0 to 1; list(): every open price of one game, by market, line and side */
(function (root, make) { var m = make(); if (typeof module === "object" && module.exports) module.exports = m; root.PriceRule = m; })(typeof window !== "undefined" ? window : globalThis, function () {
  "use strict";
  var WHY = "The bookmaker pays too little for this pick: at its own win chance it would lose money over time.";
  function price(v) { var n = typeof v === "number" || typeof v === "string" && v.trim() ? Number(v) : NaN; return n > 1 && n < 1000 ? n : null; }
  function shut(v) { return v === false || String(v) === "0" || String(v).toLowerCase() === "false"; }
  function keeps(chance, paid) { var c = typeof chance === "number" ? chance : NaN, p = price(paid); return p === null || !(c > 0 && c <= 1) || c * p >= 1 - 1e-9; }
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
  return { WHY: WHY, price: price, keeps: keeps, list: list, of: of };
});
/* === PRICE-RULE END === */
