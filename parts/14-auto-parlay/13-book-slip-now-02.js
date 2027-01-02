/* PART of index.html. Inside , piece 12 of 15. */
function legLine(g) {
return fmtTime(g) + " · " + legName(g) + " — " + marketLabel(g.best, g) + " " + pickLabel(g.best, g);
}
function bindCopyBox(el) {
if (!el || el._bbCopyBound) return;
el._bbCopyBound = true;
el.addEventListener("click", function(e) {
var b = e.target && e.target.closest ? e.target.closest("[data-copy]") : null;
if (!b) return;
var code = String(b.getAttribute("data-copy") || "") /* exact case: Bangbet codes are case-sensitive, never uppercase */, label = "📋 Copy code";
copyText(code, function(ok) {
b.textContent = ok ? "✅ Copied" : "Copy not available";
clearTimeout(b._back); b._back = setTimeout(function () { b.textContent = label; }, 1800);
});
});
}
async function bookSlip(sel, btn, out, expectedKey, mode) {
/* the running booking is remembered here, not in its button: the button is made anew when the list changes */
if (!out) return;
if (ctx.bookBusy) { out.innerHTML = '<div class="apNote">A booking is still running. Wait for its code.</div>'; return; }
if (ctx.multiBusy) { out.innerHTML = '<div class="apNote">A booking is still running. Wait for its code.</div>'; return; }
ctx.bookBusy = true;
try { return await bookSlipNow(sel, btn, out, expectedKey, mode); } finally { ctx.bookBusy = false; var nowBk = $("apBook"); if (nowBk && nowBk !== btn) { nowBk.disabled = false; nowBk.textContent = "🎫 Book on SportyBet"; } }
}
async function bookSlipNow(sel, btn, out, expectedKey, mode) {
var bangbetOnly = mode === "bangbet"; /* single tap SportyBet only, double tap Bangbet only (owner 2 Jan 2027) */
if (!out) return;
var snapshot = Object.freeze((Array.isArray(sel) ? sel : []).slice());
var snapshotKey = expectedKey || slipSnapshotKey(snapshot);
if (!sameSlip(snapshotKey, slipSnapshotKey(makeSlipSnapshot(ctx.tableSel || [])))) {
out.innerHTML = '<div class="apNote">The displayed slip changed before validation. Review it and tap Book again; nothing was submitted.</div>';
return;
}
bindCopyBox(out);
var t0 = Date.now();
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
out.innerHTML = '<div class="apMuted">Checking current ' + (bangbetOnly ? "Bangbet" : "SportyBet") + ' fixture, market, line and outcome for each leg…</div>';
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
batch = "b" + Date.now() + "_" + ++bkBatchSeq;
if (bangbetOnly) {
bang = await bangCode(accepted, "Bangbet code", batch);
renderBook(); out.innerHTML = '<div class="apMuted" style="padding:4px 0">Booked on Bangbet in ' + ((Date.now() - t0) / 1000).toFixed(1) + "s · code is in Booked codes below</div>" + bangHtml(bang) + skipHtmlOf(skipped);
return;
}
var booked = await bookSafe(accepted, skipped, out), code = booked.code; accepted = booked.legs;
bkAdd(code, "SportyBet booking code", sortByKickoff(accepted, function(v) {
return v.game;
}).map(function(v) {
return legLine(v.game);
}), batch, skipped, booked.moved);
renderBook(); out.innerHTML = '<div class="apMuted" style="padding:4px 0">Booked on SportyBet in ' + ((Date.now() - t0) / 1000).toFixed(1) + "s · " + accepted.length + " validated leg" + (accepted.length === 1 ? "" : "s") + (skipped.length ? " · " + skipped.length + " skipped" : "") + " · code is in Booked codes below</div>" + movedHtmlOf(booked.moved) + skipHtmlOf(skipped);

} catch (e) {
out.innerHTML = '<div class="apNote" style="color:#d92d2a">Could not book on ' + (bangbetOnly ? "Bangbet" : "SportyBet") + ": " + esc(e && e.message ? e.message : e) + "</div>" + skipHtmlOf(skipped);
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
  return { odds: Number(c.odds) > 1 ? Number(c.odds) : null, code: c.code, ts: Number.isFinite(Number(c.ts)) ? Number(c.ts) : 0, batch: String(c.batch || c.ts || ""), label: typeof c.label === "string" ? c.label : "Booking code", legs: list(c.legs), out: list(c.out), moved: list(c.moved) };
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
