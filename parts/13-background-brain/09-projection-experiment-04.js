/* PART of index.html. Inside , piece 5 of 11. */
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
