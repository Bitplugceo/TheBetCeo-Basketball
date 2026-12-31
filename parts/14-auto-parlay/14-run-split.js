/* PART of index.html. Inside , piece 13 of 15. */
function multiKey() {
return multiMode === "rand" ? "randN" : "splitN";
}
function multiN() {
var el = $("apMultiN");
if (multiMode && el && !String(el.value).trim()) return RND[multiKey()]; /* an empty box keeps the number it had */
var n = parseInt(el && el.value, 10);
if (!isFinite(n) || n < 1) n = 1;
if (n > 50) n = 50;
return n;
}
/* a question of the other mode, or of another number, goes: its button would book something else than it says */
function askGone() { var o = $("apSplitOut"); if (o && !ctx.multiBusy && o.querySelector && o.querySelector('[data-act="rand-partial"]')) o.innerHTML = ""; }
function setMultiN(n) { if (multiMode && Number(n) !== RND[multiKey()]) askGone();
n = Math.max(1, Math.min(50, n | 0));
var el = $("apMultiN");
if (el) el.value = String(n);
if (multiMode) {
RND[multiKey()] = n;
rndSave();
}
updateMultiHint();
}
function updateMultiHint() {
var h = $("apMultiHint");
if (!h) return;
var sel = Array.isArray(ctx.tableSel) ? ctx.tableSel : [], cnt = sel.length, n = multiN(), ok = cnt, used = 0, free = 0;
try {
var can = preflightLegs(sel).candidates; ok = can.length; free = can.filter(function (v) { return !usedAlready(v); }).length;
} catch (_e) {
ok = cnt; free = cnt;
}
sel.forEach(function(g) {
if (usedAlready(g)) used++;
});
var codesN = Math.ceil(ok / n);
if (multiMode === "split") h.textContent = cnt + " game" + (cnt === 1 ? "" : "s") + " in the slip" + (ok !== cnt ? " (" + ok + " bookable)" : "") + " → about " + codesN + " code" + (codesN === 1 ? "" : "s") + " of " + n + ". Split by kickoff time. Games SportyBet no longer offers are skipped and the next valid ones fill each code; one that SportyBet refuses at the booking itself is left out, and that code then has fewer games."; else if (multiMode === "rand") h.textContent = "Picks " + n + " random games from the slip (" + cnt + (ok !== cnt ? ", " + ok + " bookable" : "") + "). " + used + " game" + (used === 1 ? "" : "s") + " already used in earlier random codes are excluded until you tap Clear random." + (free < n ? " Only " + free + " left to pick from." : ""); else h.textContent = "";
}
function setMultiMode(m) {
askGone(); multiMode = multiMode === m ? "" : m;
var panel = $("apMultiPanel"), sp = $("apSplitBtn"), sh = $("apShuffleBtn");
if (panel) panel.style.display = multiMode ? "block" : "none";
if (sp) {
sp.classList.toggle("on", multiMode === "split");
sp.setAttribute("aria-pressed", multiMode === "split" ? "true" : "false");
}
if (sh) {
sh.classList.toggle("on", multiMode === "rand");
sh.setAttribute("aria-pressed", multiMode === "rand" ? "true" : "false");
}
if (multiMode) {
var t = $("apMultiTitle"), l = $("apMultiLbl"), go = $("apMultiGo");
if (t) t.textContent = multiMode === "rand" ? "🔀 Random picks" : "✂️ Split into codes";
if (l) l.textContent = multiMode === "rand" ? "Random games" : "Games per code";
    var nEl = $("apMultiN"), what = multiMode === "rand" ? "Random games" : "Games per code"; if (nEl) { nEl.setAttribute("aria-label", what); if (nEl.parentNode && nEl.parentNode.setAttribute) nEl.parentNode.setAttribute("title", what); }
if (go && !ctx.multiBusy) go.textContent = multiGoText();
var el = $("apMultiN");
if (el) el.value = String(RND[multiKey()]);
}
updateMultiHint();
}
function renderMultiTools(count) {
var row = $("apToolsRight");
if (!row) return;
row.style.display = count ? "flex" : "none";
if (!count && multiMode) setMultiMode(multiMode); else updateMultiHint();
}
function randomInt(m) {
try {
var u = new Uint32Array(1);
root.crypto.getRandomValues(u);
return u[0] % m;
} catch (_e) {
return Math.floor(Math.random() * m);
}
}
function shuffled(a) {
var r = a.slice();
for (var i = r.length - 1; i > 0; i--) {
var j = randomInt(i + 1), t = r[i];
r[i] = r[j];
r[j] = t;
}
return r;
}
