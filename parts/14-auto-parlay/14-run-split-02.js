/* PART of index.html. Inside , piece 13 of 15. */
function renderRand() {
var el = $("apRandWrap");
if (!el) return; var open = openGames(el);
bindCopyBox(el);
if (!RND.codes.length) {
el.innerHTML = "";
return;
}
var usedN = Object.keys(RND.used).filter(function(k) { return k.indexOf("|") < 0; }).length;
var html = '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:10px 0 2px"><b style="color:var(--text,#111);font-size:13px">🔀 Random codes</b><span class="apMuted">' + RND.codes.length + " code" + (RND.codes.length === 1 ? "" : "s") + " · " + usedN + " game" + (usedN === 1 ? "" : "s") + ' used</span><button type="button" class="apTool warn" data-act="rand-clear" style="margin-left:auto;padding:5px 9px;font-size:11px">Clear random</button></div>';
for (var i = RND.codes.length - 1; i >= 0; i--) {
var c = RND.codes[i], lines = (c.legs || []).map(function(l, j) {
return j + 1 + ". " + esc(l);
}).join("<br>");
html += '<div class="apNote apCodeCard" style="text-align:center"><div class="apMuted">Random code #' + (i + 1) + " · " + (c.legs || []).length + " game" + ((c.legs || []).length === 1 ? "" : "s") + "</div>" + '<div style="font-size:28px;font-weight:900;letter-spacing:3px;margin:6px 0">' + esc(c.code) + "</div>" + (lines ? '<details data-games="' + esc(c.code) + '"' + (open[c.code] ? " open" : "") + ' style="text-align:left;margin:4px 0"><summary class="apMuted" style="cursor:pointer">Show games</summary><div class="apMuted" style="line-height:1.6;margin:6px 0">' + lines + "</div></details>" : "") + movedHtmlOf(c.moved) + skipHtmlOf(c.out || []) + '<button type="button" class="apTool pri" data-copy="' + esc(c.code) + '" style="justify-content:center">📋 Copy code</button></div>';
}
el.innerHTML = codesLostHtml() + html;
}
function multiBegin() {
var out = $("apSplitOut"), btn = $("apMultiGo");
if (!out) return null;
if (ctx.bookBusy && !ctx.multiBusy) out.innerHTML = '<div class="apNote">A booking is still running. Wait for its code.</div>';
  if (ctx.multiBusy || ctx.bookBusy) return null;
var sel = Array.isArray(ctx.tableSel) ? ctx.tableSel : [];
if (!sel.length) {
out.innerHTML = '<div class="apNote">No games in the slip yet.</div>';
return null;
}
var snapshot = makeSlipSnapshot(sel), key = slipSnapshotKey(snapshot);
ctx.multiBusy = true;
bindCopyBox(out);
var old = btn ? btn.textContent : "";
if (btn) {
btn.disabled = true;
btn.textContent = "Validating live lines…";
}
return {
out: out,
btn: btn,
old: old,
snapshot: snapshot,
key: key
};
}
function multiGoText() { return multiMode === "rand" ? "🔀 Shuffle & book" : "✂️ Split & book"; }
function multiEnd(m) {
ctx.multiBusy = false;
if (m.btn) {
m.btn.disabled = false;
m.btn.textContent = multiMode ? multiGoText() : m.old;
}
}
/* a slip that is being booked is finished: a half of it with codes and a half without helps nobody. That the page shows another one by now is said */
function goneOn(m) { return slipChanged(m) ? '<div class="apNote">The slip on the page changed while this ran; these codes are for the slip you tapped.</div>' : ""; }
function slipChanged(m) {
return !sameSlip(m.key, slipSnapshotKey(makeSlipSnapshot(ctx.tableSel || [])));
}
