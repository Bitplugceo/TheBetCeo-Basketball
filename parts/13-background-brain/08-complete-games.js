/* PART of index.html. Inside , piece 4 of 11. */
  function rawOf(g) { return g && g.form ? g.raw || (g.raw = rawNumbers(g.form, g.series, LIVE_BASELINE)) : null; }
  /* The number the app would have shown for this pick with this setting in place of the one it used. */
  function deltaReplay(row, cfg) {
    var base = row.baseProjection;
    if (base === null) return NaN;
    base += (row.madeBy || 0) - (row.better || 0); /* a setting is judged on the last-five number alone */
    var used = row.liveShift || 0, d = settingShift(row.game, row.series, row.market, cfg, base - (/_team_/.test(row.market) ? used / 2 : used));
    return isFinite(d) ? replayWith(row, base, d - used) : NaN;
  }

  /* Design: Every pick carries the version of the formula that made it: a number, and a code made from the formula's own
     text, so no change of it can go unseen. 1 was the plain average of a team's own attack and the other defence, until
     16 Dec 2026, 20:26 UTC. 2 counted the whole distance of both from the league's average team, until 22 Dec 2026.
     3 counts 0.6 of that distance: the strength with the smallest misses in every market over 158,638 past games. */
  function codeId(parts) {
    return hash32(parts.map(function (f) { return (typeof f === "string" ? f : typeof f === "function" ? String(f) : JSON.stringify(f)).replace(/\/\*[\s\S]*?\*\//g, "").replace(/\s+/g, ""); }).join("|")).toString(36);
  }
  /* Design: What was left out of that code: every number and function here plays a part too. The last word is the code of their text of today, so nothing that was
     learnt is lost now, and any change of them from now on makes a new version. */
  function plus(id, more, known) { var c = codeId(more); return c === known ? id : id + "." + c; }
  var FORMULA_NO = 5, FORMULA_ID = FORMULA_NO + "." + codeId([LIVE_BASELINE, teamPoints, h2hWeight, fitGame, withShift, marketNumber, recencyBlendMean]);
  FORMULA_ID = plus(FORMULA_ID, [rawNumbers, withAverages, gameUnder, settingShift, replayWith, MAX_SHIFT], "objv8w");
  var OLD_FORMULA = Object.freeze(Object.assign({}, LIVE_BASELINE, { g: 0.5 })), SECOND_FORMULA = Object.freeze(Object.assign({}, LIVE_BASELINE, { g: 1 })), OLD_UNTIL_MS = Date.UTC(2026, 11, 16, 20, 26), LIVE_FROM_MS = Date.UTC(2026, 11, 16, 20, 29);
  /* the pick's number is the average of 6,000 simulated games, so luck alone moves it by up to about 0.6 */
  var PERIODS = ["ft", "h1", "h2"], SAME_POINTS = 0.75, SAME_FORMULA = 0.05;
  function formOf(b) { var f = b && b.omegaCtx && b.omegaCtx.form; return f && typeof f === "object" && f.ft && teamPoints(f.ft) ? Object.assign({}, f, { ft: soundInputs(f.ft), h1: soundInputs(f.h1), h2: soundInputs(f.h2) }) : null; }
  function median(a) { var s = a.filter(isFinite).sort(function (x, y) { return x - y; }), n = s.length; return n ? (n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2) : NaN; }
  function averagesOf(s) { return s ? [s.aS, s.bA, s.bS, s.aA].map(function (a) { return recencyBlendMean(a.slice(0, LIVE_BASELINE.window), LIVE_BASELINE.lam); }) : null; }

  /* Design: A game saved with its inputs is replayed exactly. For an older game the inputs are put together from its saved
     lists: the four averages, the league average the saved numbers show, and the games against each other. Only the
     difference between two settings is taken from such a game, never its number. Every pick of a game gets
       replayable: a setting may be judged on it
       again: the number the formula gives for it, only for a game saved with its inputs
       madeBy: what this version gives more than the version that made the pick. */
  function completeGames(rows) {
    var level = {}, games = [];
    function at(lg, p) { return level[lg + "|" + p] || (level[lg + "|" + p] = { own: [], live: [], any: [] }); }
    rows.forEach(function (r) {
      var g = r.game;
      if (!g) return;
      if (!g.seen) { g.seen = 1; games.push(g); }
      if (PERIODS.indexOf(r.market) < 0) return;
      if (g.form) { if (g.form[r.market] && g.form[r.market].b > 0) at(r.league, r.market).own.push(g.form[r.market].b); return; }
      var v = averagesOf(g.series[r.market]);
      if (!v || !v.every(isFinite)) return;
      var sum = v[0] + v[1] + v[2] + v[3], P = r.baseProjection === null ? NaN : r.baseProjection - (r.liveShift || 0);
      at(r.league, r.market).any.push(sum / 4);
      if (r.capturedAtMs >= LIVE_FROM_MS && isFinite(P)) at(r.league, r.market).live.push((sum - P) / 2);
    });
    function base(lg, p) { var l = level[lg + "|" + p]; return !l ? NaN : l.own.length >= 5 ? median(l.own) : l.live.length >= 8 ? median(l.live) : l.any.length >= 5 ? median(l.any) : NaN; }
    games.forEach(function (g) {
      delete g.seen;
      if (g.form) { checkFormula(g); return; }
      if (!(g.capturedAtMs < OLD_UNTIL_MS || g.capturedAtMs >= LIVE_FROM_MS)) return;
      var form = { guess: true };
      PERIODS.forEach(function (p) {
        var s = g.series[p], v = averagesOf(s), b = base(g.league, p);
        if (!v || !v.every(isFinite) || !(b > 0)) return;
        var q = form[p] = { v: v, b: b, c: p === "ft" ? 30 : 15 }, m = Math.min(s.aH.length, s.bH.length, 10);
        if (m >= 3) q.h = [mean(s.aH.slice(0, m)), mean(s.bH.slice(0, m)), 0.35, 0.75 * m / (m + 5), p === "ft" ? 16 : 11, 0.12, 2.5];
      });
      /* a game without its inputs is older than formula 3 */
      if (form.ft) { g.form = form; g.formula = g.capturedAtMs < OLD_UNTIL_MS ? OLD_FORMULA : SECOND_FORMULA; }
    });
    rows.forEach(function (r) {
      var g = r.game, base0 = r.baseProjection, q = /^q([1-4])(_team_[ab])?$/.exec(r.market);
      r.replayable = false;
      /* a quarter without a line is worked out in another way than the simulated half */
      if (!g || !g.form || base0 === null || TOTAL_MARKETS.indexOf(r.market) < 0 || q && r.line === null) return;
      if (!g.form.guess) {
        var again = marketNumber(withShift(g.fitted, g.shift), g.form.s, r.market);
        if (!isFinite(again)) return;
        r.again = again;
        if (g.ownFormula) r.replayable = g.sameFormula && Math.abs(again - base0) <= SAME_POINTS;
        else { r.madeBy = again - base0; r.replayable = true; }
        return;
      }
      var of = q ? (q[1] < 3 ? "h1" : "h2") + (q[2] || "") : r.market, live = marketNumber(gameUnder(g, LIVE_BASELINE), null, of);
      if (!(live > 0)) return;
      var then = g.formula ? marketNumber(gameUnder(g, g.formula), null, of) : live;
      if (g.formula) r.madeBy = q ? base0 * (live / then - 1) : live - then;
      if (!q) r.guessMiss = base0 - (r.liveShift || 0) - marketNumber(withShift(gameUnder(g, g.formula || LIVE_BASELINE), g.shift), null, of);
      r.replayable = isFinite(r.madeBy || 0) && (q ? true : Math.abs(r.guessMiss) <= 0.08 * base0);
    });
    return rows;
  }
  /* The app calls these two in every run: the first keeps the inputs of the three periods, the second adds what proven
     settings changed (d), the six numbers before the simulation (n), the quarter shares (s) and the points per team the
     simulation added (k). The result is saved with the game. */
  function digits(v) { return fin(v) ? Number(v.toPrecision(7)) : null; }
  function formOfRun(ft, h1, h2) {
    function inputs(r) {
      var q = soundInputs(r && r.formula), p = q ? teamPoints(q) : null;
      return p && isFinite(p.a + p.b) ? { v: q.v.map(digits), b: digits(q.b), c: q.c, x: q.x && (q.x[0] || q.x[1]) ? q.x.map(digits) : undefined, h: q.h ? q.h.map(digits) : undefined, y: q.y && (q.y[0] || q.y[1]) ? q.y.map(digits) : undefined, i: q.i ? q.i.map(digits) : undefined } : null;
    }
    var f = inputs(ft);
    return f ? { v: FORMULA_ID, ft: f, h1: inputs(h1), h2: inputs(h2) } : null;
  }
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
