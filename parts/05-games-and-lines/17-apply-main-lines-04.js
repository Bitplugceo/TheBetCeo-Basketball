/* PART of index.html. */
function bbWouPrice(e, line, text) {
var none = function(reason, side) { return { side: side || "", reason: reason, price: null, marketId: null, specifier: null, outcomeId: null, from: null }; }, a = /\bTEAM A\b/.test(text), b = /\bTEAM B\b/.test(text), over = /\bOVER\b/.test(text), under = /\bUNDER\b/.test(text);
if (a === b || over === under) return none("SIDE_UNKNOWN"); var side = (a ? "home" : "away") + "_" + (over ? "over" : "under"), rows = (Array.isArray(e.more) ? e.more : []).filter(function(m) { return m && String(m.id) === "292"; }); if (!rows.length) return none("MARKET_NOT_IN_STASH", side);
var m = rows.filter(function(x) { var t = /total=(-?[\d.]+)/.exec(String(x.specifier || "")); return !!t && Math.abs(Number(t[1]) - line) < 1e-6; })[0]; if (!m) return none("LINE_NOT_IN_LADDER", side);
var first = a !== (e.swapped === true), id = String(973 + (over ? 0 : 2) + (first ? 0 : 1)), price = PriceRule.of(PriceRule.list([m]), "292", m.specifier, id);
return { side: side, reason: "PRICE_NOT_PUBLISHED", price: price, marketId: "292", specifier: String(m.specifier || ""), outcomeId: id, from: m };
}
/* Price receipt (owner's order of 30 Dec 2026): every pick keeps the book, market,
   line, both prices and quote time it was made against, or PRICE_MISSING with the
   reason. Engine-only: no page shows it (locked #32). Since her order of 31 Dec 2026
   a pick without a price is NO PLAY. */
function bbReceiptBook(provider) {
var p = String(provider || "").toLowerCase();
if (p.indexOf("sporty") >= 0) return "sportybet";
return p || "unknown";
}
function bbReceiptScope(marketKey) {
var mk = String(marketKey || "").toLowerCase();
if (mk === "ft" || mk === "handicap" || mk === "w_ou") return "full_game";
if (mk === "h1" || mk.indexOf("h1_") === 0) return "first_half";
if (mk === "h2") return "second_half";
var q = /^q([1-4])/.exec(mk); if (q) return "quarter_" + q[1];
if (mk === "hq") return "highest_quarter";
if (mk === "lq") return "lowest_quarter";
return mk || "unknown";
}
/* LOCKED NOTE #92: fixed for good, do not review or change. See LOCKED-NOTES.md. */
function bbMakePriceReceipt(x) {
var now = Date.now(), quoteAt = Number(x && x.quoteAt) > 0 ? Number(x.quoteAt) : null;
var price = PriceRule.price(x && x.price), opposite = PriceRule.price(x && x.oppositePrice);
return {
v: 1,
status: price !== null ? "PRICED" : "PRICE_MISSING",
reason: price !== null ? null : String(x && x.reason || "PRICE_NOT_PUBLISHED"),
book: String(x && x.book || "unknown"),
marketKey: String(x && x.marketKey || ""),
scope: bbReceiptScope(x && x.marketKey),
marketId: x && x.marketId != null && String(x.marketId) !== "" ? String(x.marketId) : null,
specifier: x && x.specifier ? String(x.specifier) : null,
outcomeId: x && x.outcomeId != null ? String(x.outcomeId) : null,
side: String(x && x.side || ""),
line: Number.isFinite(Number(x && x.line)) && x && x.line != null ? Number(x.line) : null,
price: price,
oppositePrice: opposite,
mainLine: x && typeof x.mainLine === "boolean" ? x.mainLine : null,
quoteAt: quoteAt,
capturedAt: now,
snapshotAgeMs: quoteAt ? Math.max(0, now - quoteAt) : null,
sourceRoute: String(x && x.sourceRoute || "unknown"),
eventId: String(x && x.eventId || "")
};
}
/* two prices tell something only about the same bet: the same known bookmaker, line and side. A price of another line is another bet */
function bbSameBetPrice(a, b) {
return !!a && !!b && !!a.book && a.book !== "unknown" && a.book === b.book && bbStrictFinite(a.line) && bbStrictFinite(b.line) && Math.abs(Number(a.line) - Number(b.line)) < 1e-6 && (!a.side || !b.side || String(a.side).toLowerCase() === String(b.side).toLowerCase());
}
function bbAttachMissingReceipt(p, reason) {
if (!p || typeof p !== "object") return;
if (p.priceReceipt && p.priceReceipt.status === "PRICED") return;
var text = String(p.pick || p.displayPick || "").toUpperCase();
p.priceReceipt = bbMakePriceReceipt({ book: "unknown", marketKey: p.marketKey, side: /\bOVER\b/.test(text) ? "over" : /\bUNDER\b/.test(text) ? "under" : /\bTEAM A\b/.test(text) ? "home" : /\bTEAM B\b/.test(text) ? "away" : "", line: p.displayLineUsed != null ? p.displayLineUsed : p.line, price: null, oppositePrice: null, quoteAt: null, sourceRoute: "none", reason: reason });
}
