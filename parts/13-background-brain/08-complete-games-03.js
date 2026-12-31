/* PART of index.html. Inside , piece 4 of 11. */

  function candidateGrid() {
    var out = [];
    [5].forEach(function (w) {
      [0.4, 0.5, 0.6].forEach(function (o) {
        [0, 0.2, 0.35].forEach(function (h) {
          [0, 0.8].forEach(function (lam) {
            [0.4, 0.5, 0.6, 0.7, 0.85, 1].forEach(function (g) { out.push({ f: 2, window: w, wOff: o, hCap: h, lam: lam, g: g }); });
          });
        });
      });
    });
    return out;
  }
  function cfgId(c) { return (c.f === 2 ? "f2_g" + c.g + "_" : "") + "w" + c.window + "_off" + c.wOff + "_h2h" + c.hCap + "_lam" + (c.lam || 0); }
  function sameCfg(a, b) { return a.window === b.window && a.wOff === b.wOff && a.hCap === b.hCap && (a.lam || 0) === (b.lam || 0) && (a.f || 0) === (b.f || 0) && (a.g || 0) === (b.g || 0); }

  /* Design: Only one form window exists, last 5; a window is judged only on games where it is full. */
  function windowOk(r, c) { return !!(r && r.series && c && c.window === 5 && r.seriesDepth >= c.window); }

  var POOLING = Object.freeze({ priorEvents: PRIOR_STRENGTH_EVENTS, formatRatio: Object.freeze([0.8, 1.25]), minLeagueEvents: 10, minParentEvents: 30 });
  function poolingK(m) { return m > 0 ? POOLING.priorEvents * m / (m + POOLING.priorEvents) : 0; }
  function parentLeagues(parentRows, localLeague, cutoffMs, localMeanActual, keep) {
    var by = {}, excluded = {};
    (parentRows || []).forEach(function (r) {
      if (r.league === localLeague || !(r.eventMs < cutoffMs) || !keep(r)) return;
      (by[r.league] || (by[r.league] = [])).push(r);
    });
    var ok = {};
    Object.keys(by).sort().forEach(function (lg) {
      var rs = by[lg], ev = uniqEvents(rs), acts = rs.map(function (r) { return r.actual; }).filter(function (v) { return v !== null && isFinite(v); });
      var ma = mean(acts), ratio = ma / localMeanActual;
      if (ev < POOLING.minLeagueEvents) { excluded[lg] = "fewer than " + POOLING.minLeagueEvents + " games before the cut-off"; return; }
      if (!(isFinite(ratio) && ratio >= POOLING.formatRatio[0] && ratio <= POOLING.formatRatio[1])) { excluded[lg] = "format differs (mean final " + round(ma, 1) + " vs " + round(localMeanActual, 1) + ")"; return; }
      ok[lg] = rs;
    });
    return { byLeague: ok, excluded: excluded };
  }
  function absErrCached(r, c) {
    var no = cfgNo(c), kept = r._ae, v = NaN;
    if (!kept) { kept = new Float32Array(KEPT).fill(-1); Object.defineProperty(r, "_ae", { value: kept, enumerable: false }); }
    if (no < KEPT && kept[no] !== -1) return kept[no];
    if (r.replayable && windowOk(r, c)) { var p = deltaReplay(r, c); v = isFinite(p) ? Math.abs(p - r.actual) : NaN; }
    if (no >= KEPT) return v;
    kept[no] = v;
    return kept[no];
  }
