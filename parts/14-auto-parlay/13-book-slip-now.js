/* PART of index.html. Inside , piece 12 of 15. */
/* Design: SportyBet refuses a whole slip for one leg it does not take; that leg is looked for, left out and named, and the others are booked (SlipBook, the same in all engines). */
async function bookSafe(accepted, skipped, say) {
  /* Owner 2 Jan 2027: Book on SportyBet direct. The catalogue IDs already on each leg
     (eventId/marketId/specifier/outcomeId from SportyBet's own list) go in one POST to
     the worker's /sporty/book, which sends them to SportyBet's share endpoint as they
     stand: no Bangbet conversion, no per-leg odds read in the booking path. A leg
     SportyBet refuses is found by SlipBook (halving, then the line of now) and named;
     every other leg still books. Bangbet stays a parallel backup (bangCode). */
  var t0 = Date.now();
  var r = await root.SlipBook.run(accepted, {
    send: async function (part) { var code = await postBook(part); return { code: code, dropped: postBook.dropped || [] }; },
    name: function (v) { return legName(v.game); },
    sure: function (v) { return !!(v && v.sure); },
    others: function (v) { try { return v && v.others ? v.others() : []; } catch (_e) { return []; } },
    say: function (t) { if (say) say.innerHTML = '<div class="apMuted">' + esc(t) + "</div>"; }
  });
  (r.out || []).forEach(function (t) { skipped.push(t); });
  if (!r.legs.length) throw new Error("SportyBet left out every game; nothing is on a code");
  return { code: r.code, legs: r.legs, moved: root.SlipBook.moved(r.legs, function (v) { return legName(v.game); }), out: r.out || [], tries: r.tries, ms: Date.now() - t0 };
}
/* Design (owner's order of 31 Dec 2026): the same games get a Bangbet code too, as a backup that the owner turns into a SportyBet code with the converter. It runs beside SportyBet, waits for nothing and
   stops nothing; the code stands in Booked codes as soon as it is there. Returns the words for the text above. */
async function bangCode(legs, label, batch) {
  try {
    var r = await root.BangBook.make(legs, { sport: 2, name: function (v) { return legName(v.game); } });
    if (!codesLost.bk) bkLoad(); BK.codes = BK.codes.filter(function (c) { return c.code !== r.code; }); bkSave(); /* the same slip has the same code: it stands in the list once */
    ctx.bookOdds = Number(r.odds) > 1 ? Number(r.odds) : null; bkAdd(r.code, label, sortByKickoff(r.legs, function (v) { return v.game; }).map(function (v) { return legLine(v.game); }), batch, r.out, r.moved, r.odds);
    try { renderBook(); } catch (_r) {} /* header odds can land after the SportyBet code */
    return "Bangbet code " + r.code + " holds " + r.legs.length + " of " + legs.length + " games";
  } catch (e) { return "No Bangbet code: " + String(e && e.message || e) + (e && e.out && e.out.length ? " · " + e.out.slice(0, 5).join(" · ") : ""); }
}
function bangHtml(t) { return t ? '<div class="apMuted" data-bang="1" style="padding:2px 0">' + esc(t) + "</div>" : ""; }
/* Header odds before booking (owner 2 Jan 2027), basketball only so it stands here,
   not in shared/slip-bangbet.js: product of the legs' Bangbet odds of now, read six
   games at a time. Display only, never a decision; null when any leg has no odds,
   so no odds are ever invented. Nothing is booked by this. */
async function slipQuoteOdds(list) {
  if (!list || !list.length || list.length > 50 || !root.BangBook) return null;
  var idOf = function (v) { return (/(\d{1,12})$/.exec(String(v == null ? "" : v)) || [])[1] || ""; };
  var ids = list.map(function (v) { return idOf(v.book && v.book.eventId); });
  if (ids.some(function (v) { return !v; })) return null;
  var uniq = ids.filter(function (v, i) { return ids.indexOf(v) === i; }), read = {}, next = 0;
  await Promise.all(Array.from({ length: Math.min(6, uniq.length) }, async function () {
    while (next < uniq.length) {
      var n = uniq[next++];
      try {
        var r = await root.fetch("https://bet-api.bangbet.com/api/bet/match/odds", { method: "POST", credentials: "omit", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify({ sportId: "sr:sport:2", matchId: "sr:match:" + n, producer: 3 }) });
        var js = await r.json().catch(function () { return null; }), d = js && js.data;
        read[n] = d && idOf(d.betradarId || d.id) === n ? root.BangBook.lines(js) : null;
      } catch (_e) { read[n] = null; }
    }
  }));
  var total = 1;
  for (var i = 0; i < list.length; i++) {
    var rows = read[ids[i]], hit = rows && root.BangBook.find(rows, list[i].book);
    if (!hit || hit.why || !(Number(hit.odds) > 1)) return null;
    total *= Number(hit.odds);
  }
  return total > 1 ? total : null;
}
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
