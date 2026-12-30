/* PART of index.html. */
/* Design: Full-screen pages cover the bottom edge of the phone; no white strip. */
(function () {
  "use strict";
  var root = document.documentElement, cur = "", busy = false;
  function solid(c) { var m = /rgba?\(([^)]+)\)/.exec(String(c || "")); if (!m) return ""; var p = m[1].split(",").map(function (x) { return parseFloat(x); }); if (p.length > 3 && !(p[3] >= 0.9)) return ""; /* half see-through is no colour of its own */ return "rgb(" + Math.round(p[0]) + "," + Math.round(p[1]) + "," + Math.round(p[2]) + ")"; }
  function bgOf(el, stop) { for (var e = el; e && e !== document.body && e !== root; e = e.parentElement) { var c = solid(getComputedStyle(e).backgroundColor); if (c) return c; if (e === stop) break; } return ""; }
  /* the full-screen page at this point: a small fixed thing on top of it, such as the refresh button, is passed over */
  function overlayAt(x, y, w, h) { for (var e = document.elementFromPoint(x, y); e && e !== document.body && e !== root; e = e.parentElement) { var cs = getComputedStyle(e); if (cs.position !== "fixed" || cs.display === "none" || cs.visibility === "hidden") continue; var r = e.getBoundingClientRect(); if (r.width >= w * 0.9 && r.height >= h * 0.6) return e; } return null; }
  function check() {
    busy = false;
    try {
      var w = window.innerWidth, h = window.innerHeight, ov = overlayAt(w / 2, h / 2, w, h) || overlayAt(w / 4, h * 0.4, w, h) || overlayAt(w * 0.75, h * 0.6, w, h);
      var col = "";
      if (ov) {
        var rb = ov.getBoundingClientRect(), y = Math.min(h - 2, rb.bottom - 2);
        var low = document.elementFromPoint(w / 2, Math.max(0, y));
        col = (low && ov.contains(low) ? bgOf(low, ov) : "") || bgOf(ov, ov);
      }
      if (col === cur) return; cur = col;
      if (col) { root.style.setProperty("--app-ov-bg", col); root.classList.add("app-ov-open"); }
      else root.classList.remove("app-ov-open");
    } catch (_e) {}
  }
  function soon() { if (busy) return; busy = true; setTimeout(check, 60); }
  function start() {
    try { new MutationObserver(soon).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["style", "class", "hidden", "open"] }); } catch (_e) {}
    window.addEventListener("resize", soon); window.addEventListener("orientationchange", soon); document.addEventListener("click", soon, true);
    var _ckN = 0;
    setInterval(function () { if (!document.hidden && (_ckN++ % 10 === 0 || Date.now() - (Number(window.__bbLastInteract) || 0) < 18e4)) check(); }, 1500); check();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
