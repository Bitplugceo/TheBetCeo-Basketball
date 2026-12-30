/* === PUSH ALL BEGIN === */
/* the same text in all six engines: shared/push-all.js */
/* Design (owner's order of 30 Dec 2026: notifications have to come without the app being opened, as in the VCF app): each sport has its own server, and each server has to know this phone.
   One sport that is open signs the phone up at the other five too, so nobody has to open every sport first. The address of the phone is also laid ready for the worker of the app (sw-app.js), which
   tells the server by itself when the iPhone gives the app a new one. Notifications that are off in the phone, or switched off in a sport, stay off. */
(function (root) {
  "use strict";
  var L = root.Look, sw = root.navigator && root.navigator.serviceWorker; if (root.PushAll) return;
  function get(k) { try { return JSON.parse(root.localStorage.getItem(k) || "null"); } catch (_e) { return null; } }
  function put(k, v) { try { root.localStorage.setItem(k, JSON.stringify(v)); } catch (_e) {} }
  function bytes(s) { s = String(s).replace(/-/g, "+").replace(/_/g, "/"); var b = root.atob(s + "===".slice((s.length + 3) % 4)), out = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) out[i] = b.charCodeAt(i); return out; }
  function pathOf(reg) { try { return new URL(reg.scope).pathname; } catch (_e) { return ""; } }
  /* the worker of this folder, awake. While it is still being laid ready the phone names the worker of the whole address, which belongs to basketball: that one is never taken */
  function own(folder) {
    if (!sw || !sw.getRegistration) return Promise.resolve(null);
    var want = folder || root.location.pathname.replace(/[^/]*$/, "");
    return sw.getRegistration(want).then(function (reg) { return reg && pathOf(reg) === want ? reg : null; }).catch(function () { return null; });
  }
  function awake(reg, ms) {
    if (!reg || reg.active) return Promise.resolve(reg || null); var w = reg.installing || reg.waiting; if (!w) return Promise.resolve(null);
    return new Promise(function (ok) { var stop = root.setTimeout(function () { ok(reg.active ? reg : null); }, ms); w.addEventListener("statechange", function () { if (w.state === "activated" || w.state === "redundant") { root.clearTimeout(stop); ok(reg.active ? reg : null); } }); });
  }
  /* what the worker of the app needs when the iPhone gives a new address */
  function note(engine, sub, key) { try { var j = sub.toJSON(); return root.caches.open("push-note-" + engine).then(function (c) { return c.put("/push-note", new Response(JSON.stringify({ ep: j.endpoint, auth: j.keys && j.keys.auth, key: key }), { headers: { "Content-Type": "application/json" } })); }).catch(function () {}); } catch (_e) { return Promise.resolve(); } }
  var FRESH = 12 * 36e5, DOOR = "/push-v1/";
  function ask(base, path, token, body) {
    var ctl = new AbortController(), stop = root.setTimeout(function () { ctl.abort(); }, 15000), h = { "X-Engine-Proxy-Token": token }; if (body) h["Content-Type"] = "text/plain";
    return root.fetch(base + DOOR + path, { method: body ? "POST" : "GET", cache: "no-store", signal: ctl.signal, headers: h, body: body ? JSON.stringify(body) : undefined }).then(function (r) { return r.json(); }).catch(function () { return null; }).then(function (j) { root.clearTimeout(stop); return j; });
  }
  /* one other sport: 1 = signed up, 0 = not yet, -1 = not wanted or not unlocked */
  async function one(e) {
    var up = e[0].toUpperCase(), cfg = get(up + "_NOTIFY_V1"), t = get(up + "_LOCK_TOKEN_V" + (e[0] === "bb" ? 2 : 3)), SUB = up + "_PUSH_SUB_V2", base = "https://" + e[5] + ".workers.dev"; if (cfg && cfg.settled === false || !t || !t.token || !(Number(t.exp) > Date.now() + 6e4)) return -1;
    var reg = await own(L.addressOf(e)); if (!reg || !reg.active || !reg.pushManager) return 0;
    var was = get(SUB), sub = await reg.pushManager.getSubscription(); if (sub && was && was.ep === sub.endpoint && Date.now() - was.at < FRESH && Date.now() >= was.at) return 1;
    var k = await ask(base, "key", t.token); if (!k || !k.key) return 0; var want = bytes(k.key), had = sub && sub.options && sub.options.applicationServerKey;
    if (sub && (had ? String(new Uint8Array(had)) !== String(want) : !(was && was.key === k.key))) { try { await sub.unsubscribe(); } catch (_e) {} sub = null; }
    if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: want });
    var r = await ask(base, "subscribe", t.token, { sub: sub.toJSON(), settled: true }); if (!r || !r.ok) return r && r.error === "subscriptions_full" ? -1 : 0;
    put(SUB, { ep: sub.endpoint, key: k.key, at: Date.now() }); await note(e[0], sub, k.key); return 1;
  }
  var busy = null, rest = 0;
  function others() {
    if (busy) return busy; var may = typeof root.Notification !== "undefined" && root.Notification.permission === "granted", me = L && root.document.getElementById("look-js"), KEY = me && me.getAttribute("data-engine"); if (!may || !sw || !L || L.robot || !L.all || L.addressOf(L.all[0]) !== "/") return Promise.resolve(null);
    return (busy = (async function () { var out = {}; for (var i = 0; i < L.all.length; i++) { var e = L.all[i]; if (e[0] === KEY) continue; try { out[e[0]] = await one(e); } catch (_e) { out[e[0]] = 0; } } return out; })().then(function (o) { busy = null; rest = Object.keys(o).some(function (k) { return o[k] === 0; }) ? 0 : Date.now() + 18e5; return o; }));
  }
  /* first after the page has come to rest, then each minute until every sport knows the phone, and then every half hour */
  var turns = [others]; function turn() { if (root.document.hidden) return; turns.forEach(function (f) { try { if (f !== others || Date.now() >= rest) f(); } catch (_e) {} }); }
  root.setInterval(turn, 60000); root.setTimeout(turn, 15000); root.document.addEventListener("visibilitychange", function () { if (!root.document.hidden) root.setTimeout(turn, 3000); });
  root.PushAll = { own: function () { return own().then(function (r) { return awake(r, 30000); }); }, note: note, others: others, each: function (f) { turns.push(f); } };
})(window);
/* === PUSH ALL END === */
