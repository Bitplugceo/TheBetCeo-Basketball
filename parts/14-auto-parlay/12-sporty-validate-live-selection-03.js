/* PART of index.html. Inside , piece 11 of 15. */
async function poolMap(items, limit, fn) {
var res = new Array(items.length), next = 0;
async function worker() {
while (next < items.length) {
var i = next++;
res[i] = await fn(items[i], i);
}
}
var ws = [];
for (var w = 0; w < Math.min(limit, items.length); w++) ws.push(worker());
await Promise.all(ws);
return res;
}
/* Design: all games of a slip are read in one question (15 games each), once. Before, every game was asked on its own and once more before the code, and one slow answer stopped the
   whole slip. A game the one question does not bring is asked for on its own; what still does not answer is left out, and the others are booked. */
async function legData(base, ids) {
var out = {}, dig = function(v) { return (/(\d{1,12})$/.exec(String(v || "")) || [])[1] || ""; }, want = ids.map(dig).filter(function(v, i, all) { return v && all.indexOf(v) === i; }), parts = [];
for (var i = 0; i < want.length; i += 15) parts.push(want.slice(i, i + 15));
await Promise.all(parts.map(async function(part) {
try {
var r = await bbFetchT(base + "/sporty/events?ids=" + part.join(","), { headers: { Accept: "application/json" }, cache: "no-store" }, 12e3), js = await r.json(), E = js && js.events || {};
Object.keys(E).forEach(function(k) { var x = E[k], d = x && (x.data || x); if (d && Array.isArray(d.markets)) { out[dig(k)] = d; } });
} catch (_one) {}
}));
var get = function(id) { return out[dig(id)] || null; };
/* SportyBet's own list shows exactly this line, whichever of the three bookmakers was read last */
get.own = function(id, marketId, specifier) { var d = out[dig(id)], bare = function(v) { return String(v || "").toLowerCase().split(/[|&,;]/).filter(Boolean).sort().join("|"); }; return !!d && d.markets.concat(d.own || []).some(function(m) { return m && m.sporty === true && String(m.id) === String(marketId) && bare(m.specifier) === bare(specifier); }); };
return get;
}
/* Design: a pick without a SportyBet selection is looked up once more when Book is tapped, so a game whose lines came late, or whose first question failed, is not left out. */
async function fillBooks(snapshot, say) {
var n = snapshot.filter(function(g) { return g && g.best && !apCompleteBook(g.best); }).length;
if (!n) return snapshot;
if (say) say.innerHTML = '<div class="apMuted">Finding ' + n + " game" + (n === 1 ? "" : "s") + " on SportyBet…</div>";
return poolMap(snapshot, 4, async function(g) {
if (!g || !g.best || apCompleteBook(g.best)) return g;
var b = g.best, live = S.games && S.games[g.key], why = { follow: true }, p = { marketKey: b.marketKey, sel: b.sel, pick: b.pick, displayPick: b.pick, line: b.line, side: b.side };
try {
await apResolveSportyBookAsync([ p ], { homeTeam: g.home, awayTeam: g.away, eventId: g.value, homeAwayReversedWarning: !!(live && live.sidesTurned) }, g, why);
} catch (_e) {}
if (p.sportyBook && p.movedLine != null) {
var to = root.SlipBook.shift(g, { line: p.movedLine, from: Number(b.line), book: p.sportyBook });
return to || Object.assign({}, g, { noBook: "the line is " + p.movedLine + " now, and the pick does not hold on that line" });
}
return Object.assign({}, g, p.sportyBook ? { best: Object.assign({}, b, { book: p.sportyBook }, fin(p.providerHandicapLine) ? { providerLine: p.providerHandicapLine } : {}) } : { noBook: why.text || "" });
});
}
/* the slip on the screen is still the one that was tapped; a selection that was only found in the meantime is no change */
function sameSlip(tapped, now) {
if (tapped === now) return true;
var a = JSON.parse(tapped), b = JSON.parse(now);
return a.length === b.length && a.every(function(x, i) { return x.every(function(v, k) { return v === b[i][k] || k > 8 && !x[9]; }); });
}
