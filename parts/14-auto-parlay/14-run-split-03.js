/* PART of index.html. Inside , piece 13 of 15. */
async function runSplit() {
var m = multiBegin();
if (!m) return;
var n = multiN(), skipped = [];
try {
var pf = preflightLegs(await fillBooks(m.snapshot, m.out));
skipped = pf.skipped;
m.out.innerHTML = '<div class="apMuted">Checking ' + pf.candidates.length + " game" + (pf.candidates.length === 1 ? "" : "s") + " on SportyBet…</div>";
var accepted = await validateLegs(pf.candidates, skipped);
if (slipChanged(m)) {
m.out.innerHTML = '<div class="apNote">The displayed slip changed while SportyBet validation was running. Review it and tap again; nothing was submitted.</div>';
return;
}
if (!accepted.length) {
m.out.innerHTML = '<div class="apNote">Nothing booked: no displayed game passed the live SportyBet check.</div>' + skipHtmlOf(skipped);
return;
}
accepted = sortByKickoff(accepted, function(v) {
return v.game;
});
var chunks = [];
for (var i = 0; i < accepted.length; i += n) chunks.push(accepted.slice(i, i + n));
if (!splitIsCorrect(chunks, accepted.length, n)) {
m.out.innerHTML = '<div class="apNote" style="color:#d92d2a">Split check failed: the codes were not in exact kickoff order, so nothing was booked.</div>' + skipHtmlOf(skipped);
return;
}
var noTime = accepted.filter(function(v) {
return !isFinite(startMs(v.game));
}).length;
var bangs = [], told = 0, cards = [], gone = 0 /* refused while a code was booked */, okCodes = 0, batchId = "s" + Date.now() + "_" + ++bkBatchSeq;
for (var c = 0; c < chunks.length; c++) {
if (m.btn) m.btn.textContent = "Booking code " + (c + 1) + "/" + chunks.length + "…";
var ch = chunks[c], times = function (l) { return l.length ? fmtTime(l[0].game) + (l.length > 1 ? " – " + fmtTime(l[l.length - 1].game) : "") : ""; }, range = times(ch);
bangs.push(bangCode(ch, "Bangbet code " + (c + 1) + " of " + chunks.length + " (backup) · " + range, batchId));
try {
var booked = await bookSafe(ch, skipped, m.out), code = booked.code; gone += ch.length - booked.legs.length; ch = booked.legs; range = times(ch);
okCodes++;
bkAdd(code, "Split code " + (c + 1) + " of " + chunks.length + " · " + range, ch.map(function(v) {
return legLine(v.game);
}), batchId, skipped.slice(told), booked.moved); told = skipped.length;
} catch (e) {
told = skipped.length; /* its games belong to this code, not to the next */ cards.push('<div class="apNote" style="color:#d92d2a">Code ' + (c + 1) + " of " + chunks.length + " (" + ch.length + " game" + (ch.length === 1 ? "" : "s") + ", " + esc(range) + ") could not be booked: " + esc(e && e.message ? e.message : e) + "</div>");
}
m.out.innerHTML = '<div class="apMuted" style="padding:4px 0">' + (accepted.length - gone) + " valid game" + (accepted.length - gone === 1 ? "" : "s") + " → " + okCodes + "/" + chunks.length + " code" + (chunks.length === 1 ? "" : "s") + " booked" + (skipped.length ? " · " + skipped.length + " skipped" : "") + (noTime ? " · " + noTime + " without a kickoff time placed last" : "") + (okCodes ? " · codes are in Booked codes below" : "") + "</div>" + goneOn(m) + cards.join("") + skipHtmlOf(skipped);
}
m.out.innerHTML += (await Promise.all(bangs)).map(bangHtml).join("");
} catch (e) {
m.out.innerHTML = '<div class="apNote" style="color:#d92d2a">Could not split: ' + esc(e && e.message ? e.message : e) + "</div>" + skipHtmlOf(skipped);
} finally {
multiEnd(m);
}
}
