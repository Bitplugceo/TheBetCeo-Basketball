/* PART of index.html. */
/* Design: Notifications also arrive with the app closed; the bell sits before the gold title of the debug page. */
(function () {
  "use strict";
  var P = "bb", NAME = "🏀 Basketball", W = "https://thebetceo-engine.ridwantunde636.workers.dev", WATCH = true;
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
        if (!first && !watchItem(p) && seen[k] === "pending" && /^(win|loss|push)$/.test(st)) show("settled", (st === "win" ? "✅ WIN" : st === "loss" ? "❌ LOSS" : "➖ PUSH") + " · " + pickLabel(p), matchLabel(p), P + "-settled-summary");
        else if (!first && /^(win|loss|push)$/.test(String(seen[k])) && /^(win|loss|push)$/.test(st) && seen[k] !== st && !/manual|^$/i.test(String(p.settledBy || p.settlementSource || ""))) show("settled", "Corrected: " + (st === "win" ? "✅ WIN" : st === "loss" ? "❌ LOSS" : "➖ PUSH") + " · " + pickLabel(p), matchLabel(p) + " · the final score changed an early result", P + "-settled-summary");
        /* a pick settled while its game runs leaves the server's list, so the app says it */
        else if (!first && watchItem(p) && /^api_(line_live|period_live|period)$/.test(String(p.settlementSource || "")) && seen[k] === "pending" && /^(win|loss|push)$/.test(st)) show("settled", (st === "win" ? "✅ WIN" : st === "loss" ? "❌ LOSS" : "➖ PUSH") + " · " + pickLabel(p), matchLabel(p), P + "-settled-summary");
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
