/* PART of index.html. */
/* Design: A tap never moves the refresh button; only a drag does. */
(function () {
  "use strict";
  var KEY = "BB_REFRESH_FAB_POS_V2", OLDKEY = "BB_REFRESH_FAB_POS_V1", SIZE = 38, MARGIN = 6, DRAG_PX = 14, ID = "bbRefreshFab";
  try {
    if (/[?&]r=\d{10,}/.test(location.search) && history.replaceState) {
      var q = location.search.replace(/([?&])r=\d{10,}(&|$)/, function (m, a, b) { return b ? a : ""; }).replace(/[?&]$/, "");
      history.replaceState(history.state, "", location.pathname + q + location.hash);
    }
  } catch (_q) {}
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function vw() { return window.innerWidth || document.documentElement.clientWidth || 360; }
  function vh() { return window.innerHeight || document.documentElement.clientHeight || 640; }
  function place(btn, x, y) {
    x = clamp(Number(x), MARGIN, Math.max(MARGIN, vw() - SIZE - MARGIN)); y = clamp(Number(y), MARGIN, Math.max(MARGIN, vh() - SIZE - MARGIN));
    btn.style.left = x + "px"; btn.style.top = y + "px";
    return { x: x, y: y };
  }
  function saved() {
    try {
      var o = null; [KEY, OLDKEY].forEach(function (k) { if (o && typeof o === "object") return; try { o = JSON.parse(localStorage.getItem(k) || "null"); } catch (_k) { o = null; } }); /* a broken new place never hides the old one */
      return o && isFinite(o.x) && isFinite(o.y) ? o : null;
    } catch (_e) { return null; }
  }
  function save(pos) { try { localStorage.setItem(KEY, JSON.stringify({ x: pos.x, y: pos.y })); } catch (_e) {} }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  async function refreshToNewest(btn) {
    if (btn.disabled) return; /* one at a time */
    btn.disabled = true; btn.classList.add("fabSpin"); var got = false, full = false;
    try {
      var sw = navigator.serviceWorker, ctl = sw && sw.controller, on = null;
      if (ctl) {
        await Promise.race([new Promise(function (res) {
          on = function (e) { if (e && e.data && e.data.type === "APP_REFRESHED") { got = e.data.ok !== false; full = e.data.full === true; res(); } };
          sw.addEventListener("message", on);
          try { ctl.postMessage({ type: "APP_REFRESH" }); } catch (_p) { res(); }
        }), wait(20000)]);
        sw.removeEventListener("message", on);
      } else {
        try { var r = await Promise.race([fetch(location.pathname, { cache: "reload", credentials: "same-origin" }), wait(8000)]); got = !!(r && r.ok); } catch (_f) { got = false; }
      }
      var reg = sw && sw.getRegistration ? await sw.getRegistration() : null;
      if (reg) { try { await Promise.race([reg.update(), wait(5000)]); } catch (_u) {} var w = reg.waiting || reg.installing; if (w) { try { w.postMessage({ type: "SKIP_WAITING" }); } catch (_s) {} await wait(1500); } }
    } catch (_e) {}
    /* Design: without a connection nothing was fetched, and that is said instead of loading the old copy again without a word */
    if (full) { btn.disabled = false; btn.classList.remove("fabSpin"); alert("The phone is full: the newest version could not be saved. Free some space and try again."); return; }
    if (!got) { btn.disabled = false; btn.classList.remove("fabSpin"); alert("No connection: the newest version could not be fetched. You stay on the saved version."); return; }
    location.reload();
  }
  function install() {
    if (!document.body || document.getElementById(ID)) return;
    var st = document.createElement("style");
    st.textContent = "body{padding-bottom:116px}.tracker-body-scroll{padding-bottom:116px}#" + ID + "{position:fixed;z-index:2147483000;width:" + SIZE + "px;height:" + SIZE + "px;border-radius:50%;border:1px solid rgba(255,255,255,.35);" +
      "background:rgba(17,24,39,.78);color:#fff;font-size:19px;line-height:1;display:flex;align-items:center;justify-content:center;padding:0;margin:0;" +
      "box-shadow:0 2px 8px rgba(0,0,0,.45);touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;cursor:grab;opacity:.85}" +
      "#" + ID + ":active{opacity:1}#" + ID + ".fabSpin span{display:inline-block;animation:fabSpin .8s linear infinite}" +
      "@keyframes fabSpin{to{transform:rotate(360deg)}}";
    document.head.appendChild(st);
    var btn = document.createElement("button");
    btn.id = ID; btn.type = "button"; btn.title = "Refresh to the newest version (drag to move)";
    btn.setAttribute("aria-label", "Refresh the page and load the newest version. Drag to move the button.");
    btn.innerHTML = "<span aria-hidden=\"true\">\u21bb</span>";
    document.body.appendChild(btn);
    var home = saved() || { x: vw() - SIZE - 12, y: Math.max(MARGIN, vh() - SIZE - 70) };
    var pos = place(btn, home.x, home.y);
    var drag = null;
    btn.addEventListener("pointerdown", function (e) {
      if (btn.disabled) return;
      drag = { id: e.pointerId, sx: e.clientX, sy: e.clientY, ox: pos.x, oy: pos.y, moved: false };
      try { btn.setPointerCapture(e.pointerId); } catch (_c) {}
      e.preventDefault();
    });
    btn.addEventListener("pointermove", function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      var dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
      if (!drag.moved && Math.sqrt(dx * dx + dy * dy) < DRAG_PX) return;
      drag.moved = true; pos = place(btn, drag.ox + dx, drag.oy + dy); e.preventDefault();
    });
    function end(e) {
      if (!drag || e.pointerId !== drag.id) return;
      var wasDrag = drag.moved; drag = null;
      try { btn.releasePointerCapture(e.pointerId); } catch (_r) {}
      if (wasDrag) { home = { x: pos.x, y: pos.y }; save(home); }
      else { pos = place(btn, home.x, home.y); if (e.type === "pointerup") refreshToNewest(btn); }
    }
    btn.addEventListener("pointerup", end);
    btn.addEventListener("pointercancel", end);
    btn.addEventListener("click", function (e) { e.preventDefault(); });
    btn.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); refreshToNewest(btn); } });
    window.addEventListener("resize", function () { pos = place(btn, home.x, home.y); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", install); else install();
})();
