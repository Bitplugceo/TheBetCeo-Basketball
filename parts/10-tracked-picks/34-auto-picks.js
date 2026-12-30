/* PART of index.html. */
/* Design: Auto picks show and count like normal picks; NO PLAY rows never show. */
(function bbAutoPicksInstall() {
"use strict";
if (window.__bbShadowRun === true) return;
var KEY = "BB_AUTO_PICKS_IMPORTED_V1", KEEP = 5000, MAX_AGE_MS = 7 * 86400e3;
function loadDone() { try { var o = JSON.parse(localStorage.getItem(KEY) || "{}"); return o && typeof o === "object" ? o : {}; } catch (_e) { return {}; } }
function saveDone(o) {
  try {
    var ids = Object.keys(o);
    if (ids.length > KEEP) { ids.sort(function (a, b) { return o[a] - o[b]; }).slice(0, ids.length - KEEP).forEach(function (k) { delete o[k]; }); }
    localStorage.setItem(KEY, JSON.stringify(o));
  } catch (_e) {}
}
function slotKey(p) { return String(p && p.eventId || "") + "|" + String(p && p.marketKey || "").toLowerCase(); }
/* Design: picks made before the owner's order of 22 Dec 2026 (no buffer) can stand up to three lines beside the bookmaker's main line. An open one goes back to the main line, with
   the edge and the chance it had there; one that is NO PLAY there leaves the table (the learner keeps the prediction and learns from both). The old copy is taken out everywhere,
   so no phone brings it back. A game that has started stays as it was played. */
var fin = function (v) { return v !== null && v !== undefined && v !== "" && isFinite(Number(v)); }, low = function (v) { return String(v == null ? "" : v).toLowerCase(); };
var sideOf = function (p) { var t = low(p && p.side) + " " + low(p && (p.pick || p.predictionText)); return /over/.test(t) ? "over" : /under/.test(t) ? "under" : ""; };
/* the tracked pick on the line of the saved market m, or null when that is NO PLAY */
function onMain(p, m) {
  if (!window.BBCompact.pickOf(m) || !fin(m.line)) return null;
  var line = Number(m.line), side = sideOf(m), text = side.toUpperCase() + " " + line, win = fin(m.winProbability) ? Number(m.winProbability) : null, edge = fin(m.edge) ? Number(m.edge) : null, grade = m.confidence, pct = edge === null || !line || low(m.marketKey) === "handicap" ? null : Math.abs(edge / line * 100);
  var n = Object.assign({}, p, { line: line, lineAtPick: line, decisionLine: line, rawLine: line, side: /[A-Z]/.test(String(p.side || "")) ? side.toUpperCase() : side, predictionText: text, publishedLine: fin(p.publishedLine) ? Number(p.publishedLine) : fin(p.openLine) ? Number(p.openLine) : Number(p.line), originalPredictionText: text, publishedText: p.publishedText || p.originalPredictionText || p.predictionText || null, edge: edge, rawEdge: fin(m.rawEdge) ? Number(m.rawEdge) : edge, edgePct: pct,
    projection: fin(m.projection) ? Number(m.projection) : p.projection, winProbability: win, decisiveWinProbability: win, pushProbability: 0, lossProbability: win === null ? null : 1 - win, confidence: grade, confidenceGrade: grade, originalConfidenceGrade: grade, isLock: false,
    edgeBucket: pct === null ? "unknown" : pct < 3 ? "micro" : pct < 5 ? "small" : pct < 7.5 ? "medium" : pct < 10 ? "strong" : "extreme", lineCorrected: { from: Number(p.line), win: fin(p.winProbability) ? Number(p.winProbability) : null, grade: p.confidenceGrade || null } });
  [ "pick", "displayPick" ].forEach(function (k) { if (k in n) n[k] = text; }); if ("displayLineUsed" in n) n.displayLineUsed = line;
  if (n.godsEyeMemory) n.godsEyeMemory = Object.assign({}, n.godsEyeMemory, { edgePct: pct, grade: grade, winProbability: win });
  [ "signature", "pickId", "sportyBook", "sevenTen", "bbEvHonest", "bbEvHonestV", "bbEvOldWin", "snapshot", "dataSnapshotId", "_hasSnap" ].forEach(function (k) { delete n[k]; });
  return n;
}
/* the strongest pick of a game whose lock went away gets it */
function relock(list, had) { if (!had || !list.length || list.some(function (p) { return p.isLock; })) return; list.reduce(function (a, b) { return Number(b.winProbability) > Number(a.winProbability) ? b : a; }).isLock = true; }
/* what a pick becomes: undefined = it stays, null = it goes out, else the corrected one */
function mainOf(p, rows) {
  var C = window.BBCompact, mk = low(p.marketKey), side = sideOf(p), had = null;
  if (p.lineCorrected || !side || !fin(p.line)) return undefined;
  rows.forEach(function (b) {
    var m = b.markets.filter(function (x) { return x && low(x.marketKey) === mk; })[0];
    if (!m || !fin(m.line)) return;
    if (C.offMain(m) && Math.abs(Number(m.line) - Number(p.line)) < 1e-6 && sideOf(m) === side) had = m;
  });
  /* what the bookmaker does after that is not a matter for this place: the pick follows the line by itself (bbOnePick) */
  return had ? onMain(p, C.onMain(had)) : undefined;
}
async function toMainLine() {
  var A = typeof AppState !== "undefined" ? AppState : window.AppState, T = A && A.tracker && A.tracker.state, L = window.__bbALState, now = Date.now(), did = { moved: 0, out: 0, twice: 0 };
  if (!T || !Array.isArray(T.activePicks) || !L || !Array.isArray(L.batches) || !window.BBCompact) return did;
  var open = T.activePicks.filter(function (p) { return p && p.eventId && !p.lineCorrected && !isTrackedPickSettled(p) && bbScheduledFixtureStartMs(p) > now; }), games = {};
  if (!open.length) return did;
  open.forEach(function (p) { games[String(p.eventId)] = []; });
  L.batches.concat(window.bbReady ? window.bbReady.extra() : []).forEach(function (b) {
    if (!b || !Array.isArray(b.markets) || !(Number(b.eventDateMs) > now)) return;
    var f = b.fixtureMeta || {}; new Set([ b.eventId, b.rawEventId, f.eventId, f.cloudbetEventId ].map(String)).forEach(function (id) { if (games[id]) games[id].push(b); });
  });
  var next = new Map(); open.forEach(function (p) { var n = mainOf(p, games[String(p.eventId)]); if (n !== undefined) next.set(p, n); });
  if (!next.size) return did;
  var place = function (p) { return slotKey(p) + "|" + sideOf(p) + "|" + Number(p.line); }, taken = new Set(T.activePicks.filter(function (p) { return !next.has(p); }).concat(T.archivedPicks || []).map(place)), out = [], locks = {};
  T.activePicks.forEach(function (p) {
    if (!next.has(p)) { out.push(p); return; }
    var n = next.get(p), keys = collectTrackedPickKeys(p);
    lockDeletedPickKeys(keys); bbTk3QueueDelete(p, keys);
    if (p.isLock) locks[String(p.eventId)] = 1;
    if (!n) { did.out++; return; }
    if (taken.has(place(n))) { did.twice++; return; }
    taken.add(place(n)); did.moved++; out.push(ensureTrackedPickKeys(n));
  });
  Object.keys(locks).forEach(function (id) { relock(out.filter(function (p) { return String(p.eventId) === id && !isTrackedPickSettled(p); }), true); });
  T.activePicks = out; T.updatedAt = new Date().toISOString();
  rebuildTrackerStats(); renderTrackedPicks();
  window.__bbMainLineLast = Object.assign({ at: now }, did);
  await forceTrackerSaveNow();
  return did;
}
/* Design: Only real picks are imported, and never for a game and market you already have a pick for. */
function collect(batches, held, done, nowMs) {
  var taken = new Set((held || []).map(slotKey)), picks = [], ids = [];
  (batches || []).forEach(function (b) {
    if (!b || b.shadowSlate !== true || !Array.isArray(b.autoTrackedPicks)) return;
    var at = Number(b.capturedAtMs) || Number(b.autoTrackedPicks[0] && b.autoTrackedPicks[0].autoCapturedAt) || 0;
    if (!b.id || !at) return;
    if (done[b.id] && done[b.id] >= at) return;
    if (nowMs - at > MAX_AGE_MS) return;
    ids.push(b.id);
    var mine = [], hadLock = false;
    b.autoTrackedPicks.forEach(function (p) {
      if (!p || p.pick === "NO PLAY" || !p.eventId) return;
      var k = slotKey(p), m = (b.markets || []).filter(function (x) { return x && window.BBCompact.offMain(x) && low(x.marketKey) === low(p.marketKey); })[0];
      if (taken.has(k)) return;
      hadLock = hadLock || !!p.isLock;
      if (m) p = onMain(p, window.BBCompact.onMain(m));
      if (!p) return;
      taken.add(k);
      mine.push(Object.assign({}, p, { autoPick: true }));
    });
    relock(mine, hadLock);
    picks = picks.concat(mine);
  });
  return { picks: picks, ids: ids };
}
var waiting = 0;
async function importAuto() {
  if (window.__bbAutoImportBusy) return 0;
  if (typeof addTrackedPicks !== "function" || typeof forceTrackerSaveNow !== "function") return 0;
  var A = typeof AppState !== "undefined" ? AppState : window.AppState;
  var T = A && A.tracker && A.tracker.state;
  var L = window.__bbALState;
  if (!T || !L || !Array.isArray(L.batches)) return 0;
  /* found on 30 Dec 2026: a phone that had not read the saved picks yet took a new prediction in as a second pick beside the saved one. First the saved picks, then the new ones */
  /* a server that does not hand them out is not waited for: then the picks of this phone count, and a double is joined later */
  if (!g_bbHydrateGood && !g_bbHydrateMiss) { if (!waiting) waiting = setInterval(function () { if (!g_bbHydrateGood && !g_bbHydrateMiss) return; clearInterval(waiting); waiting = 0; importAuto(); }, 1000); return 0; }
  window.__bbAutoImportBusy = true;
  try {
    await toMainLine();
    var held = [].concat(Array.isArray(T.activePicks) ? T.activePicks : [], Array.isArray(T.archivedPicks) ? T.archivedPicks : []);
    var done = loadDone(), r = collect(L.batches, held, done, Date.now());
    if (!r.ids.length) return 0;
    if (r.picks.length) { await addTrackedPicks(r.picks); await forceTrackerSaveNow(r.picks); }
    r.ids.forEach(function (id) { done[id] = Date.now(); });
    saveDone(done);
    window.__bbAutoImportLast = { at: Date.now(), records: r.ids.length, picks: r.picks.length };
    return r.picks.length;
  } catch (e) {
    window.__bbAutoImportLast = { at: Date.now(), error: String(e && e.message || e) };
    return 0;
  } finally { window.__bbAutoImportBusy = false; }
}
window.bbAutoPicks = { collect: collect, importAuto: importAuto, slotKey: slotKey, toMainLine: toMainLine };
setTimeout(importAuto, 90000);
setInterval(importAuto, 10 * 60000);
})();
