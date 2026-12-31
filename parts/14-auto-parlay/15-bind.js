/* PART of index.html. Inside , piece 14 of 15. */
function copyText(t, done) {
function fallback() {
try {
var ta = document.createElement("textarea"), was = document.activeElement;
ta.value = t;
ta.setAttribute("readonly", "");
ta.style.position = "fixed";
ta.style.opacity = "0";
ta.style.left = "-9999px";
document.body.appendChild(ta);
var ok = false;
try { ta.select(); ok = document.execCommand("copy"); } catch (_c) {} finally { ta.remove(); try { if (was && was !== document.body) was.focus({ preventScroll: true }); } catch (_f) {} }
done(!!ok);
} catch (e) {
done(false);
}
}
try {
if (navigator.clipboard && navigator.clipboard.writeText) {
navigator.clipboard.writeText(t).then(function() {
done(true);
}, fallback);
return;
}
} catch (e) {}
fallback();
}
var _apBoardCache = null;
async function apSportyBoard(maxPages) {
var _ttl = _apBoardCache && _apBoardCache.complete ? 3e5 : 6e4;
if (_apBoardCache && Date.now() - Number(_apBoardCache.at || 0) < _ttl) return _apBoardCache;
var base = bbWorkerBase();
var lst = await bbSportyGetList(base, Math.max(4, Math.min(40, Number(maxPages) || 40)), false);
var keys = new Set(), pairs = [];
(lst.events || []).forEach(function (ev) {
var home = String(ev && ev.homeTeamName || ""), away = String(ev && ev.awayTeamName || "");
var h = bbNormTeam(home), a = bbNormTeam(away);
if (h && h.length && a && a.length) {
keys.add(h.join(" ") + "|" + a.join(" "));
pairs.push([home, away, Number(ev && ev.estimateStartTime) || 0]);
}
});
var _trusted = !!(lst && !lst.partial && (lst.failedPages || []).length === 0 && keys.size && lst.complete);
_apBoardCache = { at: Date.now(), keys: keys, pairs: pairs, count: keys.size, complete: _trusted };
return _apBoardCache;
}
async function apBoardFilter(opts) {
var list = Array.prototype.slice.call(opts || []);
try {
var b = await apSportyBoard();
var board = b && b.complete && b.keys && b.keys.size ? b : null;
if (!board) {
bbApBoardWarn("SportyBet fixture coverage incomplete — listing filter skipped", { league: "scan" });
return list;
}
return list.filter(function (o) {
var h = String(o && (o.home || o.dataset && o.dataset.home) || ""), a = String(o && (o.away || o.dataset && o.dataset.away) || "");
if (!h || !a) return false;
var key = bbNormTeam(h).join(" ") + "|" + bbNormTeam(a).join(" ");
if (board.keys.has(key)) return true;
if ((board.pairs || []).some(function (pair) {
return (bbStrictTeamNameMatch(h, pair[0]) && bbStrictTeamNameMatch(a, pair[1])) || (bbStrictTeamNameMatch(h, pair[1]) && bbStrictTeamNameMatch(a, pair[0]));
})) return true;
var t = Date.parse(String(o && (o.eventDate || o.dataset && o.dataset.eventDate) || ""));
if (!isFinite(t)) return false;
return (board.pairs || []).some(function (pair) {
if (bbGameSides(h, a, t, pair[0], pair[1], pair[2])) return true;
if (!(pair[2] > 0) || Math.abs(pair[2] - t) > 10 * 60000) return false;
return bbStrictTeamNameMatch(h, pair[0]) || bbStrictTeamNameMatch(a, pair[1]) || bbStrictTeamNameMatch(h, pair[1]) || bbStrictTeamNameMatch(a, pair[0]);
});
});
} catch (_abfE) { return list; }
}
function openLeagues() {
var m = $("apLeagueModal"), q = $("apLeagueSearch");
ctx.leaguesWere = S.cfg.leagues.slice().sort().join("|");
q.value = "";
m.classList.add("open");
m.setAttribute("aria-hidden", "false");
drawLeagues("");
}
function closeLeagues() {
var m = $("apLeagueModal");
m.classList.remove("open");
m.setAttribute("aria-hidden", "true");
S.cfg.leagues = S.cfg.leagues.filter(function(v, i, a) {
return a.indexOf(v) === i;
});
if (ctx.leaguesWere !== S.cfg.leagues.slice().sort().join("|")) S.run.forgot = 0; /* looking at the list without a change does not fill a table that was emptied */
save();
render();
apShowReady();
}
function drawLeagues(q) {
q = String(q || "").toLowerCase().trim();
drawLeaguesAll(q);
}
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
if (!root.confirm("Delete ALL saved predictions? The table is empty then, and stays empty until you tap Predict or choose leagues. Your selected leagues, settings and booking codes stay. (Your tracker is not touched.)")) return;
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
function bind() {
var hb = $("trackerAutoParlayBtn");
if (hb) hb.addEventListener("click", openPanel);
$("apClose").addEventListener("click", closePanel);
$("apPill").addEventListener("click", openPanel);
$("apPill").addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openPanel(); } });
function setLegs(n) {
S.cfg.legs = clampInt(n, 1, SlipMix.MAX, S.cfg.legs); S.cfg.noCap = 1;
save();
render();
}
$("apLegsMinus").addEventListener("click", function() {
setLegs(SlipMix.step(S.cfg.legs, -1, Number(ctx.canLegs) || 0));
});
$("apLegsPlus").addEventListener("click", function() {
setLegs(SlipMix.step(S.cfg.legs, 1, Number(ctx.canLegs) || 0));
});
$("apLegs").addEventListener("input", function() {
var raw = String($("apLegs").value || "").trim();
if (!/^\d{1,3}$/.test(raw)) return;
var n = parseInt(raw, 10);
if (n >= 1 && n <= SlipMix.MAX && n !== S.cfg.legs) setLegs(n);
});
$("apLegs").addEventListener("change", function() {
setLegs(SlipMix.typed($("apLegs").value)); $("apLegs").value = SlipMix.box(S.cfg.legs);
});
function setDay(d) {
if (ctx.running) {
if ($("apStatus")) $("apStatus").textContent = "Wait until this run is finished, then change the day.";
return;
}
S.cfg.day = d;
save();
render();
apShowReady();
var modal = $("apLeagueModal");
if (modal && modal.classList.contains("open")) {
drawLeagues($("apLeagueSearch") && $("apLeagueSearch").value || "");
}
}
function positionApDayMenu() {
  var menu = $("apDayMenu"), btn = $("apDayBtn");
  if (!menu || !btn || !menu.classList.contains("open")) return;
  var r = btn.getBoundingClientRect(), vw = Math.max(320, window.innerWidth || 320), vh = Math.max(320, window.innerHeight || 320);
  menu.style.position = "fixed"; menu.style.right = "auto"; menu.style.bottom = "auto"; menu.style.transform = "none";
  menu.style.width = Math.max(120, Math.round(r.width)) + "px";
  menu.style.maxWidth = Math.max(120, vw - 16) + "px";
  menu.style.maxHeight = Math.max(100, vh - 16) + "px";
  menu.style.left = "8px"; menu.style.top = "8px";
  var mr = menu.getBoundingClientRect(), mw = Math.min(mr.width || 120, vw - 16), mh = Math.min(mr.height || 90, vh - 16);
  var left = Math.max(8, Math.min(r.left, vw - mw - 8));
  var top = r.bottom + 4;
  if (top + mh > vh - 8) top = r.top - mh - 4;
  top = Math.max(8, Math.min(top, vh - mh - 8));
  menu.style.left = Math.round(left) + "px"; menu.style.top = Math.round(top) + "px";
}
function closeApDayMenu() {
  var menu = $("apDayMenu");
  if (menu) menu.classList.remove("open"); $("apDayBtn").setAttribute("aria-expanded", "false");
}
function openApDayMenu() {
  var menu = $("apDayMenu");
  if (!menu) return;
  if (menu.parentNode !== document.body) document.body.appendChild(menu);
  menu.classList.add("open"); $("apDayBtn").setAttribute("aria-expanded", "true");
  positionApDayMenu();
}
$("apDayBtn").addEventListener("click", function(e) {
  e.stopPropagation();
  var menu = $("apDayMenu");
  if (menu && menu.classList.contains("open")) closeApDayMenu(); else openApDayMenu();
});
$("apDayMenu").addEventListener("click", function(e) {
  e.stopPropagation();
  var b = e.target && e.target.closest && e.target.closest("button");
  if (!b) return;
  setDay(Number(b.dataset.d) === 1 ? 1 : 0);
  closeApDayMenu();
});
document.addEventListener("click", function(e) {
  var menu = $("apDayMenu"), btn = $("apDayBtn");
  if (!menu || !menu.classList.contains("open")) return;
  if (menu.contains(e.target) || btn && (btn === e.target || btn.contains(e.target))) return;
  closeApDayMenu();
});
window.addEventListener("resize", positionApDayMenu, { passive: true });
window.addEventListener("scroll", positionApDayMenu, true);
$("apSettingsBtn").addEventListener("click", function() {
var s = $("apSettings");
if (!s) return;
s.classList.toggle("open");
$("apSettingsBtn").classList.toggle("on", s.classList.contains("open")); $("apSettingsBtn").setAttribute("aria-expanded", s.classList.contains("open") ? "true" : "false");
});
function seg(id, fn) {
$(id).addEventListener("click", function(e) {
var b = e.target && e.target.closest && e.target.closest("button");
if (!b) return;
fn(b);
save();
render();
});
}
seg("apGradeSeg", function(b) {
S.cfg.minGrade = b.dataset.g;
});
seg("apRankSeg", function(b) {
S.cfg.rankBy = b.dataset.r === "TIME" ? "TIME" : "WIN" ;
});
$("apSortTime").addEventListener("click", function() {
ctx.sortTime = ctx.sortTime !== true;
$("apSortTime").classList.toggle("on", ctx.sortTime === true);
$("apSortTime").setAttribute("aria-pressed", ctx.sortTime === true ? "true" : "false");
render();
});
$("apLeaguesBtn").addEventListener("click", openLeagues);
$("apLeagueDone").addEventListener("click", closeLeagues);
$("apLeagueSearch").addEventListener("input", function() {
drawLeagues($("apLeagueSearch").value);
});
$("apLeagueList").addEventListener("change", function(e) {
var t = e.target;
if (t && t.type === "checkbox") {
setLeague(t.value, t.checked);
save();
updateLeagueCount();
}
});
(function bindLeagueAZ() {
var az = $("apLeagueAZ"), list = $("apLeagueList");
if (!az || !list) return;
var dragging = false, lastJ = "";
function jump(L) {
var h = $("apLL_" + L);
if (h) { h.style.position = "static"; var top = h.offsetTop; h.style.position = ""; list.scrollTop = top; }
}
function go(y) {
if (!az.children.length) return;
var letters = Array.prototype.map.call(az.children, function (b) { return b.dataset.l; }), r = az.getBoundingClientRect(), i = Math.floor((y - r.top) / (r.height / letters.length));
i = Math.max(0, Math.min(letters.length - 1, i));
var L = letters[i], k;
if (!$("apLL_" + L)) {
for (k = i; k < letters.length && !$("apLL_" + letters[k]); k++) ;
if (k >= letters.length) for (k = i; k >= 0 && !$("apLL_" + letters[k]); k--) ;
L = letters[k];
}
if (L && L !== lastJ) {
lastJ = L;
jump(L);
}
}
az.addEventListener("click", function(e) {
var b = e.target && e.target.closest ? e.target.closest("b[data-l]") : null;
if (b && !b.classList.contains("off")) jump(b.dataset.l);
});
az.addEventListener("touchstart", function(e) {
var t = e.touches && e.touches[0];
if (t) {
dragging = true;
lastJ = "";
go(t.clientY);
}
}, {
passive: true
});
az.addEventListener("touchmove", function(e) {
var t = e.touches && e.touches[0];
if (t && dragging) go(t.clientY);
}, {
passive: true
});
az.addEventListener("touchend", function() {
dragging = false;
lastJ = "";
}, {
passive: true
});
az.addEventListener("touchcancel", function() {
dragging = false;
lastJ = "";
}, {
passive: true
});
if (window.PointerEvent) {
az.addEventListener("pointerdown", function(e) {
if (e.pointerType === "touch") return;
dragging = true;
lastJ = "";
try {
az.setPointerCapture(e.pointerId);
} catch (_e) {}
go(e.clientY);
}, {
passive: true
});
az.addEventListener("pointermove", function(e) {
if (e.pointerType !== "touch" && dragging) go(e.clientY);
}, {
passive: true
});
az.addEventListener("pointerup", function() {
dragging = false;
lastJ = "";
}, {
passive: true
});
az.addEventListener("pointercancel", function() {
dragging = false;
lastJ = "";
}, {
passive: true
});
}
})();
$("apLeagueAll").addEventListener("click", function() {
var boxes = $("apLeagueList").querySelectorAll("input[value]");
if (!boxes.length) return;
Array.prototype.forEach.call(boxes, function(cb) {
cb.checked = true;
setLeague(cb.value, true);
});
save();
updateLeagueCount();
});
$("apLeagueNone").addEventListener("click", function() {
Array.prototype.forEach.call($("apLeagueList").querySelectorAll("input[value]"), function(cb) {
cb.checked = false;
setLeague(cb.value, false);
});
save();
updateLeagueCount();
});
$("apStart").addEventListener("click", function() {
apAskNotifyOnce();
ctx.chkNote = "";
var resumePending = counts(dayKeyOf(S.cfg.day)).pending > 0;
runLoop(!resumePending).catch(function(e) {
ctx.lastErr = String(e && e.message || e);
render();
});
});
$("apPause").addEventListener("click", pauseRun);
bindMulti();
$("apClear").addEventListener("click", clearAll);
$("apForget").addEventListener("click", forgetAll);
document.addEventListener("visibilitychange", function() {
if (document.visibilityState === "visible" && ctx.running) acquireWake();
});
}
