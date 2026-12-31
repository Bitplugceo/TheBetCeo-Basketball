/* PART of index.html. Inside , piece 4 of 11. */
  function finishRunForm(form, d, o, meta) {
    if (!form) return null;
    var e = meta && meta.forecastErrorMarketInputs || {}, known = !!(meta && meta.overtimeModel && meta.overtimeModel.formatKnown), m = meta && fin(meta.marginShift) ? meta.marginShift / 2 : 0;
    function own(x) { return known && x && x.calibrationApplied === true && fin(x.bias) ? x.bias : 0; }
    form.d = {};
    Object.keys(d || {}).forEach(function (k) { form.d[k] = digits(d[k]); });
    form.n = [o.A, o.B, o.a1, o.b1, o.a2, o.b2].map(digits);
    form.s = meta && meta.quarterSplits ? meta.quarterSplits.map(digits) : null;
    form.k = [digits(own(e.team_a) + m), digits(own(e.team_b) - m)];
    return form;
  }
  /* The formula checked on one saved game: do its inputs give the six numbers the app had before the simulation? */
  function checkFormula(g) {
    var f = g.form, n = rawOf(g), o = g.fitted = n ? fitGame(n, f.d) : null, had = Array.isArray(f.n) ? f.n : null;
    g.ownFormula = String(f.v) === FORMULA_ID;
    g.formulaGap = !o || !had ? null : [o.A, o.B, o.a1, o.b1, o.a2, o.b2].reduce(function (m, v, i) { return fin(v) || fin(had[i]) ? Math.max(m, fin(v) && fin(had[i]) ? Math.abs(v - had[i]) : 99) : m; }, 0);
    g.sameFormula = g.formulaGap !== null && g.formulaGap <= SAME_FORMULA;
  }

  /* The share of picks, by market, for which the formula gives the number that was saved with them. */
  function replayParity(rows, tolerancePts) {
    var tol = tolerancePts == null ? SAME_POINTS : tolerancePts, by = {}, out = {};
    rows.forEach(function (r) {
      if (r.again == null || !r.game.ownFormula) return;
      var d = Math.abs(r.again - r.baseProjection), s = by[r.market] || (by[r.market] = { n: 0, within: 0, diffs: [] });
      s.n++; if (d <= tol) s.within++; s.diffs.push(d);
    });
    Object.keys(by).sort().forEach(function (mk) { var s = by[mk]; out[mk] = { n: s.n, withinTolerance: s.within, rate: round(s.within / s.n, 4), medianAbsDiff: round(median(s.diffs), 3), tolerance: tol }; });
    return out;
  }
  /* Design: One formula, proved every run. A game counts as the same only when its saved inputs give both the numbers the
     app had before the simulation and the numbers of all its picks. Beside it: every version with its misses and those of
     the line, how well older games could be put together, and what the points added by the simulation did. */
  function formulaReport(rows) {
    var by = {}, same = {}, why = { formula: 0, picks: 0 }, miss = { old: [], live: [] }, own = [];
    rows.forEach(function (r) {
      var g = r.game;
      if (!g || r.baseProjection === null) return;
      if (r.guessMiss != null && r.market === "ft") miss[g.formula === OLD_FORMULA ? "old" : "live"].push(Math.abs(r.guessMiss));
      if (r.again != null && g.ownFormula) {
        var x = same[r.eventKey] || (same[r.eventKey] = { formula: g.sameFormula, picks: true });
        if (Math.abs(r.again - r.baseProjection) > SAME_POINTS) x.picks = false;
      }
      if (g.form && g.shift && (g.shift[0] || g.shift[1]) && r.observed && r.gateOk && !/^q/.test(r.market)) {
        var o = g.form.guess ? gameUnder(g, g.formula || LIVE_BASELINE) : g.fitted, add = marketNumber(withShift(o, g.shift), null, r.market) - marketNumber(o, null, r.market);
        if (isFinite(add)) own.push({ eventKey: r.eventKey, d: Math.abs(r.baseProjection - r.actual) - Math.abs(r.baseProjection - add - r.actual) });
      }
      var id = g.form && !g.form.guess ? String(g.form.v || "?") : !(r.capturedAtMs > 0) ? null : r.capturedAtMs < OLD_UNTIL_MS ? "1" : "2 (not marked yet)";
      if (!id) return;
      var v = by[id] || (by[id] = { id: id, sinceMs: r.capturedAtMs, lastMs: r.capturedAtMs, g: {}, m: {} });
      v.sinceMs = Math.min(v.sinceMs, r.capturedAtMs); v.lastMs = Math.max(v.lastMs, r.capturedAtMs); v.g[r.eventKey] = 1;
      if (!r.observed || !r.gateOk || r.line === null || TOTAL_MARKETS.indexOf(r.market) < 0) return;
      var d = decisionView(r), m = v.m[r.market] || (v.m[r.market] = [0, 0, 0]);
      m[0]++; m[1] += Math.abs(r.baseProjection - r.actual); m[2] += Math.abs(d.line - r.actual);
    });
    var keys = Object.keys(same), ok = keys.filter(function (k) { var x = same[k]; if (!x.formula) why.formula++; else if (!x.picks) why.picks++; return x.formula && x.picks; }).length;
    var shift = clusteredBootstrap(perEvent(own, function (r) { return r.d; }), { seed: "own-shift" });
    return {
      id: FORMULA_ID, games: keys.length, same: ok, rate: keys.length ? round(ok / keys.length, 4) : null, tolerance: { formula: SAME_FORMULA, picks: SAME_POINTS }, notSame: why,
      rebuilt: { live: { games: miss.live.length, typicalMiss: round(median(miss.live), 2) }, old: { games: miss.old.length, typicalMiss: round(median(miss.old), 2) } },
      simulationShift: { games: shift.n, missChange: round(shift.mean, 3), ci: [round(shift.lo, 3), round(shift.hi, 3)] },
      versions: Object.keys(by).map(function (k) {
        var v = by[k], m = {};
        Object.keys(v.m).sort().forEach(function (mk) { var x = v.m[mk]; m[mk] = { n: x[0], miss: round(x[1] / x[0], 2), lineMiss: round(x[2] / x[0], 2) }; });
        return { id: v.id, sinceMs: v.sinceMs, lastMs: v.lastMs, games: Object.keys(v.g).length, markets: m };
      }).sort(function (x, y) { return y.lastMs - x.lastMs || (x.id < y.id ? -1 : 1); }).slice(0, 12)
    };
  }


  /* frozen: the dates of the parts from an earlier look at the same question; they hold until there are twice as many games */
  function chronoSplit(rows, frozen) {
    var evMs = {};
    rows.forEach(function (r) { if (!(r.eventKey in evMs) || r.eventMs < evMs[r.eventKey]) evMs[r.eventKey] = r.eventMs; });
    var events = Object.keys(evMs).sort(function (a, b) { return evMs[a] - evMs[b] || (a < b ? -1 : 1); });
    var n = events.length, c1 = Math.floor(n * SPLIT.train), c2 = Math.floor(n * (SPLIT.train + SPLIT.validation));
    var part = {}, held = !!frozen && frozen.trainEndMs > 0 && frozen.validationEndMs > frozen.trainEndMs && n < 2 * frozen.events;
    /* games that began at the same moment stay together: nobody knew the one result before the other game */
    events.forEach(function (e, i) { part[e] = i && evMs[e] === evMs[events[i - 1]] ? part[events[i - 1]] : i < c1 ? "train" : i < c2 ? "validation" : "forward"; });
    if (held) events.forEach(function (e) { part[e] = evMs[e] <= frozen.trainEndMs ? "train" : evMs[e] <= frozen.validationEndMs ? "validation" : "forward"; });
    var lastOf = function (names) { var m = null; events.forEach(function (e) { if (names.indexOf(part[e]) >= 0) m = evMs[e]; }); return m; };
    var out = { train: [], validation: [], forward: [], boundaries: { trainEndMs: lastOf(["train"]), validationEndMs: lastOf(["train", "validation"]) }, events: n };
    rows.forEach(function (r) { out[part[r.eventKey]].push(r); });
    return out;
  }

  function perEvent(rows, fn) {
    var acc = {};
    rows.forEach(function (r) {
      var v = fn(r);
      if (!isFinite(v)) return;
      var a = acc[r.eventKey] || (acc[r.eventKey] = { s: 0, n: 0 });
      a.s += v; a.n++;
    });
    return Object.keys(acc).sort().map(function (k) { return acc[k].s / acc[k].n; });
  }

