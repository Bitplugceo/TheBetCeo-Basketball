/* PART of index.html. Inside bbEdgeLabModule, piece 3 of 5. */
async function captureClosing() {
if (capBusy || document.hidden || navigator.onLine === false) return capLast;
if (typeof AppState === "undefined" || !AppState.tracker || !AppState.tracker.state) return capLast;
if (typeof bbSportyFetchEvent !== "function" || typeof bbSportyResolveField !== "function") return capLast;
capBusy = true;
var captured = 0, tried = 0, waiting = 0;
try {
var now = Date.now(), groups = new Map;
(AppState.tracker.state.activePicks || []).forEach(function(p) {
if (!p || String(p.resultStatus || "pending").toLowerCase() !== "pending") return;
var mk = lc(p.marketKey);
if (mk === "handicap" ? !sideDir(p) : !CLV_FIELD[mk] || !pickSide(p)) return;
if (num(p.closingLine) != null && !p.closingAt) return;
var ko = typeof safeParseDate === "function" ? safeParseDate(p.eventDate) : Date.parse(p.eventDate);
if (!ko) return;
var mins = (ko - now) / 6e4;
if (mins <= .5) return;
if (mins > CLV_WINDOW_MIN) {
waiting++;
return;
}
if (now - (Number(p.closingAt) || 0) < CLV_MIN_GAP_MS) return;
var gk = String(p.sportyEventId || p.eventId || p.homeTeam + "|" + p.awayTeam) + "|" + ko;
if (!groups.has(gk)) groups.set(gk, {
key: gk,
ko: ko,
picks: []
});
groups.get(gk).picks.push(p);
});
/* the games asked longest ago first, so that none stands in the way of the others */
var list = Array.from(groups.values()).sort(function(a, b) {
return (capAsked.get(a.key) || 0) - (capAsked.get(b.key) || 0) || a.ko - b.ko;
}).slice(0, CLV_MAX_EVENTS);
capAsked.forEach(function(_at, k) {
if (!groups.has(k) && now - _at > 6 * 36e5) capAsked.delete(k);
});
for (var gi = 0; gi < list.length; gi++) {
var g = list[gi], first = g.picks[0];
capAsked.set(g.key, Date.now());
tried++;
var ev = null;
try {
ev = await loadEvent(first, g.ko);
} catch (e) {
ev = null;
}
if (!ev) { g.picks.forEach(function(p) { if (!p.closingReceipt) p.closingReceipt = { v: 1, status: "PRICE_MISSING", reason: "EVENT_REFUSED_OR_MISSING", book: "unknown", marketKey: lc(p.marketKey), capturedAt: Date.now(), sourceRoute: "closing-capture" }; }); continue; }
var parsed = parseLines(ev.data, first.league), stamp = Date.now();
g.picks.forEach(function(p) {
var mk2 = lc(p.marketKey), lp = num(bbPublishedLine(p));
var closeLine = null, side = "", closePrice = null, closeOpp = null, closeMarketId = null, closeSpecifier = null, closeOutcomeId = null, closeMain = null;
if (lp == null) return;
if (mk2 === "handicap") {
side = sideDir(p);
if (!side || typeof bbSportyHandicapLadder !== "function") return;
var lad = bbSportyHandicapLadder(ev.data.markets, ev.data.homeTeamName, ev.data.awayTeamName).filter(function(c) {
return c.suspended !== true && Number.isFinite(Number(c.line)) && Number.isFinite(c.score);
});
if (!lad.length) return;
var bal = lad.reduce(function(a, c) {
return c.score < a.score ? c : a;
}, lad[0]);
closeLine = ev.swapped ? -Number(bal.line) : Number(bal.line);
closePrice = side === "home" ? (ev.swapped ? bal.awayPrice : bal.homePrice) : (ev.swapped ? bal.homePrice : bal.awayPrice);
closeOpp = side === "home" ? (ev.swapped ? bal.homePrice : bal.awayPrice) : (ev.swapped ? bal.awayPrice : bal.homePrice);
closeMarketId = bal.mid || "223"; closeSpecifier = bal.specifier || null; closeOutcomeId = bal.hids ? bal.hids[ev.swapped ? (side === "home" ? "away" : "home") : side] : null; closeMain = true;
} else {
var fid = CLV_FIELD[mk2];
if (ev.swapped && CLV_SWAP[fid]) fid = CLV_SWAP[fid];
var r = parsed[fid];
if (!r || num(r.line) == null) return;
side = pickSide(p);
closeLine = Number(r.line);
closePrice = side === "OVER" ? r.over : r.under;
closeOpp = side === "OVER" ? r.under : r.over;
closeMarketId = r.mid || null; closeSpecifier = r.specifier || null; closeOutcomeId = r.oids ? r.oids[side.toLowerCase()] : (side === "OVER" ? "12" : "13"); closeMain = true;
}
var closeBook = typeof bbReceiptBook === "function" ? bbReceiptBook(ev.data && ev.data._bbProvider) : "unknown";
var closeReceipt = typeof bbMakePriceReceipt === "function" ? bbMakePriceReceipt({ book: closeBook, marketKey: mk2, marketId: closeMarketId, specifier: closeSpecifier, outcomeId: closeOutcomeId, side: String(side || "").toLowerCase(), line: closeLine, price: closePrice, oppositePrice: closeOpp, mainLine: closeMain, quoteAt: Number(ev.data && ev.data._bbFetchedAt) || stamp, sourceRoute: String(ev.data && ev.data._bbProvider || "closing-capture"), eventId: String(p.eventId || ""), reason: "CLOSING_PRICE_NOT_PUBLISHED" }) : null;
var minsToTip = Math.max(0, Math.round((g.ko - stamp) / 6e4));
if (closeReceipt) closeReceipt.validity = minsToTip <= CLV_FRESH_MIN ? "FRESH" : minsToTip <= CLV_WINDOW_MIN ? "WINDOW" : "STALE";
