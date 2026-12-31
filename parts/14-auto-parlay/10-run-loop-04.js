/* PART of index.html. Inside , piece 9 of 15. */
function renderProgressOnly() {
if (!$("apModal")) return;
var c = counts(dayKeyOf(S.cfg.day)), done = c.total - c.pending;
var pct = c.total ? Math.round(done / c.total * 100) : ctx.running ? 2 : 0;
var status = $("apStatus");
if (status) status.textContent = (ctx.running ? "Processing " : "") + pct + "% · " + done + "/" + c.total + " processed · " + c.play + " play · " + c.noplay + " no play · " + c.pending + " pending" + (ctx.lastErr ? " · Warning: " + ctx.lastErr : "");
var bar = $("apBar") && $("apBar").querySelector("i");
if (bar) {
bar.style.width = Math.max(ctx.running && !c.total ? 4 : 0, pct) + "%";
bar.style.opacity = ctx.running || c.total ? "1" : "0.35";
}
var pill = $("apPill");
if (pill) pill.textContent = "Auto Parlay · " + done + "/" + c.total;
}
function render() {
if (!$("apModal")) return;
var dk = dayKeyOf(S.cfg.day), c = counts(dk), running = ctx.running;
if (document.activeElement !== $("apLegs")) $("apLegs").value = SlipMix.box(S.cfg.legs);
var dayBtn = $("apDayBtn");
if (dayBtn) dayBtn.textContent = (S.cfg.day === 0 ? "Today" : "Tomorrow") + " ▾";
var dayMenu = $("apDayMenu");
if (dayMenu) {
Array.prototype.forEach.call(dayMenu.querySelectorAll("button"), function(b) {
b.className = Number(b.dataset.d) === S.cfg.day ? "on" : ""; b.setAttribute("aria-pressed", b.className === "on" ? "true" : "false");
});
}
function markSeg(id, pred) {
var el = $(id);
if (!el) return;
Array.prototype.forEach.call(el.children, function(b) {
b.className = pred(b) ? "on" : ""; b.setAttribute("aria-pressed", b.className === "on" ? "true" : "false");
});
}
markSeg("apGradeSeg", function(b) {
return b.dataset.g === S.cfg.minGrade;
});
markSeg("apRankSeg", function(b) {
return b.dataset.r === (S.cfg.rankBy || "WIN");
});
$("apLeaguesBtn").textContent = S.cfg.leagues.length ? "Leagues (" + S.cfg.leagues.length + ")" : "Leagues";
$("apStart").disabled = running || !S.cfg.leagues.length;
$("apPause").disabled = !running || !ctx.want;
$("apStart").textContent = running ? ctx.want ? "Running…" : "Pausing…" : c.pending ? "▶ Resume" : "▶ Predict";
var done = c.total - c.pending, pct = c.total ? Math.round(done / c.total * 100) : running ? 2 : 0;
var status = $("apStatus");
if (status) {
if (running && c.total) {
status.innerHTML = "<b>" + pct + "%</b> · " + done + "/" + c.total + " processed · ✅ " + c.play + " play · ⛔ " + c.noplay + " no play" + (c.pending ? " · ⏳ " + c.pending + " left" : "") + (c.nodata ? " · ⚠ " + c.nodata + " no data" : "") + (c.noline ? " · ⏭ " + c.noline + " no lines (skipped)" : "") + (c.gone ? " · 🚫 " + c.gone + " dropped (started / not in match list)" : "") + (c.error ? " · ❌ " + c.error + " failed" : "") + (ctx.lastErr ? " · ⚠ " + esc(ctx.lastErr) : "");
} else if (running && !c.total) {
status.innerHTML = "<b>…</b> Discovering games in selected leagues…" + (ctx.lastErr ? " · ⚠ " + esc(ctx.lastErr) : "");
} else if (c.total) {
status.innerHTML = "<b>" + pct + "%</b> · " + done + "/" + c.total + " processed · ✅ " + c.play + " play · ⛔ " + c.noplay + " no play" + (c.nodata ? " · ⚠ " + c.nodata + " no data" : "") + (c.noline ? " · ⏭ " + c.noline + " no lines (skipped)" : "") + (c.gone ? " · 🚫 " + c.gone + " dropped (started / not in match list)" : "") + (c.error ? " · ❌ " + c.error + " failed" : "") + (ctx.chkNote && ctx.chkDay === dayKeyOf(S.cfg.day) ? " · 🔄 " + ctx.chkNote : "") + (ctx.lastErr ? " · ⚠ " + esc(ctx.lastErr) : "");
} else if (ctx.lastErr) {
status.textContent = "Error: " + ctx.lastErr;
} else {
status.textContent = S.cfg.leagues.length ? "Ready — tap Predict to scan selected leagues." : "Choose leagues and tap Predict.";
}
}
var bar = $("apBar") && $("apBar").querySelector("i");
if (bar) {
bar.style.width = Math.max(running && !c.total ? 4 : 0, pct) + "%";
bar.style.opacity = running || c.total ? "1" : "0.35";
}
var pill = $("apPill");
if (pill) {
var open = $("apModal").classList.contains("open");
pill.className = running && !open ? "show" : "";
pill.textContent = "🎯 Auto Parlay · " + done + "/" + c.total;
}
renderAllGames(dk, c);
try {
renderBook();
} catch (eBk) {}
}
