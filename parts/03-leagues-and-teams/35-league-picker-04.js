/* PART of index.html. */
(function bbDayLeaguesInstall() {
  /* Owner 2 Jan 2027: main page league list shows only leagues with matches on the selected day, like the other engines. */
  if (typeof document === "undefined") return;
  function select() { return document.getElementById("leagueSelect"); }
  var last = null;
  async function apply() {
    var s = select(); if (!s) return null;
    var day = window.__bbFixtureDay === 1 ? 1 : 0;
    try {
      var list = await bbSportyGetList(bbWorkerBase(), BB_SP_LOOKUP_PAGES, false);
      var target = getLocalDateKey(day), have = {}, memo = {};
      (list && list.events || []).forEach(function (e) {
        var ts = Number(e && e.estimateStartTime) || 0;
        if (!(ts > Date.now()) || getLocalDateKeyFromISO(new Date(ts).toISOString()) !== target) return;
        var tk = [e.__tid||"", e.__tn||e.tournamentName||"", e.__tcat||e.categoryName||""].join("|");
        if (!(tk in memo)) memo[tk] = String(window.BBAutoParlay.leagueForTournament({ id: e.__tid, name: String(e.__tn || e.tournamentName || e.competitionName || ""), category: { name: String(e.__tcat || e.categoryName || e.country || "") }, sport: { name: "Basketball" } }) || "");
        if (memo[tk]) have[memo[tk]] = 1;
      });
      var shown = 0;
      Array.prototype.forEach.call(s.options, function (o) {
        if (!o || !o.value) return;
        o.hidden = !have[o.value]; o.disabled = o.hidden;
        if (!o.hidden) shown++;
      });
      Array.prototype.forEach.call(s.querySelectorAll("optgroup"), function (g) {
        g.hidden = !Array.prototype.some.call(g.querySelectorAll("option"), function (o) { return !o.hidden; });
      });
      if (s.value && have[s.value] !== 1) s.value = "";
      last = { mode: "day-leagues", shown: shown, leagues: shown, day: day, at: Date.now() };
    } catch (_e) {
      Array.prototype.forEach.call(s.options, function (o) { o.hidden = false; o.disabled = false; });
      last = { mode: "full-registry-fallback", shown: s.options.length, leagues: s.options.length, day: day, at: Date.now() };
    }
    try { if (window.bbLeaguePicker && window.bbLeaguePicker.refresh) window.bbLeaguePicker.refresh(); } catch (_e2) {}
    return last;
  }
  window.bbDayLeagues = { apply: apply, state: function () { return last; } };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", apply); else apply();
})();
(function bbViewportFill() {
if (typeof document === "undefined") return;
var doc = document, root = doc.documentElement;
function isStandalone() {
try {
return !!(window.navigator.standalone || window.matchMedia && window.matchMedia("(display-mode: standalone)").matches);
} catch (_e) {
return false;
}
}
function measureBottomGap() {
var gap = 0;
try {
if (isStandalone()) {
var portrait = window.innerHeight >= window.innerWidth;
var sw = window.screen.width, sh = window.screen.height;
var full = portrait ? Math.max(sw, sh) : Math.min(sw, sh);
gap = Math.round(full - window.innerHeight);
if (!(gap > 0 && gap <= 80)) gap = 0;
}
} catch (_e) {
gap = 0;
}
root.style.setProperty("--bb-bottom-gap", gap + "px");
}
function measureTopRed() {
try {
if (!doc.body || doc.body.classList.contains("tracker-open")) return;
var h = doc.querySelector(".app-header");
if (!h) return;
var top = Math.max(0, Math.round(h.getBoundingClientRect().top + (window.pageYOffset || 0)));
root.style.setProperty("--bb-top-red", top + 1 + "px");
} catch (_e) {}
}
function toggleTop() {
try {
var y = window.pageYOffset || doc.scrollingElement && doc.scrollingElement.scrollTop || 0;
root.classList.toggle("bb-at-top", y <= 0);
} catch (_e) {}
}
function all() {
measureBottomGap();
measureTopRed();
toggleTop();
}
function init() {
all();
window.addEventListener("resize", all);
window.addEventListener("orientationchange", function() {
setTimeout(all, 250);
});
window.addEventListener("pageshow", all);
window.addEventListener("load", all);
window.addEventListener("scroll", toggleTop, {
passive: true
});
try {
if (window.visualViewport) window.visualViewport.addEventListener("resize", all);
} catch (_e) {}
try {
if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(all);
} catch (_e) {}
try {
var tm = doc.getElementById("trackerModal");
if (tm && typeof MutationObserver !== "undefined") new MutationObserver(function() {
measureBottomGap();
}).observe(tm, {
attributes: true,
attributeFilter: [ "class" ]
});
