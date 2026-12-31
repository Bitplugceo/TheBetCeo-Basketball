/* PART of index.html. Inside , piece 5 of 11. */
  function projectionExperiment(rows, scopeLabel, opts) {
    opts = opts || {};
    var champion = opts.baseline || LIVE_BASELINE;
    var ex = exclusionTally();
    var usable = rows.filter(function (r) {
      if (!(r.observed && TOTAL_MARKETS.indexOf(r.market) >= 0)) return false;
      if (!r.gateOk) { ex.add("hard_gate:" + (r.gateFailures[0] || "unknown"), r); return false; }
      if (!(r.series && r.seriesDepth >= 5 && r.baseProjection !== null)) { ex.add("no_captured_input_series", r); return false; }
      if (!r.replayable) { ex.add("formula_does_not_give_its_number", r); return false; }
      if (!windowOk(r, champion)) { ex.add("form_window_not_full", r); return false; }
      return true;
    });
    var nEvents = uniqEvents(usable);
    var result = { scope: scopeLabel, experiment: "projection_blend", events: nEvents, rows: usable.length, baseline: cfgId(champion), incumbentSource: opts.baseline ? "champion" : "default", status: PROMOTION.INSUFFICIENT_EVIDENCE, reasons: [], exclusions: ex.out() };
    if (nEvents < TIERS.research) { result.reasons.push("needs >= " + TIERS.research + " gate-verified settled events with captured inputs (has " + nEvents + ")"); return stampExperiment(result, "projection", usable, incumbentKey("projection", { cfg: champion }), null); }
    var split = chronoSplit(usable, frozenOf(opts, "projection", scopeLabel, incumbentKey("projection", { cfg: champion })));
    var grid = (opts.grid || candidateGrid()).filter(function (c) { return !sameCfg(c, champion); });
    var needs5 = split.train.filter(function (r) { return r.seriesDepth >= 5; }).length;
    function absErr(r, c) { return absErrCached(r, c); }
    function pairedDiffs(part, c) {
      return perEvent(part, function (r) {
        var e1 = absErr(r, c), e0 = absErr(r, champion);
        return isFinite(e1) && isFinite(e0) ? e1 - e0 : NaN;
      });
    }
    var baseTrainMae = mean(perEvent(split.train, function (r) { return absErr(r, champion); }));
    var prior = null;
    if (opts.parentRows && opts.league) {
      var localMeanActual = mean(split.train.map(function (r) { return r.actual; }));
      prior = projectionPrior(opts.parentRows, opts.league, split.boundaries.trainEndMs, localMeanActual, baseTrainMae, champion, grid, function (r) {
        return r.observed && r.replayable && r.gateOk && r.series && r.seriesDepth >= 5;
      });
      if (!(prior.events >= POOLING.minParentEvents)) prior = Object.assign(prior, { used: false });
      else prior.used = true;
    }
    var minTrain = Math.max(30, Math.floor(TIERS.research * 0.6 * 0.5));
    var scored = grid.map(function (c) {
      var d = pairedDiffs(split.train, c), local = mean(d), id = cfgId(c), pr = prior && prior.used ? prior.deltas[id] : null;
      var k = pr ? poolingK(pr.n) : 0, sh = pr && isFinite(local) ? shrink(local, d.length, pr.d, k) : local;
      return { cfg: c, id: id, trainN: d.length, trainDelta: local, parentDelta: pr ? pr.d : null, parentN: pr ? pr.n : 0, shrunkDelta: sh, localWeight: pr ? d.length / (d.length + k) : 1 };
    }).filter(function (s) { return s.trainN >= minTrain && isFinite(s.shrunkDelta) && s.shrunkDelta < 0; });
    scored.sort(function (a, b) { return a.shrunkDelta - b.shrunkDelta || (a.id < b.id ? -1 : 1); });
    var shortlist = scored.slice(0, 3);
    result.searched = grid.length;
    result.trainBaselineMae = round(baseTrainMae, 3);
    result.window5CoverageTrainRows = needs5;
    result.windowEvidence = { last5Events: uniqEvents(usable.filter(function (r) { return r.seriesDepth >= 5; })), last5OnlyEvents: uniqEvents(usable.filter(function (r) { return r.seriesDepth === 5; })) };
    result.pooling = prior ? { used: prior.used, parentEvents: prior.events, parentLeagues: prior.leagues.length, excludedLeagues: prior.excludedLeagues, k: prior.k, cutoffMs: split.boundaries.trainEndMs } : { used: false, reason: opts.league ? "no parent evidence" : "pooled scope" };
    stampExperiment(result, "projection", usable, incumbentKey("projection", { cfg: champion }), split);
    if (!shortlist.length) { result.status = PROMOTION.REJECTED; result.reasons.push("no candidate beat the incumbent " + cfgId(champion) + " on the training games" + (prior && prior.used ? " (after partial pooling)" : "")); return result; }
    var valTests = shortlist.map(function (s) {
      var d = pairedDiffs(split.validation, s.cfg);
      var bs = clusteredBootstrap(d, { seed: scopeLabel + "|val|" + s.id });
      return { id: s.id, cfg: s.cfg, trainDelta: round(s.trainDelta, 3), parentDelta: s.parentDelta == null ? null : round(s.parentDelta, 3), shrunkDelta: round(s.shrunkDelta, 3), localWeight: round(s.localWeight, 3), valN: bs.n, valDelta: round(bs.mean, 3), valCI: [round(bs.lo, 3), round(bs.hi, 3)], p: pNotBetter(d) };
    });
    var family = valTests.length;
    var adj = holm(valTests.map(function (x) { return x.p; }));
    valTests.forEach(function (x, i) { x.p = round(x.p, 6); x.pHolm = round(adj[i], 6); });
    result.validation = valTests;
    result.test = { p: Math.min.apply(null, valTests.map(function (x) { return x.pHolm; })), family: family, searched: grid.length };
    var best = valTests.filter(function (t) { return t.valN >= 20 && t.valDelta < 0 && t.valCI[1] < 0; }).sort(function (a, b) { return a.pHolm - b.pHolm || a.valDelta - b.valDelta; })[0];
    if (!best) { result.status = PROMOTION.REJECTED; result.reasons.push("the best training candidates were not better than the incumbent on the unseen validation games"); return result; }
    var fd = pairedDiffs(split.forward, best.cfg);
    var fb = clusteredBootstrap(fd, { seed: scopeLabel + "|fwd|" + best.id });
    result.candidate = best.id;
    result.candidateCfg = best.cfg;
    result.test.p = best.pHolm;
    result.forward = { n: fb.n, delta: round(fb.mean, 3), ci: [round(fb.lo, 3), round(fb.hi, 3)] };
    if (-best.valDelta < MIN_PRACTICAL.projection) {
      result.status = PROMOTION.PROMISING;
      result.reasons.push("better than the incumbent, but by " + Math.abs(best.valDelta) + " pts per game; the practical minimum is " + MIN_PRACTICAL.projection);
    } else if (best.pHolm > ALPHA) {
      result.status = PROMOTION.PROMISING;
      result.reasons.push("validation improvement not yet significant after multiple-testing correction (Holm p=" + round(best.pHolm, 4) + ", shortlist " + family + " of " + grid.length + " searched)");
    } else if (!(fb.n >= 20 && fb.mean < 0)) {
      result.status = PROMOTION.PROMISING;
      result.reasons.push("forward period not yet confirming (n=" + fb.n + ")");
    } else if (nEvents < TIERS.validation) {
      result.status = PROMOTION.PROMISING;
      result.reasons.push("passed every statistical test but the scope has " + nEvents + " gate-verified events; VALIDATED needs >= " + TIERS.validation);
    } else {
      result.status = PROMOTION.VALIDATED;
      result.reasons.push("beat the incumbent " + cfgId(champion) + " on training, on the unseen validation games by " + Math.abs(best.valDelta) + " pts per game (Holm-corrected) and held on the forward games");
    }
    return result;
  }

