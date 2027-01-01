/* === SLIP-BANGBET BEGIN === */
/* the same text in the six engines: shared/slip-bangbet.js */
/* Design (owner's order of 31 Dec 2026: "there should be a backup, it should book on Bangbet too and I will convert with the app"): beside the SportyBet code every slip gets a booking code of Bangbet.
   The page asks Bangbet itself, so this code comes also when SportyBet pauses, refuses or does not answer. No account, no money: a code is a list of picks.
   1. each game is read at Bangbet now; its own way to write the line and its price of now go into the code. Bangbet uses SportyBet's numbers for games, markets and outcomes.
   2. a line that is gone moves to Bangbet's line of now by the rule of slip-book.js, and only when it still pays; a game Bangbet does not have is left out and named.
   3. Bangbet names each leg it does not take, so that one is left out and the others are sent again, three questions at most.
   4. the code is opened once more: what is not in it is named. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(root); else root.BangBook = factory(root);
})(typeof self !== "undefined" ? self : globalThis, function (root) {
  "use strict";
  var BASE = "https://bet-api.bangbet.com/api/bet/", LIMIT = 50, WAIT = 9000, TRIES = 3, SAME = 6,
    NOGAME = "Bangbet does not have this game now", NOLINE = "Bangbet does not have this line now", SHUT = "Bangbet has closed this line for now", REFUSED = "Bangbet does not take this selection now", SILENT = "Bangbet did not answer for this game";
  function id(v) { return (/(\d{1,12})$/.exec(String(v == null ? "" : v)) || [])[1] || ""; }
  function bare(s) { return String(s == null ? "" : s).toLowerCase().split(/[|&]/).map(function (x) { return x.trim(); }).filter(Boolean).sort().join("|"); }
  /* every line of one game: [{ id, specifier: Bangbet's own text, open, outcomes: [{ id, odds, open }] }] */
  function lines(body) {
    var out = [], each = function (m) {
      if (!m || typeof m !== "object") return; if (!Array.isArray(m.outcomes)) { Object.keys(m).forEach(function (k) { if (Array.isArray(m[k])) m[k].forEach(each); }); return; }
      out.push({ id: String(m.id), specifier: String(m.specifiers == null ? "" : m.specifiers), open: m.active !== false, outcomes: m.outcomes.filter(Boolean).map(function (o) { return { id: String(o.id), odds: Number(o.odds), open: o.active !== false && Number(o.odds) > 1 }; }) });
    };
    (body && body.data && Array.isArray(body.data.marketList) ? body.data.marketList : []).forEach(each); return out;
  }
  function find(rows, k) {
    var m = rows.filter(function (x) { return x.id === String(k.marketId) && bare(x.specifier) === bare(k.specifier); })[0], o = m && m.outcomes.filter(function (x) { return x.id === String(k.outcomeId); })[0];
    return !o ? { why: NOLINE } : !m.open || !o.open ? { why: SHUT } : { spec: m.specifier, odds: o.odds };
  }
  async function ask(o, path, body, form) {
    var stop = new AbortController(), t = setTimeout(function () { stop.abort(); }, WAIT);
    try {
      var r = await o.fetch(BASE + path, { method: "POST", signal: stop.signal, credentials: "omit", headers: form ? { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" } : { "Content-Type": "application/json", Accept: "application/json" }, body: form ? body : JSON.stringify(body) });
      var js = await r.json().catch(function () { return null; }); if (!js || typeof js !== "object") throw new Error("Bangbet answered " + r.status); return js;
    } catch (e) { throw e && e.name === "AbortError" ? new Error("Bangbet did not answer in time") : e; } finally { clearTimeout(t); }
  }
  async function pool(list, n, fn) { var next = 0, out = []; await Promise.all(Array.from({ length: Math.min(n, list.length) }, async function () { while (next < list.length) { var i = next++; out[i] = await fn(list[i]); } })); return out; }
  function rowsForBook(rows) { return rows.filter(function (m) { return m.open; }).map(function (m) { return { id: m.id, specifier: m.specifier.replace(/&+$/, "").replace(/&/g, "|"), status: 0, outcomes: m.outcomes.map(function (o) { return { id: o.id, odds: o.odds, isActive: o.open ? 1 : 0 }; }) }; }); }
  function keyOf(x) { return [id(x.eventId), String(x.marketId), bare(x.specifiers), String(x.outcomeId)].join("#"); }
  /* list: [{ game, book: { eventId, marketId, specifier, outcomeId } }]; o = { sport: number, name(leg) }. Returns { code, legs, out: the names of the others with the reason, moved, checked }; throws in plain words */
  async function make(list, o) {
    o = Object.assign({ fetch: function (u, x) { return root.fetch(u, x); } }, o); var Slip = o.slip || root.SlipBook, out = [], read = {}, leave = function (v, why) { out.push(o.name(v) + " (" + why + ")"); };
    if (!list || !list.length) throw new Error("no game to book"); if (list.length > LIMIT) throw new Error("one code holds at most " + LIMIT + " games. Use Split into codes");
    var ids = list.map(function (v) { return id(v.book && v.book.eventId); }).filter(function (v, i, all) { return v && all.indexOf(v) === i; });
    await pool(ids, SAME, async function (n) {
      try { var js = await ask(o, "match/odds", { sportId: "sr:sport:" + o.sport, matchId: "sr:match:" + n, producer: 3 }), d = js.data; read[n] = d && id(d.betradarId || d.id) === n ? { rows: lines(js), producer: Number(d.producer) || 3 } : { why: NOGAME }; }
      catch (_e) { read[n] = { why: SILENT }; }
    });
    var legs = list.map(function (v) {
      var n = id(v.book && v.book.eventId), g = read[n] || { why: NOGAME }; if (g.why) { leave(v, g.why); return null; }
      var hit = find(g.rows, v.book), to = v;
      if (hit.why === NOLINE && Slip) { /* the line has moved: Bangbet's line of now, when the pick holds on it and still pays */
        var near = []; try { near = Slip.others(Object.assign({}, v.game, { best: Object.assign({}, v.game.best, { book: v.book }) }), rowsForBook(g.rows), function (x, r) { return { game: x, book: r.book }; }); } catch (_n) { near = []; }
        for (var i = 0; i < near.length && hit.why; i++) { var h = find(g.rows, near[i].book); if (!h.why && !Slip.worth(near[i].game.best, h.odds)) { hit = h; to = near[i]; } }
      }
      if (hit.why) { leave(v, hit.why); return null; }
      return { v: to, item: { sportId: "sr:sport:" + o.sport, eventId: "sr:match:" + n, producer: g.producer, marketId: String(to.book.marketId), specifiers: hit.spec, outcomeId: String(to.book.outcomeId), amount: 0, odds: hit.odds } };
    }).filter(Boolean), code = "", none = function (t) { var e = new Error(t); e.out = out; return e; };
    if (!legs.length) throw none(ids.length && ids.every(function (n) { return read[n].why === SILENT; }) ? "Bangbet did not answer" : "Bangbet has none of these selections now");
    for (var t = 0; t < TRIES && legs.length && !code; t++) {
      var js; try { js = await ask(o, "share", { items: legs.map(function (x) { return x.item; }), betType: 1, device: "" }); } catch (e) { throw none(String(e && e.message || e)); }
      if (Number(js.result) === 1 && typeof js.data === "string" && js.data.trim()) { code = js.data.trim(); break; }
      var bad = {}; (Array.isArray(js.data) ? js.data : []).forEach(function (x) { if (x) bad[keyOf(x)] = 1; });
      var stay = legs.filter(function (x) { return !bad[keyOf(x.item)]; }); if (stay.length === legs.length) throw none("Bangbet made no code (" + String(js.info || js.result).slice(0, 80) + ")");
      legs.filter(function (x) { return stay.indexOf(x) < 0; }).forEach(function (x) { leave(x.v, REFUSED); }); legs = stay;
    }
    if (!code) throw none("Bangbet took none of these selections"); var checked = false;
    try {
      var open = await ask(o, "bookingV2", "bookingCode=" + encodeURIComponent(code), true), has = open.data && Array.isArray(open.data.items) ? open.data.items : null;
      if (Number(open.result) === 1 && has) { var in_ = {}; has.forEach(function (x) { if (x) in_[keyOf(x)] = 1; }); checked = true; legs = legs.filter(function (x) { if (in_[keyOf(x.item)]) return true; leave(x.v, "it is not in Bangbet's code"); return false; }); }
    } catch (_c) {}
    if (!legs.length) throw none("Bangbet's code came back empty");
    var booked = legs.map(function (x) { return x.v; }); return { code: code, legs: booked, odds: legs.reduce(function(a,x){return a*(Number(x.item.odds)>1?Number(x.item.odds):1);},1), out: out, moved: Slip ? Slip.moved(booked, o.name) : [], checked: checked }; /* odds shown on booking card only, never a decision */
  }
  /* display only, before booking: product of Bangbet's leg odds of now; null if any leg has no odds. Never a decision. */
  async function quote(list, o) {
    o = Object.assign({ fetch: function (u, x) { return root.fetch(u, x); } }, o);
    if (!list || !list.length || list.length > LIMIT) return null;
    var ids = list.map(function (v) { return id(v.book && v.book.eventId); }).filter(function (v, i, all) { return v && all.indexOf(v) === i; });
    if (ids.length !== list.length && list.some(function (v) { return !id(v.book && v.book.eventId); })) return null;
    var read = {};
    await pool(ids, SAME, async function (n) {
      try { var js = await ask(o, "match/odds", { sportId: "sr:sport:" + o.sport, matchId: "sr:match:" + n, producer: 3 }), d = js.data; read[n] = d && id(d.betradarId || d.id) === n ? lines(js) : null; }
      catch (_e) { read[n] = null; }
    });
    var total = 1;
    for (var i = 0; i < list.length; i++) {
      var rows = read[id(list[i].book && list[i].book.eventId)], hit = rows && find(rows, list[i].book);
      if (!hit || hit.why || !(Number(hit.odds) > 1)) return null;
      total *= Number(hit.odds);
    }
    return total > 1 ? total : null;
  }
  return { make: make, quote: quote, lines: lines, find: find, LIMIT: LIMIT, link: function (code) { return "https://www.bangbet.com/bookcode/" + encodeURIComponent(code); } };
});
/* === SLIP-BANGBET END === */
