/* PART of index.html. Inside , piece 12 of 15. */
/* Design: SportyBet refuses a whole slip for one leg it does not take; that leg is looked for, left out and named, and the others are booked (SlipBook, the same in all engines). */
async function bookSafe(accepted, skipped, say) {
  /* Owner 1 Jan 2027: Bangbet booking code only (max 50), Diana converts to SportyBet. */
  var legs = accepted.slice(0, 50);
  var r = await root.BangBook.make(legs, { sport: 2, name: function (v) { return legName(v.game); } });
  (r.out || []).forEach(function (t) { skipped.push(t); });
  if (!r.legs.length) throw new Error("Bangbet left out every game; nothing is on a code");
  return { code: r.code, legs: r.legs, moved: r.moved || [], out: r.out || [] };
}
/* Design (owner's order of 31 Dec 2026): the same games get a Bangbet code too, as a backup that the owner turns into a SportyBet code with the converter. It runs beside SportyBet, waits for nothing and
   stops nothing; the code stands in Booked codes as soon as it is there. Returns the words for the text above. */
async function bangCode(legs, label, batch) {
  try {
    var r = await root.BangBook.make(legs, { sport: 2, name: function (v) { return legName(v.game); } });
    if (!codesLost.bk) bkLoad(); BK.codes = BK.codes.filter(function (c) { return c.code !== r.code; }); bkSave(); /* the same slip has the same code: it stands in the list once */
    bkAdd(r.code, label, sortByKickoff(r.legs, function (v) { return v.game; }).map(function (v) { return legLine(v.game); }), batch, r.out, r.moved, r.odds);
    return "Bangbet code " + r.code + " · " + r.legs.length + " legs · odds " + (Number(r.odds)>1?Number(r.odds).toFixed(2):"NaN") + " · holds " + r.legs.length + " of " + legs.length + " game" + (legs.length === 1 ? "" : "s") + (r.checked ? "" : ", not opened again to check") + ": it is in Booked codes below, ready for the converter";
  } catch (e) { return "No Bangbet code: " + String(e && e.message || e) + (e && e.out && e.out.length ? " · " + e.out.slice(0, 5).join(" · ") : ""); }
}
function bangHtml(t) { return t ? '<div class="apMuted" data-bang="1" style="padding:2px 0">' + esc(t) + "</div>" : ""; }
async function postBook(accepted) {
if (!Array.isArray(accepted) || !accepted.length) throw new Error("no validated selections to book");
var finalChecks = accepted.map(function(v) {
var g = v && v.game, k = v && v.book;
if (!g || !g.best || !k) throw new Error("booking candidate is missing its game or provider identity");
var kickoff = kickoffGate(g);
if (!kickoff.ok) throw new Error(legName(g) + " (" + kickoff.reason + ")");
return {
original: v,
game: g,
book: {
eventId: String(k.eventId),
marketId: String(k.marketId),
specifier: k.specifier == null ? "" : String(k.specifier),
outcomeId: String(k.outcomeId)
},
validatedAt: v.validatedAt,
providerKickoff: v.providerKickoff
};
});
var legs = finalChecks.map(function(v) {
return v.book;
}), who = finalChecks.map(function(v) {
return { home: String(v.game.home || ""), away: String(v.game.away || ""), start: startMs(v.game) || null, own: v.original.sure === true };
});
var want = accepted.map(function(v) {
var k = v.game.best.book;
return [ String(k.eventId), String(k.marketId), k.specifier == null ? "" : String(k.specifier), String(k.outcomeId) ];
});
var got = legs.map(function(k) {
return [ String(k.eventId), String(k.marketId), k.specifier == null ? "" : String(k.specifier), String(k.outcomeId) ];
});
if (JSON.stringify(want) !== JSON.stringify(got)) throw new Error("booking payload did not match the final live-validated legs exactly");
var res = await bbFetchT(bookBaseUrl() + "/sporty/book", {
method: "POST",
headers: {
"Content-Type": "application/json",
Accept: "application/json"
},
body: JSON.stringify({
selections: legs.map(function(k, i) { return Object.assign({}, k, who[i]); })
}),
cache: "no-store"
}, 45 * 1e3);
var js = await res.json().catch(function() {
return null;
});
var code = js && (js.bookingCode || js.code || js.shareCode || js.data && js.data.shareCode);
if (!res.ok || !code) throw root.SlipBook.no(js && (js.error || js.message) || "worker answered " + res.status, js, res.status);
postBook.dropped = js && Array.isArray(js.dropped) ? js.dropped : [];
return String(code);
}
function sortByKickoff(items, gameOf) {
return items.map(function(x, i) {
var t = startMs(gameOf(x));
return {
x: x,
i: i,
t: isFinite(t) ? t : 9e15
};
}).sort(function(a, b) {
return a.t - b.t || a.i - b.i;
}).map(function(o) {
return o.x;
});
}
function splitIsCorrect(chunks, total, n) {
var count = 0, prev = -1, seen = {};
for (var c = 0; c < chunks.length; c++) {
if (!chunks[c].length || chunks[c].length > n || c < chunks.length - 1 && chunks[c].length !== n) return false;
for (var j = 0; j < chunks[c].length; j++) {
var g = chunks[c][j].game, t = startMs(g), id = bookIdOf(g) + "|" + (g.best && g.best.book ? g.best.book.marketId + "|" + g.best.book.specifier + "|" + g.best.book.outcomeId : "");
t = isFinite(t) ? t : 9e15;
if (t < prev || seen[id]) return false;
seen[id] = 1;
prev = t;
count++;
}
}
return count === total;
}
