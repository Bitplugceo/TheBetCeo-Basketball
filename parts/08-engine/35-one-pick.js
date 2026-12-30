/* PART of index.html. */
/* Design: one pick per game and market, the same on every screen. The pick made first stays; the newest saved prediction of the game brings the line of this hour and the
   engine's newest number. Tracked Picks, Auto Parlay, the ready card and the result table all ask here. */
(function bbOnePickInstall() {
"use strict";
var W = window.LineWatch, low = function (v) { return String(v == null ? "" : v).toLowerCase(); }, fin = function (v) { return v !== null && v !== undefined && v !== "" && isFinite(Number(v)); }, bare = function (v) { return String(v == null ? "" : v).trim().replace(/^sr:match:/i, ""); };
/* from here a move counts, and from here a move against the pick is a warning (points) */
var STEP = { ft: [1.5, 6], w_ou: [1.5, 6], h2: [1, 4], h1: [1, 4], handicap: [1.5, 4.5], team_a: [1, 4], team_b: [1, 4], hq: [0.5, 2.5], lq: [0.5, 2.5] };
function steps(mk) { return STEP[mk] || (/^h[12]_/.test(mk) ? [1, 3] : /^q/.test(mk) ? [0.5, 2.5] : [1, 4]); }
function wouOf(p) {
  var t = low(p && (p.pick || p.predictionText)), d = /&\s*(over|under)\b/.exec(t), s = low(p && p.side);
  return { dir: d ? d[1] : fin(p && p.edge) && Number(p.edge) !== 0 ? (Number(p.edge) > 0 ? "over" : "under") : "", team: /^team a\b/.test(t) || s === "home" || s === "team_a" ? "home" : /^team b\b/.test(t) || s === "away" || s === "team_b" ? "away" : "" };
}
function sideOf(p) {
  if (low(p && p.marketKey) === "w_ou") return wouOf(p).dir;
  var t = low(p && p.side), k = low(p && (p.pick || p.predictionText)).trim();
  if (/^(over|under|home|away)$/.test(t)) return t;
  if (t === "team_a" || t === "a") return "home"; if (t === "team_b" || t === "b") return "away";
  return /^over/.test(k) ? "over" : /^under/.test(k) ? "under" : /^(team a|home)/.test(k) ? "home" : /^(team b|away)/.test(k) ? "away" : "";
}
function lineOf(p) { return p && fin(p.lineAtPick) ? Number(p.lineAtPick) : p && fin(p.line) ? Number(p.line) : null; }
function madeAt(p) { return Date.parse(String(p && p.createdAt || "")) || Number(p && p.autoCapturedAt) || 0; }
/* the newest checked prediction of every coming game, by each number the game is known under */
var memo = { key: "", map: new Map() };
function newestOf(ids) {
  /* Design: while all open picks are looked through in one go, the lists are weighed once for all of them. */
  if (memo.hold !== true) {
  var st = window.__bbALState, own = st && Array.isArray(st.batches) ? st.batches : [], more = window.bbReady && window.bbReady.extra ? window.bbReady.extra() : [], now = Date.now(), last = function (l) { return l.reduce(function (a, b) { return Math.max(a, Number(b && b.capturedAtMs) || 0); }, 0) + "/" + l.reduce(function (a, b) { return a + (Number(b && b.capturedAtMs) || 0) % 1e9; }, 0); }, key = [engineRule.tag(), own.length, more.length, last(own), last(more), window.bbReady && window.bbReady.state.made || 0, Math.floor(now / 6e4)].join("|");
  if (memo.key !== key) {
    var map = new Map();
    own.concat(more).forEach(function (b) {
      if (!b || b.rule !== engineRule.tag() || !(Number(b.eventDateMs) > now) || !Array.isArray(b.markets) || window.BBCompact.broken(b) || !window.BBCompact.hasLine(b)) return;
      var f = b.fixtureMeta || {};
      new Set([b.eventId, b.rawEventId, f.eventId, f.cloudbetEventId].map(bare)).forEach(function (id) { var o = id && map.get(id); if (id && (!o || Number(b.capturedAtMs) > Number(o.capturedAtMs))) map.set(id, b); });
    });
    memo = { key: key, map: map };
  }
  }
  for (var i = 0; i < ids.length; i++) { var hit = memo.map.get(bare(ids[i])); if (hit) return hit; }
  return null;
}
function marketOf(b, mk) { var m = b && b.markets.filter(function (x) { return x && low(x.marketKey) === mk; })[0]; return m ? window.BBCompact.onMain(m) : null; }
/* an answer of the engine for one market, as the shared part reads it */
function answer(m, at) { return m && fin(m.line) ? { team: low(m.marketKey) === "w_ou" ? wouOf(m).team : "", at: at || 0, line: Number(m.line), side: sideOf(m), plays: !!window.BBCompact.pickOf(m), reach: engineRule.hard() ? m.reach || null : undefined, edge: fin(m.edge) ? Number(m.edge) : null, need: [m.thresholdUsed, m.effectiveThreshold, m.baseThreshold].map(Number).filter(function (v) { return v > 0; })[0] || null, win: fin(m.winProbability) && Number(m.winProbability) > 0 && Number(m.winProbability) <= 1 ? Number(m.winProbability) : null, grade: m.confidenceGrade || m.confidence || "", proj: fin(m.projection) ? Number(m.projection) : fin(m.proj) ? Number(m.proj) : null } : null; }
/* the fields of a pick that change when it moves with the line */
var MOVES = ["openLine", "nowOff", "nowLine", "movedAt", "line", "lineAtPick", "decisionLine", "rawLine", "displayLineUsed", "predictionText", "pick", "displayPick", "edge", "rawEdge", "edgePct", "proj", "projection", "winProbability", "decisiveWinProbability", "lossProbability", "confidence", "confidenceGrade", "updatedAt", "sportyBook"];
function textAt(p, line) { var t = String(p.predictionText || p.pick || ""), s = sideOf(p), v = s === "away" ? -line : line; return (s === "home" || s === "away" ? t.replace(/[+-]?\d+(\.\d+)?\s*$/, (v > 0 ? "+" : "") + v) : t.replace(/-?\d+(\.\d+)?\s*$/, String(line))); }
function move(p, x) {
  if (p.openLine == null) p.openLine = x.first;
  p.movedAt = x.at; p.updatedAt = new Date(Math.max(Date.now(), x.at)).toISOString(); if (!x.play) { p.nowOff = true; p.nowLine = x.line; return; }
  var t = textAt(p, x.line), moved = Math.abs(x.line - Number(p.line)) > 1e-6; delete p.nowOff; delete p.nowLine;
  ["line", "lineAtPick", "decisionLine", "rawLine"].forEach(function (k) { p[k] = x.line; }); if ("displayLineUsed" in p) p.displayLineUsed = x.line;
  ["predictionText", "pick", "displayPick"].forEach(function (k) { if (k in p) p[k] = t; }); if (moved) delete p.sportyBook;
  if (fin(x.edge)) { p.edge = p.rawEdge = x.edge; p.edgePct = low(p.marketKey) === "handicap" ? null : x.line ? Math.abs(x.edge / x.line * 100) : p.edgePct; } if (fin(x.chance)) { p.winProbability = p.decisiveWinProbability = x.chance; p.lossProbability = 1 - x.chance; }
  if (x.grade) p.confidence = p.confidenceGrade = x.grade; if (x.m && fin(x.m.proj)) p.projection = p.proj = x.m.proj;
}
/* two copies of one open pick: the one that moved last says where it stands */
function newer(r, a, b) {
  if (!r || typeof r !== "object" || low(r.resultStatus || "pending") !== "pending") return r;
  var o = [a, b].filter(function (x) { return x && (Number(x.movedAt) || 0) > (Number(r.movedAt) || 0) && low(x.resultStatus || "pending") === "pending"; }).sort(function (x, y) { return y.movedAt - x.movedAt; })[0]; if (!o) return r;
  r = Object.assign({}, r); MOVES.forEach(function (k) { if (o[k] === undefined) delete r[k]; else r[k] = o[k]; }); return r;
}
var P = W.page({
  hold: function (on) { if (on) newestOf([]); memo.hold = on === true; },
  picks: function () { var T = typeof g_trackerState !== "undefined" ? g_trackerState : null; return T && T.activePicks || []; }, all: function () { var T = typeof g_trackerState !== "undefined" ? g_trackerState : null; return T ? (T.activePicks || []).concat(T.archivedPicks || []) : []; },
  open: function (p) { return !p.lean && p.isShadow !== true && low(p.resultStatus || "pending") === "pending"; },
  ids: function (p) { return [p.eventId, p.sportyEventId]; }, market: function (p) { return p.marketKey; }, side: sideOf, line: lineOf, at: madeAt, steps: steps,
  same: function (p, n) { return low(p.marketKey) !== "w_ou" || !n.team || !wouOf(p).team || n.team === wouOf(p).team; },
  newest: function (ids, mk) { var b = newestOf(ids); return b ? answer(marketOf(b, mk), Number(b.capturedAtMs)) : null; },
  self: function (p) { return answer(Object.assign({}, p, { line: lineOf(p) }), 0); }, redraw: function () { window.BBAutoParlay.ready.show(); },
  start: function (p) { return bbScheduledFixtureStartMs(p); }, opened: function (p) { return fin(p.openLine) ? Number(p.openLine) : null; }, off: function (p) { return p.nowOff === true; }, seen: function (p) { return p.movedAt; }, shown: function (p) { return p.nowLine; },
  quiet: function () { return window.__bbShadowRun === true; }, move: move, drop: function (list) { list.forEach(function (p) { applyTrackedPickDeletion(p.signature || p.pickId); }); }, save: function () { rebuildTrackerStats(); renderTrackedPicks(); forceTrackerSaveNow(); },
  name: function (f) { return String(f.predictionText || f.pick || ""); }, plays: function (m) { return !!window.BBCompact.pickOf(m) && !!sideOf(m); }, none: function (m) { return m; },
  wear: function (m, f) {
    var line = lineOf(f), t = String(f.predictionText || f.pick || "");
    return Object.assign({}, m, { pick: t, displayPick: t, line: line, displayLineUsed: line, side: f.side, winProbability: fin(f.winProbability) ? Number(f.winProbability) : m.winProbability, pushProbability: 0,
      confidence: f.confidenceGrade || f.confidence || m.confidence, confidenceDisplay: f.confidenceGrade || f.confidence || m.confidence, confidenceGrade: f.confidenceGrade || f.confidence || m.confidence, edge: fin(f.edge) ? Number(f.edge) : m.edge, isLock: f.isLock === true, fullModel: true, projectionOnly: false, noPlayReason: "", note: "", sportyBook: f.sportyBook || (line === Number(m.line) && sideOf(f) === sideOf(m) ? m.sportyBook : null) });
  }
});
function publish(picks, ids, batch) { return P.publish(picks, ids, batch ? function (mk) { return answer(marketOf(batch, mk), Number(batch.capturedAtMs)); } : null); }
/* the one line in the box of a result of just now */
function boxLine(p, ids) { var me = Object.assign({}, p, { line: fin(p.displayLineUsed) ? p.displayLineUsed : p.line, createdAt: "" }); me.lineAtPick = me.line; var n = answer(me, 0); return n ? P.boxLine(me, n, ids) : ""; }
window.bbOnePick = Object.assign({}, P, { publish: publish, boxLine: boxLine, sideOf: sideOf, newer: newer });
})();
