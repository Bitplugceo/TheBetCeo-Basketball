/* PART of index.html. */
  function hcapOf(p) {
    if (!/^(?:handicap(?:_h[12])?|(?:q[1-4]|h[12])_hcp)$/.test(String(p.marketKey || "").toLowerCase())) return null;
    var t = [p.originalPredictionText, p.pick, p.predictionText, String(p.side || "").replace("_", " ")].map(function (x) { var m = /^\s*(?:TEAM\s*([AB])|(HOME)|(AWAY))\b/i.exec(String(x || "")); return m ? (m[1] ? m[1].toUpperCase() : m[2] ? "A" : "B") : ""; }).filter(Boolean)[0], ln = Number(p.line);
    if (!t || p.line == null || !isFinite(ln)) return null;
    return { side: (t === "A") !== turned(p) ? "home" : "away", line: t === "A" ? ln : -ln };
  }
  function recipe(p) {
    var mk = String(p.marketKey || "").toLowerCase();
    var rp = 0; try { rp = typeof getLeagueRegulationPeriods === "function" ? Number(getLeagueRegulationPeriods(p.league)) : 0; } catch (_e) { rp = 0; }
    var h1 = rp === 4 ? ["p1", "p2"] : rp === 2 ? ["p1"] : null, h2 = rp === 4 ? ["p3", "p4"] : rp === 2 ? ["p2"] : null;
    var per = /^q([1-4])/.exec(mk), qp = rp === 4 && per ? ["p" + per[1]] : null;
    var hcap = !!hcapOf(p), A = turned(p) ? "away" : "home", B = A === "home" ? "away" : "home";
    if (mk === "ft" || mk === "ft_total") return { s: "sum", p: "res" };
    if (mk === "team_a") return { s: A, p: "res" };
    if (mk === "team_b") return { s: B, p: "res" };
    if (mk === "handicap" && hcap) return { s: "hcap", p: "res" };
    if (mk === "h1") return h1 && { s: "sum", p: h1 };
    if (mk === "h2") return h2 && { s: "sum", p: h2 };
    if (mk === "h1_team_a") return h1 && { s: A, p: h1 };
    if (mk === "h1_team_b") return h1 && { s: B, p: h1 };
    if (mk === "handicap_h1" && hcap) return h1 && { s: "hcap", p: h1 };
    if (mk === "handicap_h2" && hcap) return h2 && { s: "hcap", p: h2 };
    if (/^q[1-4]_hcp$/.test(mk) && hcap) return qp && { s: "hcap", p: qp };
    if (/^h[12]_hcp$/.test(mk) && hcap) return (mk === "h1_hcp" ? h1 : h2) && { s: "hcap", p: mk === "h1_hcp" ? h1 : h2 };
    if (/^q[1-4]$/.test(mk)) return qp && { s: "sum", p: qp };
    if (/^q[1-4]_team_a$/.test(mk)) return qp && { s: A, p: qp };
    if (/^q[1-4]_team_b$/.test(mk)) return qp && { s: B, p: qp };
    return null;
  }
  var lastWatch = { h: "", at: 0 };
  function watchItem(p) {
    var ev = srIdOf(p), t = koOf(p); if (!ev || !t) return null;
    var how = recipe(p), raw = (hcapOf(p) || p).line; if (!how || raw == null || raw === "" || !isFinite(raw * 1)) return null;
    return { k: keyOf(p), ev: ev, t: t, pk: pickLabel(p).slice(0, 60), mt: matchLabel(p).slice(0, 80), side: (hcapOf(p) || { side: String(p.side || "").toLowerCase() }).side, line: raw * 1, g: how };
  }
  window[P + "WatchItem"] = watchItem;
  async function sendWatch() {
    if (!WATCH || !push.on) return;
    var list = picks().filter(function (p) { return p && !p.lean && statusOf(p) === "pending"; }).map(watchItem).filter(Boolean).slice(0, 600);
    var h = JSON.stringify(list);
    if (h === lastWatch.h && Date.now() - lastWatch.at < 6 * 3600e3) return;
    var r = await api("watch", { picks: list });
    if (r && r.ok) lastWatch = { h: h, at: Date.now() };
  }
  setInterval(function () { settledWatch(); sendWatch(); }, 30000); setTimeout(function () { settledWatch(); }, 4000);
  window[P + "ApDone"] = function (body) { show("ap", NAME + " Auto Parlay finished", String(body || "Run finished"), P + "-ap-done"); };
  setTimeout(function () { if (perm() === "granted") ensurePush(false).then(function () { sendWatch(); }); }, 6000);
  /* a sign-up that did not work is tried again each minute, and one that did is told to the server again twice a day */
  if (window.PushAll) window.PushAll.each(function () { var s0 = saved(); if (perm() === "granted" && push.checked && !atWork && (!push.on || !s0 || Date.now() - s0.at > 12 * 36e5)) ensurePush(false); });
  function panel() {
    var old = document.getElementById("appNotifyPanel"); if (old) { if (old._shut) old._shut(); else old.remove(); redraw = null; return; }
    var c = cfg(), d = document.createElement("div");
    d.id = "appNotifyPanel";
    d.setAttribute("style", "position:fixed;left:10px;right:10px;top:calc(env(safe-area-inset-top,0px) + 64px);z-index:2147483001;background:#111827;color:#fff;border:1px solid #374151;border-radius:12px;padding:14px;font:14px/1.4 -apple-system,system-ui,sans-serif;box-shadow:0 8px 28px rgba(0,0,0,.5)");
    var stateHtml = function () {
      var p = perm(), bg = p !== "granted" ? "off (allow notifications first)" : push.on ? "<b style=\"color:#4ade80\">on</b> — arrives with the app closed" : (push.checked ? "<b style=\"color:#f87171\">off</b>" + (push.err ? " — " + txt(push.err) : "") : "checking…");
      return "Permission: <b>" + (p === "granted" ? "allowed" : p === "denied" ? "blocked in phone settings" : p === "unsupported" ? "not available here (open the Home Screen app)" : "not asked yet") + "</b><br>Background: " + bg;
    };
    var goText = function () { var p = perm(); return p === "granted" ? (push.on ? "Send test from the server" : "Turn on background notifications") : p === "denied" ? "Blocked in phone settings" : "Enable notifications"; };
    d.innerHTML = "<div style=\"display:flex;justify-content:space-between;align-items:center;margin-bottom:8px\"><b>🔔 Notifications · " + NAME + "</b><button type=\"button\" data-x aria-label=\"Close notifications\" style=\"background:none;border:0;color:#fff;font-size:20px\">×</button></div>" +
      "<div data-st style=\"font-size:12px;color:#cbd5e1;margin-bottom:6px\">" + stateHtml() + "</div>" +
      "<label style=\"display:flex;gap:8px;align-items:center;margin:6px 0;color:#fff!important\"><input type=\"checkbox\" data-k=\"settled\"" + (c.settled ? " checked" : "") + "> Pick settled (win / loss / push)</label>" +
      "<label style=\"display:flex;gap:8px;align-items:center;margin:6px 0;color:#fff!important\"><input type=\"checkbox\" data-k=\"ap\"" + (c.ap ? " checked" : "") + "> Auto Parlay finished</label>" +
      "<button type=\"button\" data-go style=\"margin-top:8px;padding:8px 14px;border-radius:8px;border:0;background:#16a34a;color:#fff;font-weight:700\">" + goText() + "</button>" +
      "<div data-msg style=\"font-size:12px;color:#cbd5e1;margin-top:8px\"></div>";
    document.body.appendChild(d);
    var msg = d.querySelector("[data-msg]");
    redraw = function () { d.querySelector("[data-st]").innerHTML = stateHtml(); d.querySelector("[data-go]").textContent = goText(); };
    var from = document.activeElement, x = d.querySelector("[data-x]"), key = function (e) { if (e.key === "Escape") { e.stopPropagation(); shut(); } }, shut = d._shut = function () { if (document.removeEventListener) document.removeEventListener("keydown", key, true); d.remove(); redraw = null; try { if (from && from.isConnected && from.focus) from.focus({ preventScroll: true }); } catch (_f) {} };
    d.setAttribute("role", "dialog"); d.setAttribute("aria-label", "Notifications"); if (document.addEventListener) document.addEventListener("keydown", key, true); x.onclick = shut; try { x.focus({ preventScroll: true }); } catch (_f) {}
    Array.prototype.forEach.call(d.querySelectorAll("[data-k]"), function (el) { el.onchange = function () { var o = cfg(); o[el.getAttribute("data-k")] = el.checked; saveCfg(o); if (el.getAttribute("data-k") === "settled" && push.on) ensurePush(true); }; });
    d.querySelector("[data-go]").onclick = async function () {
      if (push.testing) { msg.textContent = "The last test is still running."; return; } push.testing = true;
      var b = this; b.disabled = true;
      try {
        if (perm() === "default") { try { await Notification.requestPermission(); } catch (_e) {} }
        if (perm() !== "granted") { msg.textContent = perm() === "denied" ? "Notifications are blocked: Settings → Notifications → " + NAME + "." : "Notifications are not available here."; return; }
        if (!push.on) { msg.textContent = "Turning on…"; await ensurePush(true); sendWatch(); }
        if (push.on) {
          msg.textContent = "Asking the server to send a test…";
          var r = await api("test", {}); if (!(r && r.ok) && await ensurePush(true)) r = await api("test", {}); /* the server had lost this phone: it is signed up again */
          msg.textContent = r && r.ok ? "Sent from the server ✓ — it also arrives with the app closed." : "The server could not deliver it (" + (r && (r.error || (r.codes || []).join(",")) || "?") + ").";
        } else { var ok = await show("test", NAME, "Notifications are working (in the app only).", "test"); msg.textContent = (ok ? "Shown in the app. " : "") + (push.err || "Background notifications are off."); }
      } finally { push.testing = false; b.disabled = false; if (redraw) redraw(); }
    };
  }
  window.appNotifyPanel = panel;
})();
