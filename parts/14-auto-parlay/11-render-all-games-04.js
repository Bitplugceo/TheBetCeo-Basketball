/* PART of index.html. Inside , piece 10 of 15. */
function renderBook() {
var bar = $("apBookBar"), out = $("apBookOut"), sum = $("apBookSum");
if (!bar) return;
var sel = Array.isArray(ctx.tableSel) ? ctx.tableSel : [];
var snapshot = makeSlipSnapshot(sel), key = slipSnapshotKey(snapshot);
if (ctx.bookKey !== key) {
ctx.bookKey = key;
if (out) out.innerHTML = "";
var so = $("apSplitOut");
if (so) so.innerHTML = "";
}
renderMultiTools(sel.length);
var anyPlay = false;
try {
anyPlay = ctx.shown > 0 && scopeGames(dayKeyOf(S.cfg.day)).some(function(g) {
return g && g.status === "play" && (g.best || Array.isArray(g.alts) && g.alts.length);
});
} catch (_e) {
anyPlay = false;
}
var layout = "sportybet-single-double-bangbet-v4|" + (sel.length ? "slip" : "none") + "|" + (anyPlay ? "t" : "-");
if (bar.dataset.h !== layout) {
bar.dataset.h = layout;
var toggle = anyPlay ? '<button type="button" class="apTool" id="apAllToggle" title="All predictions and backups" aria-label="All predictions and backups" aria-pressed="false"><span>☰</span><small>C</small></button>' : "";
bar.innerHTML = sel.length ? '<button type="button" class="apTool pri" id="apBook">🎫 Book on SportyBet</button>' + toggle + '<button type="button" class="apTool" id="apCopySlip">📋 Copy slip</button>' : toggle;
}
var tg = $("apAllToggle");
if (tg) {
var onNow = ctx.fullView === true;
tg.className = "apTool" + (onNow ? " on" : "");
tg.setAttribute("aria-pressed", onNow ? "true" : "false");
tg.onclick = function() {
ctx.fullView = ctx.fullView !== true;
render();
};
}
if (!sel.length) {
if (sum) sum.textContent = "";
return;
}
/* Owner 2 Jan 2027: Odds show before booking, from Bangbet leg odds, display only. Header: Slip · 3 Legs · Odds 5.29 */
if (ctx.slipOddsKey !== key) {
ctx.slipOddsKey = key; ctx.slipOdds = null;
try {
var quoteLegs = snapshot.map(function(g) { return { game: g, book: g.best && g.best.book }; });
if (typeof slipQuoteOdds === "function" && quoteLegs.every(function(v) { return v.book && v.book.eventId && v.book.marketId && v.book.outcomeId; })) {
slipQuoteOdds(quoteLegs).then(function(odds) {
if (ctx.slipOddsKey === key && Number(odds) > 1) { ctx.slipOdds = Number(odds); renderBook(); }
}).catch(function() {});
}
} catch (_e) {}
}
var slipOddsNow = Number(ctx.slipOdds) > 1 ? Number(ctx.slipOdds) : Number(ctx.bookOdds) > 1 && ctx.bookKey === key ? Number(ctx.bookOdds) : null;
if (sum) sum.textContent = "Slip · " + snapshot.length + " Leg" + (snapshot.length === 1 ? "" : "s") + (slipOddsNow ? " · Odds " + slipOddsNow.toFixed(2) : "");
var bk = $("apBook");
if (bk && ctx.bookBusy && !bk.disabled) { bk.disabled = true; bk.textContent = "Checking the legs…"; } /* made anew while a booking runs */
if (bk) bk.onclick = function() {
/* Owner 2 Jan 2027: single tap = SportyBet only; double tap same button = Bangbet only. */
if (ctx.bookTapTimer && ctx.bookTapKey === key) {
clearTimeout(ctx.bookTapTimer); ctx.bookTapTimer = null; ctx.bookTapKey = "";
bookSlip(snapshot, bk, $("apBookOut"), key, "bangbet");
return;
}
ctx.bookTapKey = key;
ctx.bookTapTimer = setTimeout(function() {
ctx.bookTapTimer = null; ctx.bookTapKey = "";
bookSlip(snapshot, $("apBook") || bk, $("apBookOut"), key, "sportybet");
}, 350);
};
var cp = $("apCopySlip");
if (cp) cp.onclick = function() {
copyText(parlayText(sel, dayKeyOf(S.cfg.day)), function(ok) {
cp.textContent = ok ? "✅ Copied" : "Copy not available";
clearTimeout(cp._back); cp._back = setTimeout(function () { cp.textContent = "📋 Copy slip"; }, 1800); /* only the newest tap turns the words back */
});
};
}
