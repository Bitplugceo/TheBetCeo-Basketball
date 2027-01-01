/* PART of index.html. Inside , piece 14 of 15. */
function setLeague(v, on) {
if (on && typeof bbIsExcludedWomenLeague === "function" && bbIsExcludedWomenLeague(v)) return;
var i = S.cfg.leagues.indexOf(v);
if (on && i < 0) S.cfg.leagues.push(v);
if (!on && i >= 0) S.cfg.leagues.splice(i, 1);
}
function openPanel() {
var m = $("apModal");
m.classList.add("open");
m.setAttribute("aria-hidden", "false");
render();
apShowReady();
try {
if (window.bbReady) window.bbReady.pull(false);
} catch (_rd) {}
try {
allPrefetch();
} catch (e) {}
}
function closePanel() {
var m = $("apModal");
m.classList.remove("open");
m.setAttribute("aria-hidden", "true");
render();
try {
if (typeof renderTrackedPicks === "function") renderTrackedPicks();
} catch (e) {}
}
function clearAll() {
ctx.want = false;
apIntentClear();
ctx.clears = (ctx.clears || 0) + 1; S.cfg = freshCfg();
S.games = {}; ctx.tableSel = []; ctx.bookKey = ""; ctx.loadedKey = "";
var bo0 = $("apBookOut"); if (bo0) bo0.innerHTML = "";
S.run.active = false;
S.run.discovered = {};
S.run.info = {};
ctx.lastErr = "";
var so0 = $("apSplitOut");
if (so0) so0.innerHTML = "";
save();
render();
}
function forgetAll() {
if (!root.confirm("Delete ALL saved predictions? The table is empty then, and stays empty until you tap Predict or choose leagues. Your selected leagues and settings stay; booking codes are cleared too. (Your tracker is not touched.)")) return;
ctx.want = false;
apIntentClear();
var keepCfg = JSON.parse(JSON.stringify(S.cfg));
S.run.forgot = 1; /* Design: The table stays empty until Predict is tapped or leagues are chosen; nothing else fills it. */
S.run.ignoreBefore = Date.now(); /* Design: When a new analysis is asked for, older saved predictions are not reused. */
S.games = {};
S.run.discovered = {};
S.run.info = {};
S.run.active = false;
S.cfg = keepCfg;
ctx.tableSel = [];
ctx.bookOdds = null;
bkReset();
if (typeof rndReset === "function") rndReset();
ctx.chkNote = "";
ctx.bookKey = "";
ctx.loadedKey = "";
var bo = $("apBookOut");
if (bo) bo.innerHTML = "";
var so1 = $("apSplitOut");
if (so1) so1.innerHTML = "";
save();
render();
}
