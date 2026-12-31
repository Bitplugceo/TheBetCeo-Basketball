/* PART of index.html. Inside , piece 13 of 15. */
async function runRandom(allowPartial) {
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
var pool = accepted.filter(function(v) {
return !usedAlready(v.game);
});
if (!accepted.length) {
m.out.innerHTML = '<div class="apNote">Nothing booked: no displayed game passed the live SportyBet check.</div>' + skipHtmlOf(skipped);
return;
}
if (!pool.length) {
m.out.innerHTML = '<div class="apNote">' + (accepted.length === 1 ? "The 1 valid game is" : "All " + accepted.length + " valid games are") + " already inside random codes. Tap <b>Clear random</b> to start over.</div>" + skipHtmlOf(skipped);
return;
}
if (pool.length < n && !allowPartial) {
m.out.innerHTML = '<div class="apNote">Only ' + pool.length + " unused valid game" + (pool.length === 1 ? "" : "s") + " left (you asked for " + n + '). No code was booked.<div style="margin-top:8px"><button type="button" class="apTool pri" data-act="rand-partial" style="justify-content:center">🔀 Book the remaining ' + pool.length + "</button></div></div>" + skipHtmlOf(skipped);
return;
}
var pick = shuffled(pool).slice(0, n);
if (m.btn) m.btn.textContent = "Booking " + pick.length + " random leg" + (pick.length === 1 ? "" : "s") + "…";
var bang = bangCode(pick, "Bangbet code (backup of a random code)", null).then(bangHtml);
var asked = pick.length, booked = await bookSafe(pick, skipped, m.out).catch(async function (e) { m.bang = await bang; throw e; }), code = booked.code; pick = booked.legs;
if (!codesLost.rnd) rndLoad(); /* another tab may have booked since: its codes stay */
pick.forEach(function(v) {
RND.used[bookIdOf(v.game)] = Date.now(); if (v.game && v.game.key) RND.used[v.game.key] = Date.now();
});
RND.codes.push({
code: code,
ts: Date.now(),
legs: pick.map(function(v) {
return legLine(v.game);
}), out: skipped.slice(0, 50), moved: booked.moved
});
if (RND.codes.length > BK_MAX) RND.codes = RND.codes.slice(-BK_MAX);
rndSave();
renderRand();
var left = pool.length - asked; /* a game that SportyBet refused is not left over */
m.out.innerHTML = '<div class="apMuted" style="padding:4px 0">Random code booked · ' + pick.length + " game" + (pick.length === 1 ? "" : "s") + " · " + left + " unused valid game" + (left === 1 ? "" : "s") + " left" + (skipped.length ? " · " + skipped.length + " skipped" : "") + "</div>" + goneOn(m) + await bang + movedHtmlOf(booked.moved) + skipHtmlOf(skipped);
updateMultiHint();
} catch (e) {
m.out.innerHTML = '<div class="apNote" style="color:#d92d2a">Could not book random picks: ' + esc(e && e.message ? e.message : e) + "</div>" + (m.bang || "") + skipHtmlOf(skipped);
} finally {
multiEnd(m);
}
}
