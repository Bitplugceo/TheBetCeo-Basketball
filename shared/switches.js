/* === SWITCHES BEGIN === */
/* the same text in the six engines: shared/switches.js */
/* Design (owner's order of 31 Dec 2026): every new layer of the engine has a switch of its own, for all games, for one league, for one market, or for one league and market.
   off: the layer is not there. shadow: it is worked out and kept beside the prediction, the prediction stays as it was. on: it is served, and only the owner's word puts it there.
   A table that is missing, broken, from the future or too old switches everything off: the engine then works as it did before the layers.
   The table stands in the storage and is changed by tools/switches.mjs alone; the page only reads it.
   window.SWITCHES_CFG = { base: a function that gives the server's address, path: the engine's own address of the table } */
(function (root, make) { var m = make(root); if (typeof module === "object" && module.exports) module.exports = m; root.engineSwitches = m; })(typeof window !== "undefined" ? window : globalThis, function (root) {
  "use strict";
  var VALUES = ["off", "shadow", "on"], AHEAD = 6e5, FRESH = 5 * 6e4, AGAIN = 6e4, KEPT = 24 * 36e5, HOLD = "ENGINE_SWITCHES_V1";
  /* every layer: its name in plain words, and whether an engine has it built already. What is not built can not be served */
  var LAYERS = {
    centre: { say: "The chance is pulled to the bookmaker's line" }, ratings: { say: "The number knows who the opponents were" }, home: { say: "Home points of each league" }, rest: { say: "Tired teams and their opponents" },
    ot: { say: "Overtime in the full game" }, level: { say: "Level of each league" }, sd: { say: "How far results fall from the line" }, players: { say: "Who plays and who is missing" }, parts: { say: "Halves and quarters out of the whole game" },
    meetings: { say: "Weight of the meetings" }, door: { say: "One door: honest chance times price" }, early: { say: "Early lines" }
  };
  function has(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  function plain(o) { return !!o && typeof o === "object" && !Array.isArray(o); }
  function name(v) { var t = String(v === undefined || v === null || v === "" ? "*" : v).trim().toLowerCase(); return /^(\*|[a-z0-9_.-]{1,80})$/.test(t) && t !== "__proto__" ? t : null; }
  /* the table itself when every word in it is known and sound, else null: one bad word makes the whole table bad, so nobody has to guess what half of it means */
  function sound(t, now) {
    if (!plain(t) || t.v !== 1 || !(typeof t.at === "number" && isFinite(t.at) && t.at > 0 && t.at <= (now || Date.now()) + AHEAD) || !(Number.isInteger(t.n) && t.n >= 0) || !plain(t.layers)) return null;
    return Object.keys(t.layers).every(function (k) { return has(LAYERS, k) && plain(t.layers[k]) && Object.keys(t.layers[k]).every(function (l) { return name(l) === l && plain(t.layers[k][l]) && Object.keys(t.layers[k][l]).every(function (m) { return name(m) === m && VALUES.indexOf(t.layers[k][l][m]) >= 0; }); }); }) ? t : null;
  }
  /* the nearest word counts: this league and market, then this league, then this market in every league, then all */
  function of(t, layer, league, market) {
    var L = t && t.layers && has(LAYERS, layer) && has(t.layers, layer) ? t.layers[layer] : null, l = name(league), m = name(market); if (!L || !l || !m) return "off";
    var at = [[l, m], [l, "*"], ["*", m], ["*", "*"]]; for (var i = 0; i < at.length; i++) if (has(L, at[i][0]) && has(L[at[i][0]], at[i][1])) return L[at[i][0]][at[i][1]];
    return "off";
  }
  /* a new table with one word changed. o: { layer, league, market, value }; value "clear" takes the word away, so the wider one counts again. built: the layers this engine has */
  function change(t, o, now, built) {
    var layer = String(o && o.layer || "").trim().toLowerCase(), l = name(o && o.league), m = name(o && o.market), v = String(o && o.value || "").trim().toLowerCase();
    if (!has(LAYERS, layer)) throw new Error("there is no layer " + layer); if (!l || !m) throw new Error("the league or the market is not a name of the engine"); if (v !== "clear" && VALUES.indexOf(v) < 0) throw new Error("a switch is off, shadow, on or clear");
    if (v === "on" && (built || []).indexOf(layer) < 0) throw new Error("the layer " + layer + " is not built in this engine yet, so it can not be on");
    var next = t ? JSON.parse(JSON.stringify(t)) : { v: 1, n: 0, at: now, layers: {}, past: [] }, L = next.layers[layer] || (next.layers[layer] = {}), from = has(L, l) && has(L[l], m) ? L[l][m] : null;
    if (v === "clear") { if (has(L, l)) { delete L[l][m]; if (!Object.keys(L[l]).length) delete L[l]; } if (!Object.keys(L).length) delete next.layers[layer]; } else (L[l] || (L[l] = {}))[m] = v;
    next.n += 1; next.at = now; next.past = (Array.isArray(next.past) ? next.past : []).concat([{ at: now, layer: layer, league: l, market: m, from: from, to: v === "clear" ? null : v }]).slice(-50); return next;
  }

  /* --- the page --- */
  var st = { table: null, at: 0, tried: 0, error: null }, busy = null, held;
  function cfg() { return root.SWITCHES_CFG; }
  function kept() { if (held === undefined) { held = null; try { held = JSON.parse(root.localStorage.getItem(HOLD) || "null"); } catch (_none) { held = null; } } var age = held ? Date.now() - Number(held.at) : NaN; return held && age >= 0 && age < KEPT ? sound(held.t) : null; }
  /* the table that counts now: what the server said within the last day, or what this device kept of it */
  function table() { return st.table && Date.now() - st.at >= 0 && Date.now() - st.at < KEPT ? st.table : st.at ? null : kept(); }
  function pull(force) {
    if (busy) return busy; var now = Date.now(); if (!cfg() || !force && (now - st.at >= 0 && now - st.at < FRESH || now - st.tried >= 0 && now - st.tried < AGAIN)) return Promise.resolve(table()); st.tried = now;
    busy = (async function () {
      var ctl = new AbortController(), stop = setTimeout(function () { ctl.abort(); }, 8000);
      try {
        var r = await fetch(String(cfg().base()).replace(/\/+$/, "") + cfg().path, { credentials: "omit", signal: ctl.signal }), none = r.status === 404; if (!r.ok && !none) throw new Error("HTTP " + r.status);
        var t = none ? null : sound(await r.json()); if (!none && !t) throw new Error("the table is broken");
        st.table = t; st.at = Date.now(); st.error = null; held = t ? { at: st.at, t: t } : null; try { if (t) root.localStorage.setItem(HOLD, JSON.stringify(held)); else root.localStorage.removeItem(HOLD); } catch (_full) { /* the next start asks the server */ }
      } catch (e) { st.error = String(e && e.message || e); if (/broken/.test(st.error)) { st.table = null; st.at = Date.now(); } } finally { clearTimeout(stop); busy = null; }
      return table();
    })();
    return busy;
  }
  function get(layer, league, market) { return of(table(), layer, league, market); }
  /* what a saved prediction keeps: the number of the table and every layer that was not off for it; null when there was nothing */
  function stamp(league, market) { var t = table(), on = {}, some = false; if (!t) return null; Object.keys(LAYERS).forEach(function (k) { var v = of(t, k, league, market); if (v !== "off") { on[k] = v; some = true; } }); return some ? { n: t.n, on: on } : null; }
  function where(l, m) { return l === "*" && m === "*" ? "everywhere" : (l === "*" ? "every league" : l.toUpperCase()) + (m === "*" ? "" : ", " + m); }
  function rows() {
    pull(false); var t = table(), out = []; if (!t) return [["Switches of the new parts", st.error ? "could not be read (" + st.error + "): everything new is off, the engine works as before" : st.at ? "nothing new is switched on, the engine works as before" : "being read from the server"]];
    Object.keys(LAYERS).forEach(function (k) { var L = t.layers[k]; if (L) Object.keys(L).sort().forEach(function (l) { Object.keys(L[l]).sort().forEach(function (m) { out.push([LAYERS[k].say, { off: "OFF", shadow: "SHADOW, changes no pick", on: "ON" }[L[l][m]] + ": " + where(l, m)]); }); }); });
    return out.length ? out : [["Switches of the new parts", "nothing new is switched on, the engine works as before"]];
  }
  if (typeof document !== "undefined" && cfg()) { setTimeout(function () { pull(false); }, 5000); setInterval(function () { if (!document.hidden) pull(false); }, FRESH); }
  return { LAYERS: LAYERS, VALUES: VALUES, sound: sound, of: of, change: change, state: st, pull: pull, table: table, get: get, stamp: stamp, rows: rows };
});
/* === SWITCHES END === */
