/* PART of index.html. Inside , piece 12 of 15. */
/* Design: SportyBet refuses a whole slip for one leg it does not take; that leg is looked for, left out and named, and the others are booked (SlipBook, the same in all engines). */
async function bookSafe(accepted, skipped, say) {
  try {
    var r = await root.SlipBook.run(accepted, { send: async function (part) { postBook.dropped = []; var c = await postBook(part); return { code: c, dropped: postBook.dropped }; }, name: function (v) { return v.label || legName(v.game); }, sure: function (v) { return v.sure === true; }, others: function (v) { return v.others ? v.others() : []; }, say: function (t) { if (say) say.innerHTML = '<div class="apMuted">' + esc(t) + "</div>"; } });
    r.out.forEach(function (t) { skipped.push(t); }); if (!r.legs.length) throw new Error("SportyBet left out every game; nothing is on a code"); r.moved = root.SlipBook.moved(r.legs, function (v) { return legName(v.game); }); return r;
  } catch (e) { (e && e.out || []).forEach(function (t) { skipped.push(t); }); throw e; }
}
/* Design (owner's order of 31 Dec 2026): the same games get a Bangbet code too, as a backup that the owner turns into a SportyBet code with the converter. It runs beside SportyBet, waits for nothing and
   stops nothing; the code stands in Booked codes as soon as it is there. Returns the words for the text above. */
async function bangCode(legs, label, batch) {
  try {
    var r = await root.BangBook.make(legs, { sport: 2, name: function (v) { return legName(v.game); } });
    if (!codesLost.bk) bkLoad(); BK.codes = BK.codes.filter(function (c) { return c.code !== r.code; }); bkSave(); /* the same slip has the same code: it stands in the list once */
    bkAdd(r.code, label, sortByKickoff(r.legs, function (v) { return v.game; }).map(function (v) { return legLine(v.game); }), batch, r.out, r.moved);
    return "Bangbet code " + r.code + " holds " + r.legs.length + " of " + legs.length + " game" + (legs.length === 1 ? "" : "s") + (r.checked ? "" : ", not opened again to check") + ": it is in Booked codes below, ready for the converter";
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
function legLine(g) {
return fmtTime(g) + " · " + legName(g) + " — " + marketLabel(g.best, g) + " " + pickLabel(g.best, g);
}
function bindCopyBox(el) {
if (!el || el._bbCopyBound) return;
el._bbCopyBound = true;
el.addEventListener("click", function(e) {
var b = e.target && e.target.closest ? e.target.closest("[data-copy]") : null;
if (!b) return;
var code = b.getAttribute("data-copy"), label = "📋 Copy code";
copyText(code, function(ok) {
b.textContent = ok ? "✅ Copied" : "Copy not available";
clearTimeout(b._back); b._back = setTimeout(function () { b.textContent = label; }, 1800);
});
});
}
async function bookSlip(sel, btn, out, expectedKey) {
/* the running booking is remembered here, not in its button: the button is made anew when the list changes */
if (!out) return;
if (ctx.bookBusy) { out.innerHTML = '<div class="apNote">A booking is still running. Wait for its code.</div>'; return; }
if (ctx.multiBusy) { out.innerHTML = '<div class="apNote">A booking is still running. Wait for its code.</div>'; return; }
ctx.bookBusy = true;
try { return await bookSlipNow(sel, btn, out, expectedKey); } finally { ctx.bookBusy = false; var nowBk = $("apBook"); if (nowBk && nowBk !== btn) { nowBk.disabled = false; nowBk.textContent = "🎫 Book on SportyBet"; } }
}
async function bookSlipNow(sel, btn, out, expectedKey) {
if (!out) return;
var snapshot = Object.freeze((Array.isArray(sel) ? sel : []).slice());
var snapshotKey = expectedKey || slipSnapshotKey(snapshot);
if (!sameSlip(snapshotKey, slipSnapshotKey(makeSlipSnapshot(ctx.tableSel || [])))) {
out.innerHTML = '<div class="apNote">The displayed slip changed before validation. Review it and tap Book again; nothing was submitted.</div>';
return;
}
bindCopyBox(out);
var old = btn ? btn.textContent : "";
if (btn) {
btn.disabled = true;
btn.textContent = "Validating live lines…";
}
var pf = preflightLegs(await fillBooks(snapshot, out)), skipped = pf.skipped;
if (!pf.candidates.length) {
out.innerHTML = '<div class="apNote">Nothing to book: none of the ' + snapshot.length + " displayed games has a complete, not-started SportyBet selection.</div>" + skipHtmlOf(skipped);
if (btn) {
btn.disabled = false;
btn.textContent = old;
}
return;
}
var bang = null, batch = "";
out.innerHTML = '<div class="apMuted">Checking current SportyBet fixture, market, line and outcome for each leg…</div>';
try {
var accepted = await validateLegs(pf.candidates, skipped);
if (!sameSlip(snapshotKey, slipSnapshotKey(makeSlipSnapshot(ctx.tableSel || [])))) {
out.innerHTML = '<div class="apNote">The displayed slip changed while SportyBet validation was running. Review it and tap Book again; nothing was submitted.</div>';
return;
}
if (!accepted.length) {
out.innerHTML = '<div class="apNote">Nothing booked: no displayed game passed the live SportyBet check.</div>' + skipHtmlOf(skipped);
return;
}
btn && (btn.textContent = "Booking " + accepted.length + " valid leg" + (accepted.length === 1 ? "" : "s") + "…");
batch = "b" + Date.now() + "_" + ++bkBatchSeq; bang = bangCode(accepted, "Bangbet code (backup)", batch);
var booked = await bookSafe(accepted, skipped, out), code = booked.code; accepted = booked.legs;
bkAdd(code, "SportyBet booking code", sortByKickoff(accepted, function(v) {
return v.game;
}).map(function(v) {
return legLine(v.game);
}), batch, skipped, booked.moved);
out.innerHTML = '<div class="apMuted" style="padding:4px 0">Booked · ' + accepted.length + " validated leg" + (accepted.length === 1 ? "" : "s") + (skipped.length ? " · " + skipped.length + " skipped" : "") + " · code is in Booked codes below</div>" + bangHtml(await bang) + movedHtmlOf(booked.moved) + skipHtmlOf(skipped);
} catch (e) {
out.innerHTML = '<div class="apNote" style="color:#d92d2a">Could not book on SportyBet: ' + esc(e && e.message ? e.message : e) + "</div>" + bangHtml(bang && await bang) + skipHtmlOf(skipped);
} finally {
if (btn) {
btn.disabled = false;
btn.textContent = old;
}
}
}
var BK = {
codes: []
}, BK_KEY = "BB_AP_BOOKINGS_V1", BK_MAX = 60, bkBatchSeq = 0;
/* what the storage gives back is not trusted: texts are texts and lists are lists */
function bkClean(c) {
  var list = function (a) { return Array.isArray(a) ? a.filter(function (x) { return typeof x === "string"; }).slice(0, 51) : []; };
  return { code: c.code, ts: Number.isFinite(Number(c.ts)) ? Number(c.ts) : 0, batch: String(c.batch || c.ts || ""), label: typeof c.label === "string" ? c.label : "Booking code", legs: list(c.legs), out: list(c.out), moved: list(c.moved) };
}
function bkLoad() {
try {
var raw = root.localStorage && root.localStorage.getItem(BK_KEY), o = raw ? JSON.parse(raw) : null;
if (o && Array.isArray(o.codes)) BK.codes = bkKeep(o.codes.filter(function(c) {
return c && typeof c.code === "string" && c.code;
})).map(bkClean);
} catch (_e) {
BK.codes = [];
}
}
/* a phone that is full cannot keep the codes: that is said above them */
var codesLost = {};
function codesLostHtml() { return codesLost.bk || codesLost.rnd ? '<div class="apNote" style="color:#d92d2a">This phone could not save the codes (its storage is full or closed). Copy them now: they are gone after a reload.</div>' : ""; }
function bkSave() { try { if (root.localStorage) root.localStorage.setItem(BK_KEY, JSON.stringify(BK)); codesLost.bk = false; } catch (_e) { codesLost.bk = true; } }
/* out: the games that are not on the code, with the reason; moved: the legs whose line has moved. Both stay with the code, also after a reload. */
/* only older codes make room: the codes of the newest split all stay, however many they are */
function bkKeep(list) { var b = list.length ? list[list.length - 1].batch : null, n = b ? list.filter(function (c) { return c.batch === b; }).length : 0; return list.slice(-Math.max(BK_MAX, n)); }
/* fifty names at most are kept with a code; the rest are counted, so nothing goes unsaid */
function bkCut(a) { return !Array.isArray(a) ? [] : a.length > 51 ? a.slice(0, 50).concat("+" + (a.length - 50) + " more") : a; }
function bkAdd(code, label, legs, batch, out, moved) {
  if (!codesLost.bk) bkLoad(); /* another tab may have booked since: its codes stay */
BK.codes.push({
code: String(code),
ts: Date.now(),
batch: batch || "b" + Date.now() + "_" + ++bkBatchSeq,
label: String(label || "SportyBet booking code"),
legs: bkCut(legs),
out: bkCut(out),
moved: bkCut(moved)
});
BK.codes = bkKeep(BK.codes);
bkSave();
renderBookings();
}
function bkReset() {
BK.codes = [];
bkSave();
renderBookings();
var bo = $("apBookOut");
if (bo) bo.innerHTML = "";
var so = $("apSplitOut");
if (so) so.innerHTML = "";
}
/* the codes whose games are open now: they stay open when the list is drawn again */
function openGames(el) { var o = Object.create(null); if (el && el.querySelectorAll) Array.prototype.forEach.call(el.querySelectorAll("details[data-games]"), function (d) { if (d.open) o[d.getAttribute("data-games")] = 1; }); return o; }
function renderBookings() {
var el = $("apBookingsWrap");
if (!el) return; var open = openGames(el);
bindCopyBox(el);
if (!BK.codes.length) {
el.innerHTML = "";
return;
}
var games = 0;
BK.codes.forEach(function(c) {
games += (c.legs || []).length;
});
var html = '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:10px 0 2px"><b style="color:var(--text,#111);font-size:13px">🎫 Booked codes</b><span class="apMuted">' + BK.codes.length + " code" + (BK.codes.length === 1 ? "" : "s") + " · " + games + " game" + (games === 1 ? "" : "s") + '</span><button type="button" class="apTool warn" data-act="bk-clear" style="margin-left:auto;padding:5px 9px;font-size:11px">Clear bookings</button></div>';
var batches = [], idx = Object.create(null);
BK.codes.forEach(function(c) {
var k = String(c.batch || c.ts);
if (idx[k] == null) {
idx[k] = batches.length;
batches.push([]);
}
batches[idx[k]].push(c);
});
for (var b = batches.length - 1; b >= 0; b--) {
batches[b].forEach(function(c) {
var legs = (c.legs || []).map(function(l, j) {
return j + 1 + ". " + esc(l);
}).join("<br>");
html += '<div class="apNote apCodeCard" style="text-align:center"><div class="apMuted">' + esc(c.label || "Booking code") + " · " + (c.legs || []).length + " game" + ((c.legs || []).length === 1 ? "" : "s") + "</div>" + '<div style="font-size:28px;font-weight:900;letter-spacing:3px;margin:6px 0">' + esc(c.code) + "</div>" + (legs ? '<details data-games="' + esc(c.code) + '"' + (open[c.code] ? " open" : "") + ' style="text-align:left;margin:4px 0"><summary class="apMuted" style="cursor:pointer">Show games</summary><div class="apMuted" style="line-height:1.6;margin:6px 0">' + legs + "</div></details>" : "") + movedHtmlOf(c.moved) + skipHtmlOf(c.out || []) + '<button type="button" class="apTool pri" data-copy="' + esc(c.code) + '" style="justify-content:center">📋 Copy code</button></div>';
});
}
el.innerHTML = codesLostHtml() + html;
}
var RND = {
used: {},
codes: [],
splitN: 8,
randN: 8
}, RND_KEY = "BB_AP_RANDOM_V1", multiMode = "";
function rndLoad() {
try {
var raw = root.localStorage && root.localStorage.getItem(RND_KEY), o = raw ? JSON.parse(raw) : null;
if (o && typeof o === "object") {
RND.used = o.used && typeof o.used === "object" ? o.used : {};
var nowMs = Date.now();
Object.keys(RND.used).forEach(function(k) {
var v = RND.used[k];
if (!(typeof v === "number" && v > 1e12 && v <= nowMs + 36e5 && nowMs - v <= 4 * 864e5)) delete RND.used[k];
});
RND.codes = (Array.isArray(o.codes) ? o.codes : []).filter(function(c) { return c && typeof c.code === "string" && c.code; }).slice(-BK_MAX).map(bkClean);
RND.splitN = Math.max(1, Math.min(50, parseInt(o.splitN, 10) || 8));
RND.randN = Math.max(1, Math.min(50, parseInt(o.randN, 10) || 8));
}
} catch (_e) {}
}
function rndSave() { try { if (root.localStorage) root.localStorage.setItem(RND_KEY, JSON.stringify(RND)); codesLost.rnd = false; } catch (_e) { codesLost.rnd = true; } }
function rndReset() {
RND.used = {};
RND.codes = [];
rndSave();
renderRand();
updateMultiHint();
}
