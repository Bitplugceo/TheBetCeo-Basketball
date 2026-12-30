/* PART of index.html. */
/* Design: Notifications also arrive with the app closed; the bell sits before the gold title of the debug page. */
(function () {
  "use strict";
  var P = "bb", NAME = "Basketball", W = "https://thebetceo-engine.ridwantunde636.workers.dev", WATCH = true;
  var KEY = P.toUpperCase() + "_NOTIFY_V1", SUBKEY = P.toUpperCase() + "_PUSH_SUB_V2";
  function cfg() { var o = null; try { o = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (_e) {} return Object.assign({ settled: true, ap: true }, o && typeof o === "object" && !Array.isArray(o) ? o : {}); }
  function saveCfg(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (_e) {} }
  function txt(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function perm() { return typeof Notification === "undefined" ? "unsupported" : Notification.permission; }
  function swReg() { try { return window.PushAll ? window.PushAll.own() : Promise.resolve(null); } catch (_e) { return Promise.resolve(null); } } /* this sport's own worker, awake */
  async function show(kind, title, body, tag) {
    try {
      if (kind !== "test" && !cfg()[kind]) return false;
      if (perm() !== "granted") return false;
      var reg = await swReg();
      if (reg && reg.showNotification) try { await reg.showNotification(title, { body: body, tag: tag || kind, icon: "icons/app-192.png" }); return true; } catch (_sw) {}
      new Notification(title, { body: body, tag: tag || kind }); return true;
    } catch (_e) { return false; }
  }
  window[P + "Notify"] = show;
  async function api(path, body) {
    var ctl = new AbortController(), stop = setTimeout(function () { ctl.abort(); }, 15000);
    try {
      var r = await fetch(W + "/push-v1/" + path, Object.assign({ cache: "no-store", signal: ctl.signal }, body ? { method: "POST", headers: { "Content-Type": "text/plain" }, body: JSON.stringify(body) } : {}));
      var j = null; try { j = await r.json(); } catch (_e) {} return j || { ok: false, error: "http_" + r.status };
    } catch (e) { return { ok: false, error: "network" }; } finally { clearTimeout(stop); }
  }
  function keyBytes(s) { s = String(s).replace(/-/g, "+").replace(/_/g, "/"); var b = atob(s + "===".slice((s.length + 3) % 4)), out = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) out[i] = b.charCodeAt(i); return out; }
  var push = { on: false, err: "", checked: false }, redraw = null; /* redraw: brings the open panel up to date */
  function saved() { try { return JSON.parse(localStorage.getItem(SUBKEY) || "null"); } catch (_e) { return null; } }
  /* one at a time: a second tap while the first is at work joins it, and one with a new choice comes after it */
  var atWork = null;
  function ensurePush(force) { if (atWork && !force) return atWork; var job = (atWork || Promise.resolve()).then(function () { return signUp(force); }); atWork = job; var free = function () { if (atWork === job) atWork = null; }; job.then(free, free); return job; }
  async function signUp(force) {
    try {
      var reg = await swReg();
      if (!reg && "PushManager" in window) { push.on = false; push.err = "The app is still getting ready. Try again in a minute."; return false; }
      if (!reg || !reg.pushManager) { push.on = false; push.err = "Background notifications need the Home Screen app (iPhone iOS 16.4 or newer)."; return false; }
      var s0 = saved(), sub = await reg.pushManager.getSubscription();
      if (!force && sub && s0 && s0.ep === sub.endpoint && Date.now() - s0.at < 10 * 6e4 && Date.now() >= s0.at /* a clock that was ahead */) { push.on = true; push.err = ""; return true; }
      var k = await api("key"); if (!k || !k.key) { push.err = "The worker did not answer (" + (k && k.error || "network") + ")."; return false; }
      /* the key the phone was signed up with: the browser knows it, else our own note; when neither does, it signs up anew */
      var want = keyBytes(k.key), had = sub && sub.options && sub.options.applicationServerKey, other = had ? String(new Uint8Array(had)) !== String(want) : !(s0 && s0.key === k.key);
      if (sub && other) { try { await sub.unsubscribe(); } catch (_e) {} sub = null; }
      if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(k.key) });
      var r = await api("subscribe", { sub: sub.toJSON(), settled: !!cfg().settled });
      push.on = !!(r && r.ok); push.err = push.on ? "" : r && r.error === "subscriptions_full" ? "Notifications are already on for " + (r.max || 6) + " phones. Switch them off on one of them first." : "The worker refused the phone (" + (r && r.error || "?") + ").";
      if (push.on) { try { localStorage.setItem(SUBKEY, JSON.stringify({ ep: sub.endpoint, key: k.key, at: Date.now() })); } catch (_e) {} if (window.PushAll) window.PushAll.note(P, sub, k.key); }
      return push.on;
    } catch (e) { push.on = false; push.err = "Could not turn on background notifications: " + String(e && e.message || e).slice(0, 120); return false; }
    finally { push.checked = true; window.__appPushOn = push.on; if (redraw) redraw(); }
  }
  function picks() {
    try { if (typeof AppState !== "undefined" && AppState && AppState.tracker && AppState.tracker.state && Array.isArray(AppState.tracker.state.activePicks)) return AppState.tracker.state.activePicks.filter(Boolean); } catch (_e) {}
    try { if (typeof g_tracker !== "undefined" && g_tracker && Array.isArray(g_tracker.picks)) return g_tracker.picks.filter(Boolean); } catch (_e) {}
    try { if (typeof g_trackerState !== "undefined" && g_trackerState && Array.isArray(g_trackerState.activePicks)) return g_trackerState.activePicks.filter(Boolean); } catch (_e) {}
    return [];
  }
  function matchLabel(p) {
    var a = p.homeTeam || p.home || p.teamA || p.playerA || p.p1 || "", b = p.awayTeam || p.away || p.teamB || p.playerB || p.p2 || "";
    return a && b && (a !== "—" && a !== "NaN") && (b !== "—" && b !== "NaN") ? a + " vs " + b : String(p.fixtureLabel || p.match || p.matchLabel || p.fixture || "");
  }
  function pickLabel(p) {
    var t = String(p.predictionText || p.displayPick || p.pick || p.side || "").trim();
    var ln = Number(p.line); if (p.line != null && p.line !== "" && isFinite(ln) && t.indexOf(String(Math.abs(ln))) < 0) t += " " + ln;
    var m = String(p.marketName || p.marketLabel || p.market || p.marketKey || "").split("<")[0].trim();
    return (m ? m + " · " : "") + t;
  }
  function keyOf(p) { return String(p.signature || p.id || p.pickId || (p.eventId + "|" + p.marketKey + "|" + p.line + "|" + p.side)); }
  function statusOf(p) { return String(p.resultStatus || p.status || "pending").toLowerCase(); }
  var seen = null;
  function settledWatch() {
    try {
      if (!push.on) { seen = null; return; }
      var cur = {}, first = seen === null;
      picks().forEach(function (p) {
        if (!p || p.lean) return;
        var k = keyOf(p), st = statusOf(p); cur[k] = st;
        if (!first && !watchItem(p) && seen[k] === "pending" && /^(win|loss|push)$/.test(st)) show("settled", (st === "win" ? "✅ WIN" : st === "loss" ? "❌ LOSS" : "➖ PUSH") + " · " + pickLabel(p), matchLabel(p), P + "-settled-" + k);
        else if (!first && /^(win|loss|push)$/.test(String(seen[k])) && /^(win|loss|push)$/.test(st) && seen[k] !== st && !/manual|^$/i.test(String(p.settledBy || p.settlementSource || ""))) show("settled", "Corrected: " + (st === "win" ? "✅ WIN" : st === "loss" ? "❌ LOSS" : "➖ PUSH") + " · " + pickLabel(p), matchLabel(p) + " · the final score changed an early result", P + "-settled-" + k);
        /* a pick settled while its game runs leaves the server's list, so the app says it */
        else if (!first && watchItem(p) && /^api_(line_live|period_live|period)$/.test(String(p.settlementSource || "")) && seen[k] === "pending" && /^(win|loss|push)$/.test(st)) show("settled", (st === "win" ? "✅ WIN" : st === "loss" ? "❌ LOSS" : "➖ PUSH") + " · " + pickLabel(p), matchLabel(p), P + "-settled-" + k);
      });
      seen = cur;
    } catch (_e) {}
  }
  /* LOCKED INPUT srIdOf: owner order, do not change. */
  function srIdOf(p) {
    var c = [p.sbEventId, p.srEventId, p.sportyEventId, p.eventId];
    for (var i = 0; i < c.length; i++) { var m = /^sr:match:(\d{4,12})$/.exec(String(c[i] || "")); if (m) return m[1]; }
    var id = String(p.eventId || "");
    if (/^\d{6,10}$/.test(id) && (P === "ih" || /^sportradar/i.test(String(p.competitionId || "")) || /^sportradar$/i.test(String(p.inputSource || "")))) return id;
    return "";
  }
  /* END LOCKED INPUT */
  function koOf(p) { var c = [p.startTimestamp, p.startTime, p.commenceTime, p.eventDate, p.tipoff]; for (var i = 0; i < c.length; i++) { var v = c[i]; var t = typeof v === "number" ? (v < 1e12 ? v * 1000 : v) : Date.parse(String(v || "")); if (t > 0) return t; } return 0; }
  /* Design: the server counts from the real home and away team and, for a handicap, from the picked team's side. A saved pick knows Team A and Team B, and its handicap line is Team A's.
     Team A is the home team, unless the game was opened with the teams turned round. */
  function turned(p) { var n = function (x) { return String(x || "").trim().toLowerCase(); }, a = n(p.teamAName), m = p.snapshot && p.snapshot.fixtureMeta || {}; return !!a && a !== n(p.homeTeam) && a === n(p.awayTeam) || !!m.homeTeam && n(m.homeTeam) !== n(m.awayTeam) && n(p.homeTeam) === n(m.awayTeam) && n(p.awayTeam) === n(m.homeTeam); }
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
