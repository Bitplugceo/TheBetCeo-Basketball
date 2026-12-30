/* PART of index.html. */
(function () {
  "use strict";
  var doc = document, root = doc.documentElement, stack = [], savedY = 0, back = 0, busy = false, queued = false, strip = null, mo = null, pending = [], cur = { ov: null, sc: null }, zOf = new WeakMap(), yOf = new WeakMap();
  var MARKS = ["v4-park", "v4-anc", "v4-flow-on", "v4-chain", "v4-scroller", "v4-stick", "v4-pad", "v4-fix"];
  var NAMED = '[id$="Modal"],[id$="Overlay"],[id$="Sheet"],[id$="Lab"],[id$="Page"],[class*="modal"],[class*="overlay"]';
  function cs(el) { try { return getComputedStyle(el); } catch (_e) { return null; } }
  function alphaOf(c) { if (!c || c === "transparent") return 0; var m = /rgba?\(([^)]+)\)/.exec(c); if (!m) return 1; var p = m[1].split(/[ ,\/]+/).filter(Boolean); return p.length > 3 ? parseFloat(p[3]) : 1; }
  function isOpenStyle(el, s, parked) {
    if (!el || !el.isConnected || !s || s.display === "none" || parseFloat(s.opacity) < 0.5) return false;
    if (!parked && s.visibility === "hidden") return false;
    for (var p = el.parentElement; p && p !== doc.body; p = p.parentElement) { var ps = cs(p); if (!ps || ps.display === "none") return false; }
    return true;
  }
  function stillOpen(el) { return isOpenStyle(el, cs(el), el.classList.contains("v4-park")); }
  function sheetOf(el) {
    for (var c = el.firstElementChild; c; c = c.nextElementSibling) {
      var s2 = cs(c); if (!s2 || s2.display === "none" || alphaOf(s2.backgroundColor) < 0.9) continue;
      var r = c.getBoundingClientRect();
      if (r.width >= innerWidth * 0.9 && r.height >= innerHeight * 0.8 && r.bottom >= innerHeight - 2) return c;
    }
    return null;
  }
  function opaque(el, s) {
    if (alphaOf(s.backgroundColor) >= 0.9) return true;
    var c = sheetOf(el), p = c && (cs(c) || {}).position;
    return !!c && p !== "absolute" && p !== "fixed";
  }
  function isFullOverlay(el) {
    if (!el || el.nodeType !== 1 || el === strip || el === doc.body || el.hasAttribute("data-v4-skip")) return false;
    var tag = el.tagName; if (tag === "SCRIPT" || tag === "STYLE" || tag === "LINK" || tag === "META" || tag === "TEMPLATE") return false;
    var s = cs(el); if (!s || s.position !== "fixed" || !isOpenStyle(el, s, false)) return false;
    var r = el.getBoundingClientRect();
    if (r.width < innerWidth * 0.9 || r.top > 2 || r.height < innerHeight * 0.8) return false;
    return opaque(el, s);
  }
  function lockedY() { var t = parseFloat((doc.body && doc.body.style.top) || ""); if (t < 0) return -t; return window.scrollY || window.pageYOffset || 0; }
  function findScroller(ov) {
    var orr = ov.getBoundingClientRect(), minH = orr.height * 0.4, best = null, bestH = 0, all = ov.getElementsByTagName("*");
    for (var i = 0; i < all.length && i < 6000; i++) {
      var el = all[i], h = el.clientHeight; if (h < minH || h <= bestH) continue;
      var s = cs(el); if (!s || !/(auto|scroll)/.test(s.overflowY) || s.position === "fixed" || s.position === "absolute") continue;
      if (el.getBoundingClientRect().bottom > orr.bottom + 2) continue;
      best = el; bestH = h;
    }
    return best;
  }
  function bgOf(el) { while (el && el.nodeType === 1) { var s = cs(el); if (s && alphaOf(s.backgroundColor) >= 0.9) return s.backgroundColor; el = el.parentElement; } return ""; }
  function fullH() {
    var h = innerHeight;
    try { if ((navigator.standalone || matchMedia("(display-mode: standalone)").matches) && screen.height) h = Math.max(h, innerHeight >= innerWidth ? Math.max(screen.width, screen.height) : Math.min(screen.width, screen.height)); } catch (_e) {}
    return h + "px";
  }
  var shimmed = null;
  function stuckH() { var l = doc.getElementsByClassName("v4-stick"), h = strip ? strip.getBoundingClientRect().height : 0; if (l.length) { var last = l[l.length - 1]; h += (parseFloat(last.style.getPropertyValue("--v4-top")) || 0) + last.getBoundingClientRect().height; } return h; }
  function listTop(sc) { return sc.getBoundingClientRect().top + (window.scrollY || 0) - stuckH(); }
  function shim(sc) {
    if (shimmed === sc) return; unshim();
    try { Object.defineProperty(sc, "scrollTop", { configurable: true, get: function () { return Math.max(0, (window.scrollY || 0) - listTop(sc)); }, set: function (v) { window.scrollTo(0, Math.max(0, listTop(sc) + (Number(v) || 0))); } }); shimmed = sc; } catch (_e) {}
  }
  function unshim() { if (shimmed) { try { delete shimmed.scrollTop; } catch (_e) {} shimmed = null; } }
  function setVar(el, k, v) { if (el.style.getPropertyValue(k) !== v) el.style.setProperty(k, v); }
  function apply() {
    var want = new Map(), ov = stack[stack.length - 1];
    function mark(el, c) { var set = want.get(el); if (!set) want.set(el, set = []); set.push(c); }
    if (ov) {
      for (var el = ov; el && el !== doc.body && el.parentElement; el = el.parentElement) {
        if (el !== ov) mark(el, "v4-anc");
        for (var sib = el.parentElement.firstElementChild; sib; sib = sib.nextElementSibling) {
          if (sib === el || sib === strip) continue;
          var t = sib.tagName; if (t === "SCRIPT" || t === "STYLE" || t === "LINK" || t === "TEMPLATE") continue;
          var s = cs(sib); if (!s || s.display === "none") continue;
          if (s.position === "fixed" && stack.indexOf(sib) < 0 && !sib.classList.contains("v4-park")) continue;
          mark(sib, "v4-park");
        }
      }
      mark(ov, "v4-flow-on");
      if (cur.ov !== ov || !cur.sc || !ov.contains(cur.sc) || !stillOpen(cur.sc)) { cur.ov = ov; cur.sc = findScroller(ov); }
      var sc = cur.sc;
      if (sc && sc !== ov) {
        mark(sc, "v4-scroller"); shim(sc);
        for (var p = sc.parentElement; p && p !== ov; p = p.parentElement) mark(p, "v4-chain");
        for (var b = sc.parentElement.firstElementChild, tall = 0, n = 0; b && b !== sc; b = b.nextElementSibling) { var bs = cs(b); if (!(bs && bs.display !== "none" && bs.position !== "absolute" && bs.position !== "fixed")) continue; var bh = b.getBoundingClientRect().height; if (n && tall + bh > innerHeight * 0.35) continue; /* too high together: this row is never fixed, so it is not fixed and freed again and again */ n++; tall += bh; mark(b, "v4-stick"); }
      } else mark(ov, "v4-pad");
      (function walk(n) {
        for (var c = n.firstElementChild; c; c = c.nextElementSibling) {
          if (c === sc) continue;
          var s = cs(c); if (!s) continue;
          if (s.position === "absolute" && s.top !== "auto" && s.bottom !== "auto" && s.left !== "auto" && s.right !== "auto" && (s.display === "none" ? (s.top === "0px" && s.bottom === "0px") : (c.classList.contains("v4-fix") || c.getBoundingClientRect().height >= innerHeight * 0.3))) { mark(c, "v4-fix"); continue; }
          if (c.childElementCount && c.childElementCount < 400) walk(c);
        }
      })(ov);
    } else { cur.ov = cur.sc = null; }
    if (!ov || !cur.sc || cur.sc === ov) unshim();
    MARKS.forEach(function (c) { var l = doc.getElementsByClassName(c); for (var i = l.length - 1; i >= 0; i--) { var e = l[i], w = want.get(e); if (!w || w.indexOf(c) < 0) { e.classList.remove(c); if (c === "v4-stick") e.style.removeProperty("--v4-top"); } } });
    want.forEach(function (cls, e) { cls.forEach(function (c) { if (!e.classList.contains(c)) e.classList.add(c); }); });
    if (!ov) { root.classList.remove("v4-flow"); return; }
    root.classList.add("v4-flow");
    setVar(root, "--v4-full-h", fullH());
    var top = 0, st = Array.prototype.slice.call(doc.getElementsByClassName("v4-stick"));
    st.forEach(function (e) { setVar(e, "--v4-top", top + "px"); top += e.getBoundingClientRect().height; });
    var bg = bgOf(ov) || "#fff"; setVar(root, "--v4-bg", bg);
    var hb = ov.classList.contains("tracker-modal") ? ((cs(ov) || {getPropertyValue: function () { return ""; }}).getPropertyValue("--tracker-head-bg") || "").trim() : "";
    setVar(root, "--v4-strip", hb || bgOf(st[0]) || bg);
  }
  function check() {
    queued = false; if (busy || !doc.body) return; busy = true;
    try {
      var before = stack.length, top0 = stack[stack.length - 1];
      stack = stack.filter(stillOpen);
      var seen = [], found = [];
      function consider(el) { if (el && el.nodeType === 1 && seen.indexOf(el) < 0) { seen.push(el); if (stack.indexOf(el) < 0 && isFullOverlay(el)) found.push(el); } }
      var kids = doc.body.children; for (var i = 0; i < kids.length; i++) consider(kids[i]);
      var named = doc.querySelectorAll(NAMED); for (var n = 0; n < named.length; n++) consider(named[n]);
      pending.forEach(consider); pending = [];
      if (found.length) {
        if (!stack.length) savedY = lockedY(); else yOf.set(stack[stack.length - 1], window.scrollY || 0);
        found.forEach(function (el) { zOf.set(el, parseInt((cs(el) || {}).zIndex, 10) || 0); stack.push(el); });
        stack = stack.map(function (el, i) { return { el: el, i: i }; }).sort(function (a, b) { return ((zOf.get(a.el) || 0) - (zOf.get(b.el) || 0)) || (a.i - b.i); }).map(function (o) { return o.el; });
      }
      apply();
      var topNow = stack[stack.length - 1];
      if (topNow && topNow !== top0) { window.scrollTo(0, yOf.get(topNow) || 0); yOf.delete(topNow); }
      if (!topNow && before) { var y = savedY, turn = ++back; window.scrollTo(0, y); /* only while the page was still too short to go there, and never against a finger */ if (y > 2 && (window.scrollY || 0) < 2) { var off = function () { back++; }; ["touchmove", "wheel"].forEach(function (n) { window.addEventListener(n, off, { once: true, passive: true }); }); [80, 300, 700].forEach(function (ms) { setTimeout(function () { if (turn === back && !stack.length && (window.scrollY || 0) < 2) window.scrollTo(0, y); }, ms); }); } }
    } catch (_e) {}
    if (mo) mo.takeRecords();
    busy = false;
  }
  function queue() { if (queued) return; queued = true; (window.requestAnimationFrame || setTimeout)(check); }
  function install() {
    if (!doc.body || root.hasAttribute("data-v4")) return; root.setAttribute("data-v4", "1");
    strip = doc.createElement("div"); strip.id = "v4TopStrip"; strip.setAttribute("aria-hidden", "true"); doc.body.appendChild(strip);
    mo = new MutationObserver(function (recs) {
      for (var i = 0; i < recs.length; i++) {
        var r = recs[i];
        if (r.type === "attributes") { if (r.target !== strip && pending.length < 300) pending.push(r.target); }
        else for (var j = 0; j < r.addedNodes.length; j++) if (r.addedNodes[j].nodeType === 1 && pending.length < 300) pending.push(r.addedNodes[j]);
      }
      queue();
    });
    mo.observe(doc.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["class", "style", "hidden", "open", "aria-hidden"] });
    addEventListener("resize", queue); addEventListener("orientationchange", function () { setTimeout(queue, 300); });
    try { var mq = matchMedia("(prefers-color-scheme: dark)"); if (mq.addEventListener) mq.addEventListener("change", queue); } catch (_e) {}
    queue();
  }
  window.__v4Fullscreen = { check: check, stack: function () { return stack.slice(); }, pageY: function () { return stack.length ? savedY : (window.scrollY || 0); } };
  if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", install); else install();
})();
