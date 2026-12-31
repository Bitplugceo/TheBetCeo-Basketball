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

