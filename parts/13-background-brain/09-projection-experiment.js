/* PART of index.html. Inside , piece 5 of 11. */
  function projectionPrior(parentRows, localLeague, cutoffMs, localMeanActual, localScale, champion, grid, keep) {
    var pl = parentLeagues(parentRows, localLeague, cutoffMs, localMeanActual, keep);
    var lgs = Object.keys(pl.byLeague), acc = {}, events = 0;
    grid.forEach(function (c) { acc[cfgId(c)] = { s: 0, n: 0 }; });
    lgs.forEach(function (lg) {
      var rs = pl.byLeague[lg];
      var scale = mean(perEvent(rs, function (r) { return absErrCached(r, champion); }));
      if (!(scale > 0)) { pl.excluded[lg] = "no incumbent error scale"; delete pl.byLeague[lg]; return; }
      events += uniqEvents(rs.filter(function (r) { return isFinite(absErrCached(r, champion)); }));
      grid.forEach(function (c) {
        var d = perEvent(rs, function (r) { var a = absErrCached(r, c), b = absErrCached(r, champion); return isFinite(a) && isFinite(b) ? (a - b) / scale : NaN; });
        var x = acc[cfgId(c)]; d.forEach(function (v) { x.s += v; x.n++; });
      });
    });
    var deltas = {};
    Object.keys(acc).forEach(function (id) { var x = acc[id]; deltas[id] = x.n ? { d: x.s / x.n * localScale, n: x.n } : null; });
    return { deltas: deltas, events: events, leagues: Object.keys(pl.byLeague), excludedLeagues: pl.excluded, k: round(poolingK(events), 2) };
  }


  function uniqEvents(rows) { var o = {}; rows.forEach(function (r) { o[r.eventKey] = 1; }); return Object.keys(o).length; }
  function exclusionTally() {
    var m = {};
    return {
      add: function (reason, r) { (m[reason] || (m[reason] = {}))[r.eventKey] = 1; },
      out: function () { var o = {}; Object.keys(m).sort().forEach(function (k) { o[k] = Object.keys(m[k]).length; }); return o; }
    };
  }
  function fingerprintOf(v) { return "fp" + hash32(typeof v === "string" ? v : JSON.stringify(v)).toString(16); }
  function dataFingerprint(rows) {
    return fingerprintOf(rows.map(function (r) { return r.eventKey + ":" + r.market + ":" + (r.actual === null ? "" : r.actual) + ":" + JSON.stringify([r.line, r.edge, r.side, r.projection, r.baseProjection, r.decision, r.gateOk === true]); }).sort().join("|"));
  }
  var ACCEPTANCE = {
    projection: "candidate != incumbent; selected on TRAIN only; VALIDATION: paired per-game absolute-error difference vs the incumbent, 95% clustered-bootstrap CI below 0, mean gain >= " + 0.10 + " pts, Holm across the shortlist, then Holm across every scope tested this run and alpha spending across repeated looks; FORWARD: mean difference below 0 on >= 20 later games; >= 120 verified events to be VALIDATED, >= 120 to start a live canary",
    advanced: "same as projection, for the advanced-stats blend weight (incumbent = live weight, 0 when none)",
    threshold: "PLAY, threshold-blocked and auto-paused picks only; candidate must beat incumbent on validation and forward settled line outcomes (win +(1-m)/m with m=0.55, loss -1, push 0); chronological splits and multiple-testing controls remain active",
    thrmult: "same as threshold, on the edge in multiples of each league's own threshold (incumbent = live multiplier, 1 when none)"
  };
  function stampExperiment(res, kind, used, incumbent, split) {
    res.kind = kind;
    res.engine = VERSION;
    res.hypothesisId = hypothesisOf(kind, res.scope, incumbent);
    res.incumbentFingerprint = fingerprintOf(incumbent);
    res.dataFingerprint = dataFingerprint(used);
    res.cutoff = split ? { trainEndMs: split.boundaries.trainEndMs, validationEndMs: split.boundaries.validationEndMs, lastEventMs: used.reduce(function (a, r) { return Math.max(a, r.eventMs || 0); }, 0) } : null;
    res.counts = split ? { train: uniqEvents(split.train), validation: uniqEvents(split.validation), forward: uniqEvents(split.forward), rows: used.length } : { rows: used.length };
    res.acceptanceCriteria = kind;
    res.experimentId = kind + ":" + res.scope + ":" + res.dataFingerprint + ":" + res.incumbentFingerprint;
    return res;
  }

  function frozenOf(opts, kind, scope, incumbent) { var t = opts && opts.tests && opts.tests[hypothesisOf(kind, scope, incumbent)]; return t && t.split || null; }
  function hypothesisOf(kind, scope, incumbent) { return kind + ":" + scope + ":" + fingerprintOf(incumbent); }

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


  function rowWin(r) { return r.result === "WIN" ? 1 : r.result === "LOSS" ? 0 : null; }

  function sideOutcome(r) {
    if (r.line === null || r.actual === null || r.edge === null || r.edge === 0) return null;
    if (r.market === "handicap") { var both = r.actual + r.line; return Math.abs(both) < 1e-9 ? "PUSH" : (r.edge > 0) === (both > 0) ? "WIN" : "LOSS"; }
    if (TOTAL_MARKETS.indexOf(r.market) < 0) return null;
    if (r.actual === r.line) return "PUSH";
    var over = r.edge > 0;
    return (over === (r.actual > r.line)) ? "WIN" : "LOSS";
  }

  var THRESHOLD_GRID = [0,0.5,1,1.5,2,2.5,3,3.5,4,4.5,5,5.5,6,6.5,7,7.5,8,9,10,12];
  /* Design (owner's yes of 31 December 2026 to the plan, decision 8): a play with a real price counts by its money: a win earns the price less the stake, a loss costs the stake, a push nothing. So 55% at 1.70
     is a loss and 35% at 3.20 is a gain. A play without a saved price counts as before: a win (1 - m) / m, a loss -1, where m is the minimum win rate. A market is opened only by moneyProof below: real prices alone. */
  var MIN_WIN_RATE = 0.55;
  var WIN_SCORE = (1 - MIN_WIN_RATE) / MIN_WIN_RATE;
  /* the price of the side that is judged, or null: a moved line has another price, and a price of the other side says nothing */
  function paidOf(r) { var o = Number(r && r.paid), s = String(r && r.side || "").toUpperCase(), up = s === "OVER" || s === "TEAM_A" || s === "A", down = s === "UNDER" || s === "TEAM_B" || s === "B"; return o > 1 && o < 100 && r.bufferedLine === undefined && (up && r.edge > 0 || down && r.edge < 0) ? o : null; }
  function lineScore(o, paid) { return o === "WIN" ? paid > 1 ? paid - 1 : WIN_SCORE : o === "LOSS" ? -1 : 0; }
  /* what the plays from an edge of t up to an edge of below brought back at their real prices. Games count together, both halves of the time must stand above the stake */
  var MONEY_NEED = 1146;
  function moneyProof(rows, t, below) {
    var by = {}, list = []; rows.forEach(function (r) { var e = Math.abs(r.edge), o = sideOutcome(r), paid = paidOf(r); if (!(e >= t && e < below) || !o || paid === null) return; var g = by[r.eventKey]; if (!g) { g = by[r.eventKey] = { t: r.eventMs, s: 0, n: 0 }; list.push(g); } g.s += o === "PUSH" ? 1 : o === "WIN" ? paid : 0; g.n++; });
    var sum = function (l) { var n = 0, s = 0; l.forEach(function (g) { n += g.n; s += g.s; }); return { n: n, back: n ? s / n : NaN }; }, all = sum(list), v = 0; list.forEach(function (g) { v += Math.pow(g.s - all.back * g.n, 2); });
    var se = all.n ? Math.sqrt(v) / all.n : NaN; list.sort(function (a, b) { return a.t - b.t; }); var h = list.length >> 1, one = sum(list.slice(0, h)), two = sum(list.slice(h));
    return { n: all.n, need: MONEY_NEED, back: round(100 * all.back, 1), se: round(100 * se, 1), halves: [round(100 * one.back, 1), round(100 * two.back, 1)], ok: all.n >= MONEY_NEED && all.back - 1.645 * se > 1 && one.back > 1 && two.back > 1 };
  }

  function policyStats(rows, t) {
    var w = 0, l = 0, p = 0, total = 0, perEv = {};
    rows.forEach(function (r) {
      if (Math.abs(r.edge) < t) return;
      var o = sideOutcome(r);
      if (!o) return;
      if (o === "PUSH") { p++; return; }
      if (o === "WIN") w++; else l++;
      var ret = lineScore(o, paidOf(r)), e = perEv[r.eventKey] || (perEv[r.eventKey] = { s: 0, n: 0 });
      total += ret; e.s += ret; e.n++;
    });
    var n = w + l;
    return { t: t, n: n, wins: w, losses: l, pushes: p, hitRate: n ? w / n : NaN, total: total, score: n ? total / n : NaN, perEventReturns: Object.keys(perEv).sort().map(function (k) { return perEv[k].s / perEv[k].n; }) };
  }

  var GATECLASS_TYPE = { PLAY: "PLAY", THRESHOLD_BLOCK: "THRESHOLD", AUTO_PAUSE: "AUTO_PAUSE", GRADE_BLOCK: "GRADE", MARGIN_BLOCK: "MARGIN", FORM_H2H_BLOCK: "FORM_H2H", SAFETY_OR_DATA_BLOCK: "DATA_INVALID", INPUT_OR_SIDE_MISSING: "MISSING_INPUT", OTHER_NO_PLAY: "OTHER" };
  var CATEGORY_TYPE = { MEETINGS_FORM: "FORM_H2H", AUTO_PAUSE: "AUTO_PAUSE", THRESHOLD: "THRESHOLD", GRADE: "GRADE", DATA_QUALITY: "DATA_INVALID", SETTLEMENT: "DATA_INVALID", MARKET_INTEGRITY: "DATA_INVALID", IDENTITY: "IDENTITY_INVALID", LINE_MISSING: "MISSING_INPUT", DISABLED_SCOPE: "LEAGUE_INELIGIBLE", BRAIN_VETO: "OTHER_SAFETY", VOLATILITY: "OTHER_SAFETY", INJURY: "OTHER_SAFETY" };
  function decisionType(r) {
    if (!r.gateOk) return r.quality === STATUS.QUARANTINED || r.quality === STATUS.UNREPAIRABLE ? "DATA_INVALID" : "IDENTITY_INVALID";
    if (r.leagueAllowed === false) return "LEAGUE_INELIGIBLE";
    if (r.gateClass && Object.prototype.hasOwnProperty.call(GATECLASS_TYPE, r.gateClass)) return GATECLASS_TYPE[r.gateClass];
    if (r.decision !== "NO PLAY") return "PLAY";
    return CATEGORY_TYPE[categorizeReason(r.reason).id] || "OTHER";
  }
  function thresholdEligible(r) { var t = decisionType(r); return t === "PLAY" || t === "THRESHOLD" || t === "AUTO_PAUSE"; }
  /* Design: a pick moved to a safer ladder line is judged on the main line it was decided on; the moved line is a
     separate, fixed policy. */
  function decisionView(r) {
    if (!r.buffer) return r;
    var b = r.buffer;
    return Object.assign({}, r, { line: b.mainLine, edge: b.mainEdge, bufferedLine: r.line });
  }
  function policyMetrics(rows, t) {
    var w = 0, l = 0, p = 0, total = 0, peak = 0, run = 0, dd = 0, byLeague = Object.create(null), byMonth = Object.create(null), act = { n: 0, wins: 0, losses: 0 }, cf = { n: 0, wins: 0, losses: 0, autoPaused: 0 };
    rows.slice().sort(function (a, b) { return a.eventMs - b.eventMs || (a.key < b.key ? -1 : 1); }).forEach(function (r) {
      if (!(Math.abs(r.edge) >= t)) return;
      var o = sideOutcome(r);
      if (!o) return;
      if (o === "PUSH") { p++; return; }
      var win = o === "WIN", ret = lineScore(o, paidOf(r)), side = win ? "wins" : "losses";
      var lg = byLeague[r.league] || (byLeague[r.league] = { plays: 0, wins: 0, losses: 0 });
      var mo = new Date(r.eventMs).toISOString().slice(0, 7), mm = byMonth[mo] || (byMonth[mo] = { plays: 0, wins: 0, losses: 0 });
      if (win) w++; else l++;
      lg.plays++; lg[side]++; mm.plays++; mm[side]++;
      /* Design: a pick that was really played is kept apart from one that was not (threshold NO PLAY, auto-paused pick) */
      var dt = decisionType(r), part = dt === "PLAY" ? act : cf;
      part.n++; part[side]++;
      if (dt === "AUTO_PAUSE") cf.autoPaused++;
      total += ret; run += ret; peak = Math.max(peak, run); dd = Math.max(dd, peak - run);
    });
    var n = w + l, ci = wilson(w, n);
    return { threshold: t, plays: n, wins: w, losses: l, pushes: p, winRate: n ? round(w / n, 4) : null, winRateCI: [round(ci[0], 4), round(ci[1], 4)], minWinRate: MIN_WIN_RATE, score: round(total, 2), scorePerPlay: n ? round(total / n, 4) : null, maxDrawdown: round(dd, 2), byLeague: byLeague, byMonth: byMonth,
      basis: "line results only: recorded plays plus counterfactual (unplayed) opportunities, scored against a minimum win rate of " + round(MIN_WIN_RATE * 100, 1) + "%",
      recordedPlays: act, counterfactualOpportunities: cf };
  }

  /* Design: a league with few games borrows from other leagues, measured in multiples of each league's own threshold. */
  function thresholdPrior(parentRows, league, split, inc, grid) {
    var refs = split.train.map(function (r) { return r.thrRef > 0 ? r.thrRef : r.baseThreshold > 0 ? r.baseThreshold : null; }).filter(function (v) { return v > 0; }).sort(function (a, b) { return a - b; });
    if (!refs.length) return { used: false, events: 0, leagues: [], excludedLeagues: {}, k: 0, reference: null, gains: {} };
    var R = refs[refs.length >> 1], cutoff = split.boundaries.trainEndMs;
    var localMeanActual = mean(split.train.map(function (r) { return r.actual; }).filter(function (v) { return v !== null && isFinite(v); }));
    var pl = parentLeagues(parentRows, league, cutoff, localMeanActual, function (r) { return r.settled && r.gateOk && r.decisionOk && thresholdEligible(r); });
    var pop = [];
    Object.keys(pl.byLeague).forEach(function (lg) { pop = pop.concat(thresholdPopulation(pl.byLeague[lg], true)); });
    var events = uniqEvents(pop), gains = {};
    grid.forEach(function (t) {
      var d = perEvent(pop, function (r) { return rowReturn(r, t / R) - rowReturn(r, inc / R); });
      gains[t] = d.length ? { g: mean(d), n: d.length } : null;
    });
    return { used: events >= POOLING.minParentEvents, events: events, leagues: Object.keys(pl.byLeague), excludedLeagues: pl.excluded, k: round(poolingK(events), 2), reference: R, gains: gains };
  }
