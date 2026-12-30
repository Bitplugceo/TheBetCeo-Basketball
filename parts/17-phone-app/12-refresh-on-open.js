/* PART of index.html. */
/* REFRESH-ON-OPEN START */
/* LOCKED NOTE #10: chosen by the owner, see LOCKED-NOTES.md. */
/* Design: opening the home-screen app, or coming back to it after a minute
   away, asks for the newest copy by itself. The page reloads once only when
   a new version really arrived, never while typing, and the unlock and
   settings stay because they live in storage, not in the page. */
(function () {
  var HIDDEN_MS = 60000, RELOAD_GUARD_MS = 120000, CHECK_GAP_MS = 30000;
  var standalone = false;
  try { standalone = !!(window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) || window.navigator.standalone === true; } catch (_e) {}
  /* Design: the page never loads itself again under the owner's hands: not while a run or a save is busy, not while typing, and not within ten
     minutes after a tap or a choice (the chosen league and match would be gone). Then a small button offers the new version. */
  var TOUCH_MS = 600000, touchedAt = 0;
  function touched(e) {
    try { if (e.isTrusted === false || (e.target && e.target.closest && e.target.closest("#engineLockOverlay, #tbcUpdateBtn"))) return; } catch (_e) {}
    touchedAt = Date.now();
  }
  ["click", "change", "input"].forEach(function (t) { document.addEventListener(t, touched, true); });
  function busy() {
    try { if (window.__engineRunInProgress) return true; } catch (_e) {}
    try { if (window.__apRunning && window.__apRunning()) return true; } catch (_e) {}
    try { if (g_manualSettleInFlight) return true; } catch (_e) {}
    try { if (g_trackerSaveInFlight) return true; } catch (_e) {}
    return false;
  }
  function held() { return typing() || busy() || (touchedAt > 0 && Date.now() - touchedAt < TOUCH_MS); }
  function offer() {
    try {
      if (document.getElementById("tbcUpdateBtn") || !document.body) return;
      var b = document.createElement("button"); b.id = "tbcUpdateBtn"; b.type = "button"; b.textContent = "New version ready, tap to load";
      b.style.cssText = "position:fixed;left:50%;transform:translateX(-50%);bottom:calc(14px + env(safe-area-inset-bottom, 0px));z-index:99998;background:#d4af37;color:#111;border:none;padding:9px 14px;font-weight:800;font-size:13px;white-space:nowrap;cursor:pointer;border-radius:8px;box-shadow:0 2px 12px rgba(0,0,0,.35)";
      b.onclick = function () { window.location.reload(); };
      document.body.appendChild(b);
    } catch (_e) {}
  }
  var hiddenAt = 0, lastCheck = 0, checking = false, pendingReload = false;
  function typing() {
    try {
      var a = document.activeElement;
      if (a && a.tagName === "INPUT" && !a.value && a.closest && a.closest("#engineLockOverlay")) return false; /* an empty PIN box is not typing: the PIN screen would stay on the old version, with the button for the new one hidden under it */
      return !!(a && (a.tagName === "INPUT" || a.tagName === "TEXTAREA" || a.tagName === "SELECT" || a.isContentEditable));
    } catch (_e) { return false; }
  }
  function reloadOnce() {
    if (held()) { pendingReload = true; offer(); return false; }
    try {
      var last = Number(sessionStorage.getItem("tbc-auto-reload-at") || 0);
      if (Date.now() - last < RELOAD_GUARD_MS) { pendingReload = true; offer(); return false; }
      sessionStorage.setItem("tbc-auto-reload-at", String(Date.now()));
    } catch (_e) {}
    window.location.reload();
    return true;
  }
  function askWorker() {
    return new Promise(function (resolve) {
      var sw = window.navigator && window.navigator.serviceWorker;
      if (!sw) return resolve(null);
      var done = false, on = null;
      var finish = function (v) { if (done) return; done = true; try { if (on) sw.removeEventListener("message", on); } catch (_e) {} resolve(v); };
      setTimeout(function () { finish(null); }, 12000);
      var send = function (ctl) {
        if (!ctl || done) return finish(null);
        on = function (e) {
          if (e && e.data && e.data.type === "APP_REFRESHED") {
            finish(e.data);
          }
        };
        try { sw.addEventListener("message", on); } catch (_e) {}
        try { ctl.postMessage({ type: "APP_REFRESH" }); } catch (_e) { finish(null); }
      };
      if (sw.controller) send(sw.controller);
      else if (sw.ready && sw.ready.then) sw.ready.then(function (reg) { send((reg && (reg.active || reg.waiting)) || sw.controller); }).catch(function () { finish(null); });
      else finish(null);
    });
  }
  function check(reason) {
    var now = Date.now();
    if (checking || (lastCheck && now - lastCheck < CHECK_GAP_MS)) return Promise.resolve(false);
    checking = true; lastCheck = now;
    var sw = window.navigator && window.navigator.serviceWorker;
    var update = (sw && sw.getRegistration) ? sw.getRegistration().then(function (reg) {
      if (!reg) return false;
      return reg.update().then(function () {
        var w = reg.waiting;
        if (w) { try { w.postMessage({ type: "SKIP_WAITING" }); } catch (_e) {} return true; }
        return false;
      }).catch(function () { return false; });
    }).catch(function () { return false; }) : Promise.resolve(false);
    return Promise.all([askWorker(), update]).then(function (r) {
      checking = false;
      var changed = !!(r[0] && r[0].changed); /* only another page counts, not another background program */
      if (changed) return reloadOnce();
      try { document.dispatchEvent(new window.CustomEvent("tbc-foreground-refresh", { detail: { reason: reason, standalone: standalone } })); } catch (_e) {}
      if (typeof window.__tbcForegroundData === "function") { try { window.__tbcForegroundData(); } catch (_e) {} }
      return false;
    }).catch(function () { checking = false; return false; });
  }
  try {
    var sw2 = window.navigator && window.navigator.serviceWorker;
    if (sw2 && sw2.addEventListener) sw2.addEventListener("message", function (e) {
      if (e && e.data && e.data.type === "APP_UPDATED" && e.data.changed) reloadOnce();
    });
  } catch (_e) {}
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "hidden") { hiddenAt = Date.now(); return; }
    if (document.visibilityState === "visible" && hiddenAt && Date.now() - hiddenAt >= HIDDEN_MS) { if (pendingReload && !held()) { pendingReload = false; if (reloadOnce()) return; } check("foreground"); }
  });
  window.addEventListener("pageshow", function (e) { if (e && e.persisted) check("pageshow"); });
  document.addEventListener("focusout", function () {
    if (pendingReload) setTimeout(function () { if (pendingReload && !held()) { pendingReload = false; reloadOnce(); } }, 1000);
  });
  window.__refreshOnOpen = { standalone: standalone, check: check, reloadOnce: reloadOnce, held: held };
  setTimeout(function () { check("open"); }, 800);
})();
/* REFRESH-ON-OPEN END */
