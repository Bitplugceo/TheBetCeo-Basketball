/* PART of index.html. */
function bbBufferLadderOf(markets, q) {
if (!q || q.mid == null || !Array.isArray(markets)) return [];
var mid = String(q.mid), base = String(q.specifier || "").replace(/total=-?[\d.]+/, "total=*");
if (base.indexOf("total=*") < 0) return [];
var mainM = null, near = Infinity;
/* the main line's own market, or, for a .5 line made from a whole number, the market of the line next to it */
markets.forEach(function(m) {
var sp = String(m && m.specifier || ""), mt = /total=(-?[\d.]+)/.exec(sp), off = mt ? Math.abs(Number(mt[1]) - Number(q.line != null ? q.line : (/total=(-?[\d.]+)/.exec(String(q.specifier || "")) || [])[1])) : NaN;
if (m && String(m._rid != null ? m._rid : m.id) === mid && sp.replace(/total=-?[\d.]+/, "total=*") === base && off < near) { near = off; mainM = m; }
});
var seen = {}, out = [];
markets.forEach(function(m) {
/* Design: a fully suspended market still lists its lines, so its own ladder is used; a live market never steps onto a suspended line */
if (!m || String(m._rid != null ? m._rid : m.id) !== mid || m.suspended === true && !(mainM && mainM.suspended === true)) return;
if (typeof bbSportyIsEstimatedMarket === "function" && bbSportyIsEstimatedMarket(m)) return;
var sp = String(m.specifier || "");
if (sp.replace(/total=-?[\d.]+/, "total=*") !== base) return;
var mt = /total=(-?[\d.]+)/.exec(sp), ln = mt ? Number(mt[1]) : NaN;
if (!Number.isFinite(ln) || seen[ln]) return;
seen[ln] = 1;
out.push({ line: ln, specifier: sp });
});
out.sort(function(a, b) { return a.line - b.line; });
return out;
}
const BB_AUTO_MANUAL_ONLY = { teamAQ1Market: 1, teamBQ1Market: 1, hqMarket: 1, lqMarket: 1 };
/* the handicap line of Team A and the price of each side, for the engine only */
function bbHcpPrices(markets, data, swapped) {
try { var h = bbSportyResolveHandicapLine(markets, data.homeTeamName, data.awayTeamName, NaN); if (!h || h.suspended || !Number.isFinite(Number(h.line))) return null;
return { line: swapped ? 0 - h.line : Number(h.line), a: PriceRule.price(swapped ? h.awayPrice : h.homePrice), b: PriceRule.price(swapped ? h.homePrice : h.awayPrice) }; } catch (_e) { return null; }
}
/* the price of each pick at its own line; without a price, or when the price does not pay, it is NO PLAY (shared/price-rule.js). The chance is the one the pick is played on */
function bbPricePass(picks, league) {
var n = 0, now = null, e = null;
if (!Array.isArray(picks)) return 0;
now = bbLineStashNow(league); e = now.e;
if (!e) { picks.forEach(function(p) { bbAttachMissingReceipt(p, now.why); if (p && p.isMore !== true) n += bbPriceStop(p, NaN); }); return n; }
picks.forEach(function(p) {
if (!p || typeof p !== "object" || p.isMore === true) return; /* those bring their own price (parts/08-engine/36-more-markets.js) */
var mk = String(p.marketKey || "").toLowerCase(), play = !/^(NO PLAY|NAN|—|)$/i.test(String(p.pick || p.displayPick || "").trim()), text = String(play ? p.pick || p.displayPick : p.blockedPick || "").toUpperCase();
var ln = Number(p.displayLineUsed != null && p.displayLineUsed !== "" ? p.displayLineUsed : p.line), paid = null, opposite = null, receiptSide = "", outcomeId = null, marketId = null, specifier = null, mainLine = null, reason = "PRICE_NOT_PUBLISHED";
if (!Number.isFinite(ln) || p.line == null) { bbAttachMissingReceipt(p, "LINE_MISSING"); n += bbPriceStop(p, NaN); return; }
if (mk === "handicap") {
var a = /\bTEAM A\b/.test(text), b = /\bTEAM B\b/.test(text);
receiptSide = a && !b ? "home" : b && !a ? "away" : "";
if (!receiptSide) reason = "SIDE_UNKNOWN";
else if (!e.hcp) reason = "HANDICAP_NOT_IN_STASH";
else if (Math.abs(Math.abs(ln) - Math.abs(e.hcp.line)) >= 1e-6) reason = "LINE_NOT_IN_LADDER";
else { paid = a ? e.hcp.a : e.hcp.b; opposite = a ? e.hcp.b : e.hcp.a; marketId = "223"; specifier = "hcp=" + e.hcp.line; mainLine = true; }
} else if (mk === "w_ou") { /* the winner with the total: one price for both together (292), only at exactly this total */
var w = bbWouPrice(e, ln, text); receiptSide = w.side; reason = w.reason; paid = w.price; marketId = w.marketId; specifier = w.specifier; outcomeId = w.outcomeId; mainLine = w.price === null ? null : true;
} else {
var rec = e.lines[BB_BUFFER_MARKETS[mk]], row = rec && (Math.abs(Number(rec.line) - ln) < 1e-6 ? rec : (rec.ladder || []).filter(function(x) { return Math.abs(Number(x.line) - ln) < 1e-6; })[0]), side = /\bOVER\b/.test(text) ? "12" : /\bUNDER\b/.test(text) ? "13" : "";
receiptSide = side === "12" ? "over" : side === "13" ? "under" : "";
if (!rec) reason = "MARKET_NOT_IN_STASH";
else if (!row) reason = "LINE_NOT_IN_LADDER";
else if (!side) reason = "SIDE_UNKNOWN";
else {
paid = PriceRule.of(e.prices, rec.marketId, row.specifier, side);
opposite = PriceRule.of(e.prices, rec.marketId, row.specifier, side === "12" ? "13" : "12");
marketId = String(rec.marketId == null ? "" : rec.marketId); specifier = String(row.specifier || ""); outcomeId = side; mainLine = row === rec;
}
}
p.paid = paid;
var from = mk === "handicap" ? e.hcpFrom : mk === "w_ou" ? w.from : rec; /* each line knows its bookmaker and the time it was read */
p.priceReceipt = bbMakePriceReceipt({ book: from && from.book ? bbReceiptBook(from.book) : bbReceiptBook(e.provider), marketKey: mk, marketId: marketId, specifier: specifier, outcomeId: outcomeId, side: receiptSide, line: ln, price: paid, oppositePrice: opposite, mainLine: mainLine, quoteAt: Number(from && (from.quoteAt || from.book && from.at)) || Number(e.at) || null, sourceRoute: String(e.provider || "line-stash"), eventId: String(e.eventId || ""), reason: reason });
p.shadowPrice = null; if (paid === null && typeof bbShadowPrice === "function") { try { p.shadowPrice = bbShadowPrice(e, mk, ln, text); } catch (_sp) {} }
var push = Number(p.pushProbability) || 0, own = p.bbCentreOn !== true && bbStrictFinite(p.bbEvOldWin) ? Number(p.bbEvOldWin) : bbStrictFinite(p.winProbability) ? Number(p.winProbability) / Math.max(1e-9, 1 - push) : NaN;
n += bbPriceStop(p, own); bbValueLetter(p, own);
});
return n;
}
/* Design (owner's yes of 31 December 2026 to the plan): with the honest chance the letter says what the pick is worth at its price and how sure that is, no longer how often it should come: A stays worth
   its price even at the low end of the chance, B is worth 2% or more, C less. In 11,059 past NBA picks the letters of the bare chance said nothing: A brought back 92.6, B 100.0, C 94.7 of 100 */
function bbValueLetter(p, own) {
if (!p || p.bbCentreOn !== true || /^(NO PLAY|NAN|—|)$/i.test(String(p.pick || p.displayPick || "").trim())) return ""; var paid = PriceRule.price(p.paid); if (paid === null || !Number.isFinite(own) || typeof bbSetFinalConfidenceGrade !== "function") return "";
return bbSetFinalConfidenceGrade(p, bbStrictFinite(p.bbChanceLow) && Number(p.bbChanceLow) * paid > 1 ? "A" : own * paid >= 1.02 ? "B" : "C");
}
/* Owner decision 1 Jan 2027 (option 3, basketball only): the value door is lowered, not removed. A pick stands when chance x price > 0.92
   (was > 1, which with the centred chance made everything NO PLAY). No price is still NO PLAY, price is still never shown.
   The shared price rule in other engines is untouched. */
const BB_VALUE_FLOOR = 0.92;
function bbValueStops(own, paid) {
if (PriceRule.price(paid) === null) return PriceRule.NO_PRICE;
if (!(typeof own === "number" && own > 0 && own <= 1)) return PriceRule.NO_CHANCE;
return own * PriceRule.price(paid) > BB_VALUE_FLOOR ? "" : PriceRule.WHY;
}
/* 1: it was a pick, and its price stops it */
function bbPriceStop(p, own) {
if (!p || /^(NO PLAY|NAN|—|)$/i.test(String(p.pick || p.displayPick || "").trim())) return 0;
var why = bbValueStops(own, p.paid); if (!why) return 0;
p.blockedPick = p.pick; p.pick = "NO PLAY"; p.displayPick = "NO PLAY"; p.bufferedPickText = "NO PLAY"; p.predictionText = "NO PLAY"; p.noPlayReason = why; p.whyPick = why;
p.isLock = false; p.lockRestricted = true; p.status = "NO PLAY"; p.noPlay = true; p.note = null; p.intelligenceNote = null; p.reconNote = null;
if (typeof bbSetFinalConfidenceGrade === "function") bbSetFinalConfidenceGrade(p, null);
return 1;
}
/* the words of a winner-and-total pick, "TEAM A & OVER" with TEAM A as the home team; "" when the team or the side is not said */
function bbWouWords(p) {
var all = [p && p.sel, p && p.originalPredictionText, p && p.pick].map(function(x) { return /\bTEAM ([AB])\b\s*&\s*(OVER|UNDER)\b/i.exec(String(x == null ? "" : x)); }).filter(Boolean)[0];
if (all) return "TEAM " + all[1].toUpperCase() + " & " + all[2].toUpperCase();
var s = String(p && p.side || "").toLowerCase(), t = /^(home|team_a|a)$/.test(s) ? "A" : /^(away|team_b|b)$/.test(s) ? "B" : "", d = /&\s*(OVER|UNDER)\b/i.exec(String(p && p.pick || "")) || /^(over|under)$/i.exec(String(p && p.wouDir || ""));
return t && d ? "TEAM " + t + " & " + d[1].toUpperCase() : "";
}
/* what SportyBet books it with, out of the lines of now: only at exactly this total and only when both together have a price; turned: the bookmaker names the away team first */
function bbWouBook(ev, turned, line, words) {
var w = bbWouPrice({ more: ev && ev.more, swapped: turned === true }, Number(line), String(words || "")), id = (/(\d{1,12})$/.exec(String(ev && (ev.sbEventId || ev.eventId || ev.id) || "")) || [])[1];
return w.price !== null && id ? { eventId: "sr:match:" + id, marketId: w.marketId, specifier: w.specifier, outcomeId: w.outcomeId } : null;
}
/* winner and total in one bet: 973 home and over, 974 away and over, 975 home and under, 976 away and under */
