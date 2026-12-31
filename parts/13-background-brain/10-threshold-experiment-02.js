/* PART of index.html. Inside , piece 6 of 11. */

  var SLIM_VERSION = 5;

  /* Design: Advanced stats are tested as a blend with the live projection and used only when they beat it on unseen games. */
  var ADV_GRID = [0.25, 0.5, 0.75, 1];
  var ADV_MARKETS = ["ft", "team_a", "team_b", "h1", "h1_team_a", "h1_team_b"];
  function advReplay(r, w) {
    if (r.projection === null || r.advProjection === null || r.advBase === null) return NaN;
    var p0 = r.projection - (r.advCorrection || 0);
    return p0 + w * (r.advProjection - r.advBase);
  }
  function advancedExperiment(rows, scopeLabel, opts) {
    opts = opts || {};
    var cur = isFinite(Number(opts.currentW)) ? Number(opts.currentW) : 0;
    var ex = exclusionTally();
    var usable = rows.filter(function (r) {
      if (!(r.observed && r.actual !== null && ADV_MARKETS.indexOf(r.market) >= 0)) return false;
      if (!r.gateOk) { ex.add("hard_gate:" + (r.gateFailures[0] || "unknown"), r); return false; }
      if (!(r.advProjection !== null && r.advBase !== null && r.projection !== null)) { ex.add("no_advanced_projection", r); return false; }
      return true;
    });
    var nEvents = uniqEvents(usable);
    var result = { scope: scopeLabel, experiment: "advanced_blend", events: nEvents, rows: usable.length, currentW: cur, incumbentSource: opts.currentW ? "champion" : "default", status: PROMOTION.INSUFFICIENT_EVIDENCE, reasons: [], exclusions: ex.out() };
    if (nEvents < TIERS.research) { result.reasons.push("needs >= " + TIERS.research + " gate-verified settled games with an advanced projection (has " + nEvents + ")"); return stampExperiment(result, "advanced", usable, incumbentKey("advanced", { value: cur }), null); }
    var split = chronoSplit(usable, frozenOf(opts, "advanced", scopeLabel, incumbentKey("advanced", { value: cur })));
    stampExperiment(result, "advanced", usable, incumbentKey("advanced", { value: cur }), split);
    function err(r, w) { var p = advReplay(r, w); return isFinite(p) ? Math.abs(p - r.actual) : NaN; }
    function diffs(part, w) { return perEvent(part, function (r) { var a = err(r, w), b = err(r, cur); return isFinite(a) && isFinite(b) ? a - b : NaN; }); }
    result.trainBaselineMae = round(mean(perEvent(split.train, function (r) { return err(r, cur); })), 3);
    result.trainAdvancedMae = round(mean(perEvent(split.train, function (r) { return err(r, 1); })), 3);
    var scored = ADV_GRID.filter(function (w) { return w !== cur; }).map(function (w) { var d = diffs(split.train, w); return { w: w, id: "adv_w" + w, trainN: d.length, trainDelta: mean(d) }; })
      .filter(function (x) { return x.trainN >= 30 && isFinite(x.trainDelta) && x.trainDelta < 0; })
      .sort(function (a, b) { return a.trainDelta - b.trainDelta || a.w - b.w; });
    var shortlist = scored.slice(0, 3);
    result.searched = ADV_GRID.length;
    if (!shortlist.length) { result.status = PROMOTION.REJECTED; result.reasons.push("no blend weight beat the incumbent weight " + cur + " on the training games"); return result; }
    var valTests = shortlist.map(function (x) {
      var d = diffs(split.validation, x.w), bs = clusteredBootstrap(d, { seed: scopeLabel + "|adv|val|" + x.id });
      return { id: x.id, w: x.w, trainDelta: round(x.trainDelta, 3), valN: bs.n, valDelta: round(bs.mean, 3), valCI: [round(bs.lo, 3), round(bs.hi, 3)], p: pNotBetter(d) };
    });
    var adj = holm(valTests.map(function (x) { return x.p; }));
    valTests.forEach(function (x, i) { x.p = round(x.p, 6); x.pHolm = round(adj[i], 6); });
    result.validation = valTests;
    result.test = { p: Math.min.apply(null, valTests.map(function (x) { return x.pHolm; })), family: valTests.length, searched: ADV_GRID.length };
    var best = valTests.filter(function (t) { return t.valN >= 20 && t.valDelta < 0 && t.valCI[1] < 0; }).sort(function (a, b) { return a.pHolm - b.pHolm || a.valDelta - b.valDelta; })[0];
    if (!best) { result.status = PROMOTION.REJECTED; result.reasons.push("the training improvement over the incumbent did not hold on the unseen validation games"); return result; }
    var fd = diffs(split.forward, best.w), fb = clusteredBootstrap(fd, { seed: scopeLabel + "|adv|fwd|" + best.id });
    result.candidate = best.id; result.chosenW = best.w; result.test.p = best.pHolm;
    result.forward = { n: fb.n, delta: round(fb.mean, 3), ci: [round(fb.lo, 3), round(fb.hi, 3)] };
    if (-best.valDelta < MIN_PRACTICAL.advanced) { result.status = PROMOTION.PROMISING; result.reasons.push("better than the incumbent by " + Math.abs(best.valDelta) + " pts per game; the practical minimum is " + MIN_PRACTICAL.advanced); }
    else if (best.pHolm > ALPHA) { result.status = PROMOTION.PROMISING; result.reasons.push("validation improvement not yet significant after Holm correction (p=" + round(best.pHolm, 4) + ")"); }
    else if (!(fb.n >= 20 && fb.mean < 0)) { result.status = PROMOTION.PROMISING; result.reasons.push("forward period not yet confirming (n=" + fb.n + ")"); }
    else if (nEvents < TIERS.validation) { result.status = PROMOTION.PROMISING; result.reasons.push("passed every test but has " + nEvents + " gate-verified games; VALIDATED needs >= " + TIERS.validation); }
    else { result.status = PROMOTION.VALIDATED; result.reasons.push("blend weight " + best.w + " beat the incumbent weight " + cur + " on training games, survived validation after Holm correction and held on the forward period"); }
    return result;
  }

  var MULT_GRID = [0.6, 0.7, 0.8, 0.9, 1, 1.1, 1.2, 1.3, 1.4, 1.5, 1.75, 2, 2.5];
  function thresholdMultExperiment(rows, scopeLabel, opts) {
    opts = opts || {};
    return thresholdExperiment(rows, scopeLabel, { currentThreshold: opts.currentMultiplier == null ? 1 : opts.currentMultiplier, incumbentSource: opts.incumbentSource, tests: opts.tests, grid: MULT_GRID, experiment: "edge_threshold_mult", kind: "thrmult", relative: true });
  }


  function calibrationLab(rows) {
    var plays = rows.filter(function (r) { return r.settled && r.decision !== "NO PLAY" && r.winProbability !== null && r.winProbability >= 0 && r.winProbability <= 1 && rowWin(r) !== null; });
    var res = { n: plays.length, brier: null, logLoss: null, ece: null, bins: [], grades: [] };
    if (!plays.length) return res;
    var b = 0, ll = 0;
    var bins = [];
    for (var i = 0; i < 10; i++) bins.push({ lo: i / 10, hi: (i + 1) / 10, n: 0, sumP: 0, wins: 0 });
    plays.forEach(function (r) {
      var dec = 1 - (r.pushProbability || 0), q = dec > 0 ? Math.min(1, r.winProbability / dec) : r.winProbability, p = clamp(q, 1e-6, 1 - 1e-6), y = rowWin(r);
      b += (p - y) * (p - y);
      ll += -(y * Math.log(p) + (1 - y) * Math.log(1 - p));
      var k = Math.min(9, Math.floor(q * 10));
      bins[k].n++; bins[k].sumP += q; bins[k].wins += y;
    });
    var ece = 0;
    res.bins = bins.filter(function (x) { return x.n; }).map(function (x) {
      var avgP = x.sumP / x.n, rate = x.wins / x.n, ci = wilson(x.wins, x.n);
      ece += (x.n / plays.length) * Math.abs(avgP - rate);
      return { range: [x.lo, x.hi], n: x.n, predicted: round(avgP, 4), observed: round(rate, 4), ci: [round(ci[0], 4), round(ci[1], 4)] };
    });
    res.brier = round(b / plays.length, 5);
    res.logLoss = round(ll / plays.length, 5);
    res.ece = round(ece, 4);
    var byGrade = {};
    plays.forEach(function (r) { /* the same picks as in the numbers above */
      var g = byGrade[r.confidence] || (byGrade[r.confidence] = { w: 0, n: 0 });
      g.n++; g.w += rowWin(r);
    });
    res.grades = Object.keys(byGrade).sort().map(function (k) {
      var g = byGrade[k], ci = wilson(g.w, g.n);
      return { grade: k, n: g.n, hitRate: round(g.w / g.n, 4), ci: [round(ci[0], 4), round(ci[1], 4)] };
    });
    return res;
  }


