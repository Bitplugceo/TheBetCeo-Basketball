/* PART of index.html. */
/* Shadow price (owner's order of 30 Dec 2026): a pick whose own bookmaker shows no price gets the price of another bookmaker at exactly the same line and side,
   with that bookmaker's name and the time of the price. For the measurement only: it never changes a line, a pick or p.paid, and no page shows it (locked #46). */
var BB_EXTRA_PRICE_TTL = 10 * 60e3, BB_EXTRA_PRICE_MAX_AGE = 90 * 60e3;
var BB_EXTRA_MARKETS = { ft: "225", h1: "68", h2: "90", q1: "236:1", q2: "236:2", q3: "236:3", q4: "236:4", hq: "1193", lq: "1195", team_a: ["227", "228"], team_b: ["228", "227"], h1_team_a: ["69", "70"], h1_team_b: ["70", "69"] };
function bbLoadExtraPrices(eventId, home, away) {
var id = String(eventId || ""), all = window.__bbExtraPrices = window.__bbExtraPrices || {}, had = all[id];
if (!id || typeof fetch !== "function" || had && Date.now() - had.at < BB_EXTRA_PRICE_TTL) return;
var mine = all[id] = { at: Date.now(), books: had ? had.books : null };
var keys = Object.keys(all); if (keys.length > 60) keys.sort(function(a, b) { return all[a].at - all[b].at; }).slice(0, keys.length - 60).forEach(function(k) { delete all[k]; });
fetch(bbWorkerBase() + "/sporty/prices?id=" + encodeURIComponent(id) + "&h=" + encodeURIComponent(home || "") + "&a=" + encodeURIComponent(away || ""), { cache: "no-store", signal: typeof AbortSignal === "function" && AbortSignal.timeout ? AbortSignal.timeout(12e3) : undefined }).then(function(r) { return r.ok ? r.json() : null; }).then(function(js) {
if (js && js.ok === true && Array.isArray(js.books)) mine.books = js.books; else mine.at -= BB_EXTRA_PRICE_TTL - 60e3; /* no answer: asked again after a minute at the earliest */
}).catch(function() { mine.at -= BB_EXTRA_PRICE_TTL - 60e3; });
}
/* e: the kept lines of the game; mk, line, text: the pick */
function bbShadowPrice(e, mk, line, text) {
var none = function(reason) { return { v: 1, status: "PRICE_MISSING", reason: reason }; };
var kept = window.__bbExtraPrices && window.__bbExtraPrices[String(e && e.eventId)], books = kept && kept.books, now = Date.now(); if (!Array.isArray(books)) return none("NOT_LOADED");
if (!books.length) return none("NO_OTHER_BOOK");
var over = /\bOVER\b/.test(text), under = /\bUNDER\b/.test(text), a = /\bTEAM A\b/.test(text), b = /\bTEAM B\b/.test(text), why = "LINE_NOT_LISTED", id = BB_EXTRA_MARKETS[mk];
var sided = mk === "handicap" || mk === "w_ou" || Array.isArray(id); if (!id && !sided) return none("MARKET_NOT_LISTED");
if (mk === "handicap" ? a === b : over === under || mk === "w_ou" && a === b) return none("SIDE_UNKNOWN");
if (mk === "handicap" && !(e.hcp && Math.abs(Math.abs(line) - Math.abs(e.hcp.line)) < 1e-6)) return none("LINE_NOT_IN_LADDER");
for (var i = 0; i < books.length; i++) {
var k = books[i], p = k && k.p, quoteAt = Number(k && k.at); if (!p || !(quoteAt > 0) || now - quoteAt > BB_EXTRA_PRICE_MAX_AGE) { why = why === "LINE_NOT_LISTED" ? "TOO_OLD" : why; continue; }
/* Team A stands first at this bookmaker? Only asked for a market of one team */
var first = k.order === "same" ? e.swapped !== true : k.order === "crossed" ? e.swapped === true : null; if (sided && (first === null || typeof e.swapped !== "boolean")) { why = "TEAM_ORDER_UNKNOWN"; continue; }
var key, side, other;
if (mk === "handicap") { var home = first ? Number(e.hcp.line) : 0 - Number(e.hcp.line); key = "223|" + (home || 0); side = a === first ? 0 : 1; other = 1 - side; }
else if (mk === "w_ou") { key = "292|" + line; side = (under ? 2 : 0) + (a === first ? 0 : 1); other = null; }
else { key = (Array.isArray(id) ? id[first ? 0 : 1] : id) + "|" + line; side = over ? 0 : 1; other = 1 - side; }
var row = Object.prototype.hasOwnProperty.call(p, key) ? p[key] : null, paid = Array.isArray(row) ? PriceRule.price(row[side]) : null; if (paid === null) continue;
return { v: 1, status: "PRICED", reason: null, book: String(k.book), market: key, line: Number(line), price: paid, oppositePrice: other === null ? null : PriceRule.price(row[other]), quoteAt: quoteAt, ageMs: Math.max(0, now - quoteAt) };
}
return none(why);
}
