/* PART of index.html. Inside , piece 6 of 11. */

  function thresholdExperiment(rows, scopeLabel, opts) {
    opts = opts || {};
    var kind = opts.kind || "threshold", inc = num(opts.currentThreshold);
    var ex = exclusionTally(), types = {}, pop = [];
    rows.forEach(function (r) {
      if (!r.settled) return;
      var t = decisionType(r);
      types[t] = (types[t] || 0) + 1;
      if (!r.gateOk) { ex.add("hard_gate:" + (r.gateFailures[0] || "unknown"), r); return; }
      if (!(t === "PLAY" || t === "THRESHOLD" || t === "AUTO_PAUSE")) { ex.add("no_play_not_decided_by_threshold:" + t, r); return; }
      if (!r.decisionOk) { ex.add("buffer_provenance_unknown", r); return; }
      var d = decisionView(r);
      if (opts.relative) {
        if (!(d.thrRef > 0) || d.edge === null) { ex.add("no_threshold_reference", r); return; }
        d = Object.assign({}, d, { edge: d.edge / d.thrRef });
      }
      if (sideOutcome(d) === null) { ex.add("no_line_edge_or_final", d); return; }
      pop.push(d);
    });
    var nEvents = uniqEvents(pop);
    var res = { scope: scopeLabel, experiment: opts.experiment || "edge_threshold", events: nEvents, currentThreshold: inc, incumbentSource: opts.incumbentSource || "default", minWinRate: MIN_WIN_RATE, status: PROMOTION.INSUFFICIENT_EVIDENCE, reasons: [], exclusions: ex.out(), decisionTypes: types };
    if (inc === null) { res.reasons.push("no incumbent threshold is known for this scope, so no candidate can be compared with it"); return stampExperiment(res, kind, pop, incumbentKey(kind, { value: null }), null); }
    if (nEvents < TIERS.research) { res.reasons.push("needs >= " + TIERS.research + " gate-verified settled events with line, edge and final (has " + nEvents + ")"); return stampExperiment(res, kind, pop, incumbentKey(kind, { value: inc }), null); }
    var split = chronoSplit(pop, frozenOf(opts, kind, scopeLabel, incumbentKey(kind, { value: inc })));
    stampExperiment(res, kind, pop, incumbentKey(kind, { value: inc }), split);
    var minPlays = Math.max(25, Math.floor(split.train.length * 0.05)), GRID = (opts.grid || THRESHOLD_GRID).slice();
    if (GRID.indexOf(inc) < 0) GRID.push(inc);
    GRID.sort(function (a, b) { return a - b; });
    /* Design: the training choice and the validation test use the same measure, the total line score per available game */
    var available = split.train.length || 1;
    var trainCurve = GRID.map(function (t) { var s = policyStats(split.train, t); return { t: t, n: s.n, hitRate: round(s.hitRate, 4), score: round(s.score, 4), utility: s.total / available }; });
    res.trainCurve = trainCurve.map(function (c) { return { t: c.t, n: c.n, hitRate: c.hitRate, score: c.score, scorePerGame: round(c.utility, 4) }; });
    var incC = trainCurve.filter(function (c) { return c.t === inc; })[0];
    res.trainIncumbent = { t: inc, n: incC.n, hitRate: incC.hitRate, score: incC.score };
    var feasible = trainCurve.filter(function (c) { return c.t !== inc && c.n >= minPlays && isFinite(c.score); });
    var nTrainEv = uniqEvents(split.train), prior = null;
    if (opts.parentRows && opts.league && !opts.relative) prior = thresholdPrior(opts.parentRows, opts.league, split, inc, GRID);
    feasible.forEach(function (c) {
      c.gain = c.utility - incC.utility;
      var pr = prior && prior.used ? prior.gains[c.t] : null, k = pr ? poolingK(pr.n) : 0;
      c.parentGain = pr ? pr.g : null; c.shrunkGain = pr ? shrink(c.gain, nTrainEv, pr.g, k) : c.gain; c.localWeight = pr ? nTrainEv / (nTrainEv + k) : 1;
    });
    res.pooling = prior ? { used: prior.used, parentEvents: prior.events, parentLeagues: prior.leagues.length, excludedLeagues: prior.excludedLeagues, k: prior.k, reference: prior.reference, cutoffMs: split.boundaries.trainEndMs } : { used: false, reason: opts.league ? "no parent evidence" : "pooled scope" };
    var better = feasible.filter(function (c) { return c.shrunkGain > 1e-12; });
    if (!better.length) { res.status = PROMOTION.REJECTED; res.reasons.push(feasible.length ? "the incumbent threshold " + inc + " is best on the training games" + (prior && prior.used ? " (after partial pooling)" : "") + "; no candidate beat it" : "no threshold produced enough training plays"); return res; }
    better.sort(function (a, b) { return b.shrunkGain - a.shrunkGain || Math.abs(a.t - inc) - Math.abs(b.t - inc) || a.t - b.t; });
    var chosen = better[0].t;
    res.selection = { t: chosen, trainGain: round(better[0].gain, 5), parentGain: better[0].parentGain == null ? null : round(better[0].parentGain, 5), shrunkGain: round(better[0].shrunkGain, 5), localWeight: round(better[0].localWeight, 3) };
    function gains(part) { return perEvent(part, function (r) { return rowReturn(r, chosen) - rowReturn(r, inc); }); }
    var vd = gains(split.validation), fd = gains(split.forward);
    var vg = clusteredBootstrap(vd, { seed: scopeLabel + "|thr|gain|val|" + chosen }), fg = clusteredBootstrap(fd, { seed: scopeLabel + "|thr|gain|fwd|" + chosen });
    var pGain = pNotBetter(vd.map(function (x) { return -x; }));
    var v = policyStats(split.validation, chosen), f = policyStats(split.forward, chosen);
    res.chosenThreshold = chosen;
    res.validation = { n: v.n, hitRate: round(v.hitRate, 4), score: round(v.score, 4), gainPerEvent: round(vg.mean, 4), gainCI: [round(vg.lo, 4), round(vg.hi, 4)], gainEvents: vg.n, p: round(pGain, 6),
      candidate: policyMetrics(split.validation, chosen), incumbent: policyMetrics(split.validation, inc) };
    res.forward = { n: f.n, hitRate: round(f.hitRate, 4), score: round(f.score, 4), gainPerEvent: round(fg.mean, 4), gainCI: [round(fg.lo, 4), round(fg.hi, 4)],
      candidate: policyMetrics(split.forward, chosen), incumbent: policyMetrics(split.forward, inc) };
    res.test = { p: pGain, family: 1, searched: GRID.length };
    /* Design: a lower threshold adds plays, so the added ones must have earned money at their real prices, over the whole time and in both halves of it; how often they were right alone opens
       nothing. A higher one only removes plays, so beating the incumbent is enough. */
    var adds = chosen < inc, money = adds ? moneyProof(pop, chosen, inc) : null, belowMin = adds && !money.ok; if (money) res.money = money;
    if (v.n < 20) { res.status = vg.mean > 0 ? PROMOTION.PROMISING : PROMOTION.INSUFFICIENT_EVIDENCE; res.reasons.push("too few validation plays (" + v.n + ")" + (vg.mean > 0 ? "" : "; not ahead of the incumbent on them")); }
    else if (!(vg.mean > 0)) { res.status = PROMOTION.REJECTED; res.reasons.push("not better than the incumbent " + inc + " on the unseen validation games (score " + round(vg.mean, 4) + " per game)"); }
    else if (vg.mean < MIN_PRACTICAL[kind]) { res.status = PROMOTION.PROMISING; res.reasons.push("better than the incumbent by " + round(vg.mean, 4) + " score per game; the practical minimum is " + MIN_PRACTICAL[kind]); }
    else if (pGain > ALPHA) { res.status = PROMOTION.PROMISING; res.reasons.push("gain over the incumbent not yet significant (p=" + round(pGain, 4) + ")"); }
    else if (!(f.n >= 15 && fg.mean > 0)) { res.status = PROMOTION.PROMISING; res.reasons.push("forward period not yet confirming the gain over the incumbent"); }
    else if (belowMin) { res.status = PROMOTION.PROMISING; res.reasons.push("the plays a lower threshold adds must have earned money at real prices: " + money.n + " of " + money.need + " priced so far" + (money.n ? ", 100 on each brought back " + money.back + " +-" + money.se : "")); }
    else if (nEvents < TIERS.validation) { res.status = PROMOTION.PROMISING; res.reasons.push("passed every statistical test but the scope has " + nEvents + " gate-verified events; VALIDATED needs >= " + TIERS.validation); }
    else { res.status = PROMOTION.VALIDATED; res.reasons.push("beat the incumbent " + inc + " by " + round(vg.mean, 4) + " score per game on unseen validation games (p=" + round(pGain, 4) + "), won " + round(v.hitRate * 100, 1) + "% of " + v.n + " plays there, and held on the forward games"); }
    return res;
  }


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



  function categorizeReason(reason) {
    var s = String(reason || "");
    for (var i = 0; i < NO_PLAY_CATEGORIES.length; i++) if (NO_PLAY_CATEGORIES[i].re.test(s)) return NO_PLAY_CATEGORIES[i];
    return { id: "OTHER", learnable: false };
  }

  function noPlayLab(rows) {
    var cats = {};
    rows.forEach(function (r) {
      if (r.decision !== "NO PLAY" || !r.settled) return;
      var c = categorizeReason(r.reason);
      var s = cats[c.id] || (cats[c.id] = { category: c.id, learnable: c.learnable, n: 0, gradable: 0, wins: 0, losses: 0, pushes: 0 });
      s.n++;
      var o = sideOutcome(r);
      if (!o) return;
      s.gradable++;
      if (o === "WIN") s.wins++; else if (o === "LOSS") s.losses++; else s.pushes++;
    });
    return Object.keys(cats).sort().map(function (k) {
      var s = cats[k], n = s.wins + s.losses, ci = wilson(s.wins, n);
      var verdict = n < 30 ? "COLLECTING" : ci[1] < MIN_WIN_RATE ? "BLOCK_IS_PROTECTIVE" : ci[0] > MIN_WIN_RATE ? (s.learnable ? "BLOCK_MAY_BE_COSTING_WINS" : "HARD_GATE_KEPT_REGARDLESS") : "INCONCLUSIVE";
      return { category: s.category, learnable: s.learnable, blocked: s.n, gradable: s.gradable, counterfactualWins: s.wins, counterfactualLosses: s.losses, pushes: s.pushes, counterfactualHitRate: n ? round(s.wins / n, 4) : null, ci: [round(ci[0], 4), round(ci[1], 4)], verdict: verdict };
    });
  }



  function residualProfile(rows) {
    var res = rows.filter(function (r) { return r.observed && r.projection !== null && r.actual !== null && TOTAL_MARKETS.indexOf(r.market) >= 0; });
    var perEv = perEvent(res, function (r) { return r.actual - r.projection; });
    var bs = clusteredBootstrap(perEv, { seed: "bias|" + perEv.length });
    var all = res.map(function (r) { return r.actual - r.projection; });
    return { n: res.length, events: perEv.length, bias: round(bs.mean, 3), biasCI: [round(bs.lo, 3), round(bs.hi, 3)], residualSd: round(sd(all), 3), mae: round(mean(all.map(Math.abs)), 3) };
  }
