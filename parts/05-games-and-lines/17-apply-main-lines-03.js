/* PART of index.html. */
/* Owner 1 Jan 2027: parsed lines can carry synthetic/alt ids (__q236_1,
   __desc_68, 60018) while the SportyBet catalogue carries canonical ids
   (236 quarternr=1, 68). Matching raw ids made offered markets read
   "Not offered on SportyBet" (Raptors 1H/Team B 1H/Q1/Q2). Canonicalise. */
function bbCanonMarketId(mid, specifier) {
var id = String(mid == null ? "" : mid), spec = bbCanonSpec(specifier || "");
var q = /^__q236_([1-4])$/.exec(id); if (q) return { id: "236", spec: spec.indexOf("quarternr=") < 0 ? bbCanonSpec("quarternr=" + q[1] + "|" + spec) : spec };
var d = /^__desc_(.+)$/.exec(id); if (d) { var inner = d[1]; var qx = { __qx_h2: "90", __qx_hq: "1193", __qx_lq: "1195" }; if (qx[inner]) return { id: qx[inner], spec: spec }; var qq = /^__qx_q([1-4])$/.exec(inner); if (qq) return { id: "236", spec: spec.indexOf("quarternr=") < 0 ? bbCanonSpec("quarternr=" + qq[1] + "|" + spec) : spec }; var qa = /^__qx_q1([ab])$/.exec(inner); if (qa) return { id: qa[1] === "a" ? "756" : "757", spec: spec.indexOf("quarternr=") < 0 ? bbCanonSpec("quarternr=1|" + spec) : spec }; return bbCanonMarketId(inner, spec); }
var alt = { "18": "225", "19": "227", "20": "228", "60018": "68", "1068": "68", "60019": "69", "60020": "70" };
return { id: alt[id] || id, spec: spec };
}
function bbBufferLadderOf(markets, q) {
if (!q || q.mid == null || !Array.isArray(markets)) return [];
var _canon = bbCanonMarketId(q.mid, q.specifier), mid = _canon.id, base = _canon.spec.replace(/total=-?[\d.]+/, "total=*");
if (base.indexOf("total=*") < 0) return [];
var mainM = null, near = Infinity;
/* the main line's own market, or, for a .5 line made from a whole number, the market of the line next to it */
markets.forEach(function(m) {
var sp = String(m && m.specifier || ""), mt = /total=(-?[\d.]+)/.exec(sp), off = mt ? Math.abs(Number(mt[1]) - Number(q.line != null ? q.line : (/total=(-?[\d.]+)/.exec(String(q.specifier || "")) || [])[1])) : NaN;
if (m && bbCanonMarketId(m._rid != null ? m._rid : m.id, m.specifier).id === mid && bbCanonSpec(sp).replace(/total=-?[\d.]+/, "total=*") === base && off < near) { near = off; mainM = m; }
});
var seen = {}, out = [];
markets.forEach(function(m) {
/* Design: a fully suspended market still lists its lines, so its own ladder is used; a live market never steps onto a suspended line */
if (!m || bbCanonMarketId(m._rid != null ? m._rid : m.id, m.specifier).id !== mid || m.suspended === true && !(mainM && mainM.suspended === true)) return;
if (typeof bbSportyIsEstimatedMarket === "function" && bbSportyIsEstimatedMarket(m)) return;
var sp = String(m.specifier || "");
if (bbCanonSpec(sp).replace(/total=-?[\d.]+/, "total=*") !== base) return;
var mt = /total=(-?[\d.]+)/.exec(sp), ln = mt ? Number(mt[1]) : NaN;
if (!Number.isFinite(ln) || seen[ln]) return;
seen[ln] = 1;
out.push({ line: ln, specifier: bbCanonSpec(sp), sporty: m.sporty === true, sportyMarket: m.sportyMarket === true, sportyStale: m.sportyStale === true });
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
if (!e) { picks.forEach(function(p) { p.sportyListed=false; p.sportyStale=true; if (p && p.isMore !== true) n += bbPriceStop(p, NaN); }); return n; }
picks.forEach(function(p) {
if (!p || typeof p !== "object" || p.isMore === true) return; /* those bring their own price (parts/08-engine/36-more-markets.js) */
var mk = String(p.marketKey || "").toLowerCase(), play = !/^(NO PLAY|NAN|—|)$/i.test(String(p.pick || p.displayPick || "").trim()), text = String(play ? p.pick || p.displayPick : p.blockedPick || "").toUpperCase();
var ln = Number(p.displayLineUsed != null && p.displayLineUsed !== "" ? p.displayLineUsed : p.line), paid = null, opposite = null, receiptSide = "", outcomeId = null, marketId = null, specifier = null, mainLine = null, reason = "PRICE_NOT_PUBLISHED";
if (!Number.isFinite(ln) || p.line == null) { p.sportyListed=false; n += bbPriceStop(p, NaN); return; }
if (mk === "handicap") {
var a = /\bTEAM A\b/.test(text), b = /\bTEAM B\b/.test(text);
receiptSide = a && !b ? "home" : b && !a ? "away" : "";
if (!receiptSide) reason = "SIDE_UNKNOWN";
else if (!e.hcp) reason = "HANDICAP_NOT_IN_STASH";
else if (Math.abs(Math.abs(ln) - Math.abs(e.hcp.line)) >= 1e-6) reason = "LINE_NOT_IN_LADDER";
else { paid = a ? e.hcp.a : e.hcp.b; opposite = a ? e.hcp.b : e.hcp.a; marketId = "223"; specifier = "hcp=" + e.hcp.line; mainLine = true; }
} else if (mk === "w_ou") { /* the winner with the total: one price for both together (292), only at exactly this total */
var w = bbWouNear(e, ln, text); receiptSide = w.side; reason = w.reason; paid = w.price; marketId = w.marketId; specifier = w.specifier; outcomeId = w.outcomeId; mainLine = w.price === null ? null : true;
} else {
var rec = e.lines[BB_BUFFER_MARKETS[mk]], ownHalf = !!rec && bbHalfOfWhole(rec.line, ln, /\bOVER\b/.test(text)), row = rec && (ownHalf || Math.abs(Number(rec.line) - ln) < 1e-6 ? rec : (rec.ladder || []).filter(function(x) { return Math.abs(Number(x.line) - ln) < 1e-6; })[0]), side = /\bOVER\b/.test(text) ? "12" : /\bUNDER\b/.test(text) ? "13" : "";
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
var from = mk === "handicap" ? e.hcpFrom : mk === "w_ou" ? w.from : rec; /* each line knows its bookmaker and the time it was read */
p.paid = null; p.priceReceipt = null; p.shadowPrice = null;
/* exact line offered on SportyBet: for a ladder line its own flag, not the main line's */
var _hcpSpec = mk === "handicap" && from ? /hcp=(-?[\d.]+)/.exec(String(from.specifier || "")) : null;
var _ladRow = rec && (rec.ladder || []).filter(function(x) { return x && Math.abs(Number(x.line) - ln) < 1e-6; })[0];
p.mainLineOnly = mk === "handicap" || mk === "w_ou" || !rec || ownHalf || Math.abs(Number(rec.line) - ln) < 1e-6;
p.sportyListed = mk === "handicap" ? !!(from && from.sporty && (!_hcpSpec || bbHalfOfWhole(e.swapped === true ? 0 - Number(_hcpSpec[1]) : Number(_hcpSpec[1]), ln, b || e.swapped === true) || Math.abs(Math.abs(Number(_hcpSpec[1])) - Math.abs(ln)) < 1e-6))
  : mk === "w_ou" ? !!(from && from.sporty)
  : !!(row && row.sporty) || !!(_ladRow && _ladRow.sporty) || !!(row === rec && rec && rec.sporty);
p.sportyMarketListed = p.sportyListed || !!(rec && (rec.sportyMarket || (rec.ladder || []).some(function(x) { return x && (x.sporty || x.sportyMarket); }))) || !!(from && (from.sporty || from.sportyMarket));
p.sportyStale = !p.sportyMarketListed && !!((rec && rec.sportyStale) || (row && row.sportyStale) || (from && from.sportyStale));
var push = Number(p.pushProbability) || 0, own = p.bbCentreOn !== true && bbStrictFinite(p.bbEvOldWin) ? Number(p.bbEvOldWin) : bbStrictFinite(p.winProbability) ? Number(p.winProbability) / Math.max(1e-9, 1 - push) : NaN;
n += bbSportyMarketStop(p, reason);
});
return n;
}
/* the owner's rule #5, and his word of 2 January 2027 that SportyBet always gives the .5 line beside a whole number: 155 is played as OVER 154.5 or UNDER 155.5, handicap -6 as Team A -5.5 or Team B +6.5.
   Before the side has its own line every pick stands on the .5 line above (155.5, -5.5). low: this side takes the .5 line below; a handicap of a bookmaker that names the teams the
   other way round stands there first. All lines seen from Team A */
function bbHalfOfWhole(whole, line, low) {
if (whole == null || whole === "" || !Number.isInteger(Number(whole))) return false;
var by = Number(line) - Number(whole);
return Math.abs(by - .5) < 1e-6 || low === true && Math.abs(by + .5) < 1e-6;
}
/* Winner & Total at the whole number a .5 line was made from */
function bbWouNear(e, ln, text) {
var w = bbWouPrice(e, ln, text), low = /\bOVER\b/.test(text);
if (w.from) return w;
return [ ln - .5, ln + .5 ].filter(function(n) { return bbHalfOfWhole(n, ln, low); }).map(function(n) { return bbWouPrice(e, n, text); }).filter(function(x) { return !!x.from; })[0] || w;
}
/* Owner 1 Jan 2027: odds/price deleted. Market must be listed on SportyBet (fresh catalogue in stash); not listed/stale/absent = NO PLAY that market only. Bangbet supplies lines, booking code is Bangbet. */
function bbSportyMarketStop(p, reason) {
if (!p || /^(NO PLAY|NAN|—|)$/i.test(String(p.pick || p.displayPick || "").trim())) return 0;
if (p.mainLineOnly === false) { /* owner: main/mid line only, no alternate low lines */ }
else if (p.sportyListed === true) return 0; /* exact line offered on SportyBet: the pick stands, whatever the old price reason was */
var why = p.mainLineOnly === false ? "Not the main line" : p.sportyListed === true || p.sportyMarketListed === true ? "Line not available on SportyBet for this market" : p.sportyStale === true ? "SportyBet catalogue is stale or missing, so this market was not checked" : "Not offered on SportyBet";
p.blockedPick = p.pick; p.pick = "NO PLAY"; p.displayPick = "NO PLAY"; p.bufferedPickText = "NO PLAY"; p.predictionText = "NO PLAY"; p.noPlayReason = why; p.whyPick = why;
p.isLock = false; p.lockRestricted = true; p.status = "NO PLAY"; p.noPlay = true; p.note = null; p.intelligenceNote = null; p.reconNote = null;
/* Model Grade stays: it is the model's grade, not missing (NaN only when truly unrated) */
return 1;
}
function bbPriceStop(p, own) { return bbSportyMarketStop(p, "PRICE_NOT_PUBLISHED"); }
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
