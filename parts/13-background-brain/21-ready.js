/* PART of index.html. */
/* Design: The ready predictions. The background run predicts the games of today and tomorrow, and one finished file with all of them lies on the server (tools/ready-job.mjs).
   The app loads that file when it starts, every ten minutes and when it comes back to the front, and keeps a copy on the phone, so the games stand in Auto Parlay, beside a
   chosen match and in the tracker without a tap, also without a connection. */
(function bbReadyInstall() {
"use strict";
if (window.__bbShadowRun === true) return;
var EVERY_MS = 10 * 6e4, SOON_MS = 2 * 6e4, WAIT_MS = 3e4, st = { rows: [], tag: "", at: 0, made: 0, from: "", error: null, refused: 0 }, books = {}, busy = null, extraMemo = null;
var $ = function (id) { return document.getElementById(id); }, pause = function () { return new Promise(function (r) { setTimeout(r, 0); }); };

/* a small storage of its own on the phone: the file as it came, and the booking details found for its picks */
function disk(mode, fn) {
  return new Promise(function (done) {
    try {
      var rq = indexedDB.open("BB_READY_V1", 1);
      rq.onupgradeneeded = function () { rq.result.createObjectStore("kv"); };
      rq.onerror = rq.onblocked = function () { done(null); };
      rq.onsuccess = function () {
        var db = rq.result, q = null;
        try {
          var tx = db.transaction("kv", mode); q = fn(tx.objectStore("kv"));
          tx.oncomplete = function () { db.close(); done(q && q.result !== undefined ? q.result : null); };
          tx.onerror = tx.onabort = function () { db.close(); done(null); };
        } catch (_t) { db.close(); done(null); }
      };
    } catch (_o) { done(null); }
  });
}
var diskGet = function (k) { return disk("readonly", function (s) { return s.get(k); }); }, diskPut = function (k, v) { return disk("readwrite", function (s) { return s.put(v, k); }); };

/* the file is read line by line with short breaks, so the page never stands still. A file with "from" in its first line holds only what changed since the one with that tag. */
async function take(buf, tag, from) {
  var A = window.BBAutoParlay, lines = (await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream("gzip"))).text()).split("\n"), head = JSON.parse(lines[0] || "null"), rows = new Map();
  if (!head || head.v !== 1) throw new Error("not a file of ready predictions");
  if (head.from) {
    if (head.from !== st.tag || !head.to) throw new Error("changes to another file");
    st.rows.forEach(function (r) { rows.set(String(r.id), r); });
    (head.gone || []).forEach(function (id) { rows.delete(String(id)); });
  }
  for (var i = 1; i < lines.length; i++) {
    if (!lines[i]) continue;
    var row = JSON.parse(lines[i]);
    if (A && A.ready.ok(row)) rows.set(String(row.id), row); else rows.delete(String(row && row.id));
    if (i % 20 === 0) await pause();
  }
  st.rows = Array.from(rows.values()).sort(function (a, b) { return Number(a.eventDateMs) - Number(b.eventDateMs); });
  st.tag = head.from ? head.to : tag; st.made = Number(head.at) || 0; st.from = from; extraMemo = null;
  return !!head.from;
}
/* the new rows reach every place that shows games */
function use() {
  try { window.BBAutoParlay.ready.show(); } catch (_a) {}
  card();
  join();
}
var joining = null;
function join() {
  if (joining) return joining;
  return joining = (async function () {
    var B = window.__bbALBridge, L = window.__bbALState, n = 0, used = st.rows;
    try {
      if (B && typeof B.init === "function") await B.init();
      var gone = deleted(); used = st.rows;
      n = window.BBAutoParlay.ready.merge(st.rows.filter(function (r) { return !gone.has(String(r.id)); }));
      extraMemo = null;
      if (n && B && typeof B.invalidate === "function") B.invalidate(true);
      if (window.bbAutoPicks && L && L.batches) await window.bbAutoPicks.importAuto();
    } catch (e) { st.error = "join: " + String(e && e.message || e); }
    joining = null;
    /* a newer file came in while this one was joined */
    return used === st.rows ? n : n + await join();
  })();
}
/* the learner's sync waits for this, so it does not load the same records a second time */
function joined() { return Promise.race([pull(false).then(join), new Promise(function (r) { setTimeout(r, 15000); })]).catch(function () {}); }
function deleted() { try { return window.__bbALBridge.deletedIds(); } catch (_e) { return new Set(); } }
/* the ready rows that are not in the learner's list yet, or are newer than the one there */
function extra() {
  var L = window.__bbALState, own = L && Array.isArray(L.batches) ? L.batches : [], m = extraMemo;
  var sign = function (list) { return list.map(function (b) { return String(b && b.id || "") + "@" + (Number(b && b.capturedAtMs) || 0); }).join("|"); };
  var gone = st.rows.length ? deleted() : new Set(), now = sign(own) + "#" + sign(st.rows) + "#" + Array.from(gone).join("|");
  if (m && m.now === now && m.rows === st.rows) return m.out;
  var has = new Map(own.map(function (b) { return [String(b && b.id || ""), Number(b && b.capturedAtMs) || 0]; }));
  var out = st.rows.filter(function (r) { var id = String(r.id); return !gone.has(id) && (!has.has(id) || has.get(id) < Number(r.capturedAtMs)); });
  extraMemo = { now: now, rows: st.rows, out: out };
  return out;
}

/* Design: one small question to the server; when nothing is newer it answers only that, and else only with the games that changed. The phone keeps the last complete file
   and the changes to it. */
var kept = null;
function pull(force) {
  if (busy) return busy;
  if (!force && st.at && !st.error && Date.now() - st.at < SOON_MS) return Promise.resolve(st.rows);
  busy = (async function () {
    var ctl = new AbortController, timer = setTimeout(function () { ctl.abort(); }, WAIT_MS);
    try {
      await fromPhone;
      var B = window.__bbALBridge, user = B.vaultUser();
      if (!user) throw new Error("no user");
      var res = await fetch(B.vaultUrl("ready") + (st.tag && kept && kept.steps.length < 40 ? "?have=" + encodeURIComponent(st.tag) : ""), { headers: { "X-Engine-User": user }, cache: "no-store", signal: ctl.signal });
      if (res.status === 401 && ++st.refused < 30) setTimeout(function () { if (!document.hidden) pull(true); }, 6e4);
      if (!res.ok) throw new Error("HTTP " + res.status);
      st.refused = 0;
      if (!/json/i.test(res.headers.get("content-type") || "")) {
        var buf = await res.arrayBuffer(), tag = res.headers.get("X-Ready-Tag") || "", part = false;
        /* a file that does not fit: the next question asks for the complete one */
        try { part = await take(buf, tag, "server"); } catch (e) { st.tag = ""; throw e; }
        use();
        if (part) kept.steps.push(buf); else kept = { tag: tag, at: Date.now(), buf: buf, steps: [] };
        diskPut("file", kept);
      }
      st.error = null;
    } catch (e) { st.error = String(e && e.message || e); }
    clearTimeout(timer);
    st.at = Date.now(); busy = null;
    return st.rows;
  })();
  return busy;
}
var fromPhone = (async function () {
  try {
    await new Promise(function (r) { if (document.readyState === "complete") r(); else window.addEventListener("load", r, { once: true }); });
    var got = await Promise.all([diskGet("file"), diskGet("books")]), now = Date.now(), b = got[1] || {};
    Object.keys(b).forEach(function (k) { if (b[k] && b[k].till > now) books[k] = b[k]; });
    if (got[0] && got[0].buf && !st.rows.length) {
      var f = got[0], steps = Array.isArray(f.steps) ? f.steps : [];
      await take(f.buf, f.tag || "", "phone"); kept = { tag: f.tag, at: f.at, buf: f.buf, steps: [] };
      try { for (var i = 0; i < steps.length; i++) { await take(steps[i], "", "phone"); kept.steps.push(steps[i]); } } catch (_s) {}
      use();
    }
  } catch (e) { st.error = "copy on the phone: " + String(e && e.message || e); }
})();

/* Design: the SportyBet number of a pick is asked for once per pick and kept until the game starts. */
function bookKey(p) { var line = p.displayLineUsed != null ? p.displayLineUsed : p.line, dir = /\b(OVER|UNDER)\b/.exec(String(p.displayPick || p.pick || "").toUpperCase()); var tx = String(p.displayPick || p.pick || "").toUpperCase(), sd = String(p.side || "").toLowerCase(), who = /\bTEAM A\b|\bHOME\b/.test(tx) ? "home" : /\bTEAM B\b|\bAWAY\b/.test(tx) ? "away" : sd === "home" || sd === "away" ? sd : ""; return [String(p.marketKey || "").toLowerCase(), Number(line), dir ? dir[1] : "", who].join("|"); }
function bookOf(id, p) { var b = books[id]; if (b && !(b.till > Date.now())) { delete books[id]; return null; } return b && b.of[bookKey(p)] || null; }
function keepBooks(id, picks) {
  var row = st.rows.concat(window.__bbALState && window.__bbALState.batches || []).find(function (r) { return r && String(r.id) === String(id); }), till = Number(row && row.eventDateMs);
  if (!(till > Date.now())) return;
  var b = books[id] || (books[id] = { till: till, of: {} }); b.till = till;
  (picks || []).forEach(function (p) { if (p && p.sportyBook) b.of[bookKey(p)] = p.sportyBook; });
  clearTimeout(keepBooks.t); keepBooks.t = setTimeout(function () { diskPut("books", books); }, 1500);
}

/* Design: a chosen match shows its ready prediction at once, while the stats are still being fetched. Run takes it away, because then the newest one stands below. */
function card() {
  var host = $("fetchStatus"), sel = $("fixtureSelect"), ls = $("leagueSelect"), box = $("bbReadyCard"), opt = sel && sel.options[sel.selectedIndex], r = null;
  if (!host || window.__bbAutoParlayRunning === true) return;
  if (opt && opt.value && ls && ls.value) { var d = opt.dataset; try { r = window.BBAutoParlay.ready.of({ league: ls.value, value: opt.value, home: d.home || "", away: d.away || "", eventDate: d.eventDate || "", srMatchId: d.srMatchId || d.sportyEventId || "" }); } catch (_r) {} }
  if (!r || r.broken) { if (box) box.style.display = "none"; return; }
  if (!box) { box = document.createElement("div"); box.id = "bbReadyCard"; host.parentNode.insertBefore(box, host.nextSibling); }
  var min = Math.max(1, Math.round((Date.now() - r.at) / 6e4)), old = min < 90 ? min + " min" : Math.round(min / 60) + " h", line = function (cls, text) { var el = document.createElement("div"); el.className = cls; (Array.isArray(text) ? text : [text]).forEach(function (t) { var s = document.createElement("span"); s.textContent = t; el.appendChild(s); }); box.appendChild(el); };
  box.textContent = ""; box.style.display = "";
  line("bbRdHead", "⚡ Ready prediction, made " + old + " ago");
  r.picks.forEach(function (p) { line("bbRdRow", [p.market, p.pick, Math.round(p.win * 100) + "%", p.grade]); if (p.note) line("bbRdNone", p.note); });
  (r.held || []).forEach(function (t) { line("bbRdNone", t); });
  if (!r.picks.length) line("bbRdNone", "No pick in this game.");
  else if (r.none.length) line("bbRdNone", "No pick: " + r.none.join(", "));
}
var css = document.createElement("style");
css.textContent = "#bbReadyCard{margin:8px 0;padding:10px 12px;border:1px solid #1f9d55;border-radius:10px;font-size:13px;line-height:1.35}#bbReadyCard .bbRdHead{font-weight:800;margin-bottom:4px}#bbReadyCard .bbRdRow{display:grid;grid-template-columns:1.2fr 1.3fr auto 18px;gap:8px;padding:3px 0;font-weight:700}#bbReadyCard .bbRdRow span:nth-child(n+3){text-align:right}#bbReadyCard .bbRdNone{margin-top:4px;font-size:12px;opacity:.75}";
document.head.appendChild(css);
function watch() {
  var sel = $("fixtureSelect"), t = 0, soon = function () { clearTimeout(t); t = setTimeout(card, 60); }, hide = function () { var b = $("bbReadyCard"); if (b) b.style.display = "none"; };
  if (!sel) return;
  sel.addEventListener("change", soon);
  new MutationObserver(soon).observe(sel, { childList: true });
  if ($("runBtn")) $("runBtn").addEventListener("click", hide, true);
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", watch); else watch();

window.bbReady = { state: st, pull: pull, joined: joined, extra: extra, bookOf: bookOf, keepBooks: keepBooks, card: card };
setTimeout(function () { pull(true); }, 3000);
setInterval(function () { if (!document.hidden) pull(false); }, EVERY_MS);
document.addEventListener("visibilitychange", function () { if (!document.hidden) pull(false); });
})();
