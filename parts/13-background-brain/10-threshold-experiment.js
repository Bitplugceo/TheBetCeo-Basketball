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

