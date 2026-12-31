/* PART of index.html. */
/* Design: One lock per match, chosen from the plays that passed every gate. */
(function (root) {
  "use strict";
  var CFG = {
    PRIOR: 400,
    MAX_SHIFT: 0.15,
    CLV_PRIOR: 20, CLV_MAX: 0.04, CLV_MIN: 5,
    MIN_DISAGREE: 12,
    MARGIN_Z: 0.5,
    WINDOW: 400
  };
  var fin = function (v) { return v !== null && v !== undefined && v !== "" && Number.isFinite(Number(v)); };
  var key = function (s) { return String(s == null ? "" : s).trim().toLowerCase(); };
  var clamp = function (x, lo, hi) { return Math.max(lo, Math.min(hi, x)); };
  var GR = { A: 3, B: 2, C: 1 };
  function gradeRank(g) { var k = String(g == null ? "" : g).trim().toUpperCase(); return /^[ABC][+-]?$/.test(k) ? GR[k.charAt(0)] : 0; /* a word is not a grade */ }
  function outcome(r) { var s = key(r && r.result); return s === "win" || s === "won" ? 1 : s === "loss" || s === "lost" ? 0 : null; }
  function prob(c) { var p = Number(c && c.p); return p > 0 && p < 1 ? p : NaN; }

  function newStats() { return { m: Object.create(null), lm: Object.create(null), rows: 0 }; }
  function slot(map, k) { return map[k] || (map[k] = { n: 0, r: 0, cn: 0, cb: 0 }); }
  function addRow(st, r) {
    var y = outcome(r), p = prob(r), mk = key(r.market);
    if (!mk) return;
    var lm = key(r.league) + "|" + mk, a = slot(st.m, mk), b = slot(st.lm, lm);
    if (y !== null && Number.isFinite(p)) { a.n++; a.r += y - p; b.n++; b.r += y - p; st.rows++; }
    if (y !== null && fin(r.clv) && Number(r.clv) !== 0) { var w = Number(r.clv) > 0 ? 1 : 0; a.cn++; a.cb += w; b.cn++; b.cb += w; }
  }
  function buildStats(rows) { var st = newStats(); (rows || []).forEach(function (r) { if (r) addRow(st, r); }); return st; }

  function score(c, st) {
    var p = prob(c);
    if (!Number.isFinite(p)) return null;
    var mk = key(c.market), lm = key(c.league) + "|" + mk;
    var M = st && st.m[mk], L = st && st.lm[lm];
    var ln = L ? L.n : 0, lr = L ? L.r : 0;
    var offOther = M && M.n - ln > 0 ? (M.r - lr) / (M.n - ln + CFG.PRIOR) : 0;
    var shift = clamp((lr + CFG.PRIOR * offOther) / (ln + CFG.PRIOR), -CFG.MAX_SHIFT, CFG.MAX_SHIFT);
    var pAdj = clamp(p + shift, 0.01, 0.99);
    var C = L && L.cn >= CFG.CLV_MIN ? L : M && M.cn >= CFG.CLV_MIN ? M : null;
    var clv = C ? CFG.CLV_MAX * (2 * C.cb / C.cn - 1) * C.cn / (C.cn + CFG.CLV_PRIOR) : 0;
    return { p: p, shift: shift, pAdj: pAdj, clv: clv, total: pAdj + clv,
      leagueResults: L ? L.n : 0, marketResults: M ? M.n : 0, clvResults: C ? C.cn : 0 };
  }
  function chooseNew(cands, st, opts) {
    var best = -1, bestKey = null, gf = !!(opts && opts.gradeFirst);
    (cands || []).forEach(function (c, i) {
      if (!c || c.eligible === false) return;
      var s = score(c, st); if (!s) return;
      var k = (gf ? gradeRank(c.grade) * 10 : 0) + s.total;
      if (best < 0 || k > bestKey + 1e-12) { best = i; bestKey = k; }
    });
    return best;
  }
  function matchTime(rows) {
    var t = Infinity;
    rows.forEach(function (r) { var x = Number(r.at); if (Number.isFinite(x) && x < t) t = x; });
    return t;
  }
  function backtest(rows, opts) {
    opts = opts || {};
    var groups = new Map();
    (rows || []).forEach(function (r) {
      if (!r || !r.match) return;
      var g = groups.get(r.match); if (!g) groups.set(r.match, g = []);
      g.push(r);
    });
    var list = Array.from(groups.values()).map(function (g) { return { rows: g, at: matchTime(g) }; }).filter(function (g) { return isFinite(g.at); /* without a day it has no place in the order */ })
      .sort(function (a, b) { return a.at - b.at; });
    var st = newStats(), dis = [], recOld = { w: 0, l: 0 }, recNew = { w: 0, l: 0 }, recShown = { w: 0, l: 0 }, compared = 0;
    var i = 0, added = 0;
    while (i < list.length) {
      var j = i;
      while (j < list.length && list[j].at === list[i].at) j++;
var cut = list[i].at - (Number(opts.gameMs) || 0);
while (added < i && list[added].at <= cut) list[added++].rows.forEach(function (r) { addRow(st, r); });
