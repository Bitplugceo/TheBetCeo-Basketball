/* PART of index.html. */
(function bbDayLeaguesInstall() {
  /* Design: The main page always shows the full league list; the day filter belongs to Auto Parlay's own picker. */
  if (typeof document === "undefined") return;
  function select() { return document.getElementById("leagueSelect"); }
  function showAll(s) {
    if (!s || !s.options) return 0;
    var n = 0;
    Array.prototype.forEach.call(s.options, function (o) {
      if (!o || !o.value) return;
      o.hidden = false; o.disabled = false;
      if (o.dataset && o.dataset.bbDayHidden === "1") delete o.dataset.bbDayHidden;
      n++;
    });
    Array.prototype.forEach.call(s.querySelectorAll("optgroup"), function (g) { g.hidden = false; });
    try { if (window.bbLeaguePicker && typeof window.bbLeaguePicker.refresh === "function") window.bbLeaguePicker.refresh(); } catch (_e) {}
    return n;
  }
  var last = null;
  function apply() {
    var s = select();
    if (!s) return null;
    var n = showAll(s);
    last = { mode: "full-registry", shown: n, leagues: n, day: window.__bbFixtureDay === 1 ? 1 : 0, at: Date.now() };
    return last;
  }
  window.bbDayLeagues = { apply: apply, state: function () { return last; } };
  function init() { apply(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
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
