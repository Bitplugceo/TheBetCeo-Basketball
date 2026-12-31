/* PART of index.html. */
/* Design: The ready predictions. The background run predicts the games of today and tomorrow, and one finished file with all of them lies on the server (tools/ready-job.mjs).
   The app loads that file when it starts, every ten minutes and when it comes back to the front, and keeps a copy on the phone, so the games stand in Auto Parlay, in the
   list of matches and in the tracker without a tap, also without a connection. */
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

