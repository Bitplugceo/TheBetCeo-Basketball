/* PART of index.html. */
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
