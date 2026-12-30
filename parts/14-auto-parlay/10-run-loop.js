/* PART of index.html. Inside , piece 9 of 15. */
function apIntentGet() {
try {
var it = JSON.parse(localStorage.getItem(AP_INTENT_KEY) || "null");
if (!it || typeof it !== "object" || !it.dk || !(Number(it.at) <= Date.now() + 6e4 && Date.now() - Number(it.at) < AP_INTENT_MAX_MS)) return null;
return it;
} catch (e) {
return null;
}
}
function apAutoResume(triesLeft) {
var it = apIntentGet();
if (!it) {
apIntentClear();
return;
}
if (!S || ctx.running) return;
var engineReady = !!($("leagueSelect") && typeof loadFixtures === "function" && typeof bbSportyLookup === "function");
if (!engineReady) {
if (triesLeft > 0) setTimeout(function() {
apAutoResume(triesLeft - 1);
}, 1e3);
return;
}
var dk = dayKeyOf(S.cfg.day);
if (it.dk !== dk) {
var off = keyToOffset(it.dk);
if (!isFinite(off) || off < 0 || off > 1) {
apIntentClear();
return;
}
S.cfg.day = off;
dk = dayKeyOf(off);
}
if (!S.cfg.leagues.length) {
apIntentClear();
return;
}
ctx.chkDay = dayKeyOf(S.cfg.day); ctx.chkNote = "Continued automatically after the app was closed";
runLoop(false).catch(function(e) {
ctx.lastErr = String(e && e.message || e);
render();
});
}
function apAutoResumeSoon() {
if (apIntentGet()) setTimeout(function() {
apAutoResume(30);
}, 3e3); else apIntentClear();
}
function apNotifyDone() {
try {
if (!root.Notification || Notification.permission !== "granted") return;
var c = counts(dayKeyOf(S.cfg.day)), body = c.play + " play" + (c.play === 1 ? "" : "s") + " found out of " + c.total + " game" + (c.total === 1 ? "" : "s");
if (!c.total) body = apNoGamesText(dayKeyOf(S.cfg.day));
if (typeof window.bbApDone === "function") { window.bbApDone(body); return; }
if (navigator.serviceWorker && navigator.serviceWorker.ready) navigator.serviceWorker.ready.then(function(reg) {
reg.showNotification("Auto Parlay finished", {
body: body,
tag: "bb-ap-done"
});
}).catch(function() {
try {
new Notification("Auto Parlay finished", {
body: body
});
} catch (e) {}
}); else new Notification("Auto Parlay finished", {
body: body
});
} catch (e) {}
}
function apAskNotifyOnce() {
try {
if (!root.Notification || Notification.permission !== "default" || localStorage.getItem("BB_AP_NOTIF_ASKED")) return;
localStorage.setItem("BB_AP_NOTIF_ASKED", "1");
Notification.requestPermission();
} catch (e) {}
}
async function runLoop(fresh) {
if (ctx.running) return;
if (_apFill) await _apFill.done;
if (ctx.running) return;
ctx.running = true;
ctx.want = true;
S.run.forgot = 0;
ctx.lastErr = "";
root.__bbAutoParlayRunning = true;
var dk = dayKeyOf(S.cfg.day);
if (fresh) {
S.run.discovered = {};
scopeGames(dk).forEach(function(g) {
var again = [ "error", "nodata", "noline", "gone" ].indexOf(g.status) >= 0;
if (!again && (g.status === "projection" || g.status === "noplay")) again = !!apSavedPredictionFor(g) || apBrokenGame(g) || apNoLineGame(g);
if (!again && g.src === "shadow" && Number(g.shadowCapturedAtMs) < apForgottenAt()) again = true;
if (again) {
g.status = "pending";
g.err = "";
}
});
}
S.run.active = true;
save();
render();
bbApLog("INFO", fresh ? "run started (fresh)" : "run resumed", { day: dk, leagues: S.cfg.leagues.slice(0, 40), leagueCount: S.cfg.leagues.length });
acquireWake();
apIntentSet();
try {
/* Design: Saved predictions fill the table before anything is fetched. */
var _shadowLocalSeeded = 0;
try {
  _shadowLocalSeeded = apSeedShadowGamesForDay(dk);
  if (_shadowLocalSeeded && ctx.want) await apProcessShadowFastQueue(dk);
} catch (_shadowLocalErr) {
  bbApLog("WARN", "local shadow cache unavailable; continuing without blocking", { error: String(_shadowLocalErr && _shadowLocalErr.message || _shadowLocalErr).slice(0, 120) });
}
/* Design: the saved forecasts for the day are asked for beside the fixture lists; neither waits for the other. */
var _shadowRemoteDone = false, _shadowRemoteP = apLoadShadowFastDay(dk).then(function (n) { }, function (_shadowRemoteErr) {
  bbApLog("WARN", "date-indexed shadow lookup unavailable; ordinary discovery continues", { error: String(_shadowRemoteErr && _shadowRemoteErr.message || _shadowRemoteErr).slice(0, 120) });
}).then(function () { _shadowRemoteDone = true; });
var _shadowRemoteUsed = false, _useShadowRemote = async function () {
  if (!_shadowRemoteDone || _shadowRemoteUsed || !ctx.want) return;
  _shadowRemoteUsed = true;
try { if (apSeedShadowGamesForDay(dk)) await apProcessShadowFastQueue(dk); } catch (_remoteUse) { bbApLog("WARN", "downloaded ready predictions could not be applied; the run goes on", { error: String(_remoteUse && _remoteUse.message || _remoteUse).slice(0, 120) }); }
};
for (var i = 0; i < S.cfg.leagues.length && ctx.want; i++) {
var lg = S.cfg.leagues[i], dkey = lg + "|" + dk;
if (typeof bbIsExcludedWomenLeague === "function" && bbIsExcludedWomenLeague(lg)) continue;
if (S.run.discovered[dkey]) continue;
var _tDisc0 = Date.now();
try {
var _found = await discover(lg, dk);
var _boardN = 0;
try {
_boardN = Number(bbAllLeaguesForDay(dk).leagues[lg]) || 0;
} catch (_blE) {}
if (!(Number(_found) > 0) && _boardN > 0) {
var _noGameMsg = "Games not loaded — " + leagueLabel(lg) + " (" + _boardN + " in the list, 0 loaded)";
ctx.lastErr = ctx.lastErr ? ctx.lastErr + "; " + _noGameMsg : _noGameMsg;
bbApLog("ERROR", "selected league produced no games — Cloudbet fixture board shows games but engine discovery found none", { league: lg, boardGames: _boardN, found: Number(_found) || 0, ms: Date.now() - _tDisc0 });
} else {
S.run.discovered[dkey] = 1;
bbApLog("INFO", "league discovered", { league: lg, found: Number(_found) || 0, ms: Date.now() - _tDisc0 });
}
} catch (e) {
S.run.info[dkey] = {
n: 0,
fresh: 0,
err: String(e && e.message || e).slice(0, 100),
at: Date.now()
};
ctx.lastErr = (ctx.lastErr ? ctx.lastErr + "; " : "") + "Games of " + leagueLabel(lg) + " could not be loaded, tap Build my slip again";
bbApLog("ERROR", "league discovery failed — will retry on next run", { league: lg, error: String(e && e.message || e).slice(0, 120), ms: Date.now() - _tDisc0 });
}
save();
renderProgressOnly();
await _useShadowRemote();
}
if (ctx.want && !_shadowRemoteDone) await withTimeout(_shadowRemoteP, 3e3);
await _useShadowRemote();
if (ctx.want) render();
var queue = Object.freeze(pendingFor(dk).slice()), queueIndex = 0, processedSinceFullRender = 0;
bbApLog("INFO", "fixed sequential queue created", { games: queue.length, order: "fixture discovery/list order" });
for (;;) {
if (!ctx.want) break;
while (queueIndex < queue.length && queue[queueIndex].status !== "pending") queueIndex++;
var position = queueIndex + 1;
var g = queue[queueIndex++];
if (!g) break;
bbApLog("INFO", "game started in sequence", { position: position, total: queue.length, league: g.league || "", home: g.home || "", away: g.away || "" });
var turns = "";try {
turns = await predictOne(g);
} catch (e) {
setErr(g, e && e.message || e);
}
if (g.status !== "pending") {
if (g.status === "play") bbApLog("INFO", "pick saved", { league: g.league || "", home: g.home || "", away: g.away || "", pick: g.best && g.best.pick || "", grade: g.best && g.best.grade || "" });
else if (g.status === "noline") bbApLog("WARN", "game finished without lines", { league: g.league || "", home: g.home || "", away: g.away || "", why: String(g.err || "").slice(0, 140) });
else if (g.status === "gone") bbApLog("WARN", "game skipped (started or passed)", { league: g.league || "", home: g.home || "", away: g.away || "", why: String(g.err || "").slice(0, 140) });
else if (g.status === "nodata" || g.status === "projection" || g.status === "noplay") bbApLog("INFO", "game finished with no pick", { league: g.league || "", home: g.home || "", away: g.away || "", status: g.status, why: String(g.err || "").slice(0, 140) });

} else if (ctx.want && turns === "again") queueIndex--;
else if (ctx.want) {
g.status = "error";
g.err = g.err || "Skipped";
}
save();
processedSinceFullRender++;
renderLive();
if (processedSinceFullRender % 5 === 0) {
try {
if (typeof renderTrackedPicks === "function") renderTrackedPicks();
} catch (e) {}
}
}
} finally {
var finished = ctx.want;
ctx.running = false; if (S.run.forgot) S.games = {};
ctx.want = false;
root.__bbAutoParlayRunning = false;
S.run.active = false;
apIntentClear();
save();
releaseWake();
render();
try {
bbApLog("INFO", finished ? "run finished" : "run stopped", counts(dk));
} catch (_apDoneE) {}
if (finished) {
}
/* Design: games the bookmaker's list did not bring are filled from the ready predictions first; only then is the result told. */
apShowReady(true).then(function() {
if (finished && !ctx.running) apNotifyDone();
}).catch(function() {});
}
}
function pauseRun() {
ctx.want = false;
S.run.active = false;
apIntentClear();
save();
render();
}
function counts(dk) {
var c = {
total: 0,
play: 0,
noplay: 0,
nodata: 0,
noline: 0,
error: 0,
pending: 0,
gone: 0,
projection: 0
};
scopeGames(dk).forEach(function(g) {
c.total++;
if (c[g.status] != null) c[g.status]++;
});
c.noplay += c.projection;
return c;
}
var _rlLast = 0, _rlTimer = 0;
function renderLive() {
var gap = 100;
try {
gap = Math.min(700, 100 + Object.keys(S && S.games || {}).length * 2);
} catch (_eGap) {}
function go() {
_rlTimer = 0;
_rlLast = Date.now();
try {
render();
} catch (_eRl) {}
}
var wait = gap - (Date.now() - _rlLast);
if (wait <= 0) {
if (_rlTimer) {
clearTimeout(_rlTimer);
_rlTimer = 0;
}
go();
return;
}
if (!_rlTimer) _rlTimer = setTimeout(go, wait);
}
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
if (document.activeElement !== $("apLegs")) $("apLegs").value = S.cfg.legs;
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
$("apStart").textContent = running ? ctx.want ? "Running…" : "Pausing…" : c.pending ? "▶ Resume" : "Build my slip";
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
status.textContent = S.cfg.leagues.length ? "Ready — tap Build my slip to scan selected leagues." : "Choose leagues and tap Build my slip.";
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
if (window.bbSpecials) window.bbSpecials.list($("apSpecials"), { leagues: S.cfg.leagues, day: S.cfg.day, dayOf: function(ms) { return typeof keyToOffset === "function" ? keyToOffset(getLocalDateKeyFromISO(new Date(ms).toISOString())) : NaN; }, games: scopeGames(dk), start: startMs, label: leagueLabel });
try {
renderBook();
} catch (eBk) {}
}
