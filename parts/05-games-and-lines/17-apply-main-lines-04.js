/* PART of index.html. */
function bbWouPrice(e, line, text) {
var none = function(reason, side) { return { side: side || "", reason: reason, price: null, marketId: null, specifier: null, outcomeId: null, from: null }; }, a = /\bTEAM A\b/.test(text), b = /\bTEAM B\b/.test(text), over = /\bOVER\b/.test(text), under = /\bUNDER\b/.test(text);
if (a === b || over === under) return none("SIDE_UNKNOWN"); var side = (a ? "home" : "away") + "_" + (over ? "over" : "under"), rows = (Array.isArray(e.more) ? e.more : []).filter(function(m) { return m && String(m.id) === "292"; }); if (!rows.length) return none("MARKET_NOT_IN_STASH", side);
var m = rows.filter(function(x) { var t = /total=(-?[\d.]+)/.exec(String(x.specifier || "")); return !!t && Math.abs(Number(t[1]) - line) < 1e-6; })[0]; if (!m) return none("LINE_NOT_IN_LADDER", side);
var first = a !== (e.swapped === true), id = String(973 + (over ? 0 : 2) + (first ? 0 : 1)), price = PriceRule.of(PriceRule.list([m]), "292", m.specifier, id);
return { side: side, reason: "PRICE_NOT_PUBLISHED", price: price, marketId: "292", specifier: String(m.specifier || ""), outcomeId: id, from: m };
}
