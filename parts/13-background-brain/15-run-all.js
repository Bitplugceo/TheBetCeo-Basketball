/* PART of index.html. Inside , piece 11 of 11. */

  function runAll(batches, opts) {
    opts = opts || {};
    var t0 = Date.now();
    var nowMs = isMs(opts.nowMs) ? opts.nowMs : Date.now();
    var rows = flatten(batches);
    var coverage = coverageMatrix(rows);
    var parity = replayParity(rows);
    var experiments = [];
    var byLeagueMarket = groupBy(rows, function (r) { return r.league + "|" + r.market; });
    var byMarket = groupBy(rows, function (r) { return "*|" + r.market; });
    var thresholdOf = typeof opts.currentThreshold === "function" ? opts.currentThreshold
      : opts.currentThreshold && typeof opts.currentThreshold === "object" ? function (lg, mk) { var v = num(opts.currentThreshold[lg + "|" + mk]); return v; }
      : function () { return null; };
    var prevReg = opts.promotions && opts.promotions.entries ? migrateRegistry(opts.promotions, nowMs) : null;
    function inc(kind, scope) { return incumbentOf(prevReg, kind, scope); }
    /* the limit a league really plays with today: a factor proven for all leagues is on it */
    function liveThreshold(lg, mk) { var t = thresholdOf(lg, mk), m = inc("thrmult", "ALL|" + mk); return t > 0 && m.source === "champion" ? Math.round(t * m.setting.value * 100) / 100 : t; }
    var seen = prevReg && prevReg.tests || null;
    Object.keys(byMarket).sort().forEach(function (k) {
      var mk = k.split("|")[1];
      if (TOTAL_MARKETS.indexOf(mk) < 0) return;
      var i = inc("projection", "ALL|" + mk);
      experiments.push(projectionExperiment(byMarket[k], "ALL|" + mk, { baseline: i.source === "default" ? null : i.setting.cfg, tests: seen }));
    });
    rows.forEach(function (r) { var t = r.baseThreshold > 0 ? r.baseThreshold : num(thresholdOf(r.league, r.market)); r.thrRef = t > 0 ? t : null; });
    Object.keys(byMarket).sort().forEach(function (k) {
      var mk = k.split("|")[1];
      if (TOTAL_MARKETS.indexOf(mk) < 0 && mk !== "handicap") return;
      var i = inc("thrmult", "ALL|" + mk);
      experiments.push(thresholdMultExperiment(byMarket[k], "ALL|" + mk, { currentMultiplier: i.setting.value, incumbentSource: i.source, tests: seen }));
    });
    Object.keys(byLeagueMarket).sort().forEach(function (k) {
      var parts = k.split("|"), lg = parts[0], mk = parts[1];
      if (TOTAL_MARKETS.indexOf(mk) < 0 && mk !== "handicap") return;
      var ip = inc("projection", lg + "|" + mk);
      if (mk !== "handicap") experiments.push(projectionExperiment(byLeagueMarket[k], lg + "|" + mk, { baseline: ip.source === "default" ? null : ip.setting.cfg, tests: seen, league: lg, parentRows: opts.pooling === false ? null : byMarket["*|" + mk] }));
      var it = inc("threshold", lg + "|" + mk);
      experiments.push(thresholdExperiment(byLeagueMarket[k], lg + "|" + mk, { currentThreshold: it.source === "default" ? liveThreshold(lg, mk) : it.setting.value, incumbentSource: it.source, tests: seen, league: lg, parentRows: opts.pooling === false ? null : byMarket["*|" + mk] }));
    });
    ADV_MARKETS.forEach(function (mk) {
      var mr = byMarket["*|" + mk];
      if (!mr) return;
      var ia = inc("advanced", "ALL|" + mk);
      experiments.push(advancedExperiment(mr, "ALL|" + mk, { currentW: ia.setting.value, tests: seen }));
    });
    if (opts.past) experiments.forEach(function (ex) { if (ex.experiment === "projection_blend" && ex.candidateCfg) ex.past = pastVerdict(opts.past, ex.scope, cfgId(ex.candidateCfg), ex.baseline); });
    var tests = controlRepeatedTesting(experiments, prevReg && prevReg.tests, nowMs);
    var residuals = {};
    Object.keys(byLeagueMarket).sort().forEach(function (k) {
      var p = residualProfile(byLeagueMarket[k]);
      if (p.n) residuals[k] = p;
    });
    var promo = opts.advancePromotions === false ? null : advancePromotions(prevReg, experiments, rows, { nowMs: nowMs, tests: tests, past: opts.past });
    var honest = honestReport(rows, prevReg && prevReg.honest, nowMs), honestChange = honest.changed;
    linkRates(rows, opts.rated);
    var centre = centreReport(rows, prevReg && prevReg.centre, nowMs);
    var exam = examReport(rows, honest.judged, prevReg && prevReg.exam, nowMs);
    delete honest.changed; delete honest.judged;
    if (promo) {
      promo.registry.honest = { v: honest.v, state: honest.state, sinceMs: honest.sinceMs, liveSinceMs: honest.liveSinceMs, needs: honest.needs, test: honest.test, params: honest.params, history: honest.history };
      promo.registry.centre = { v: centre.v, sinceMs: centre.sinceMs, hold: centre.hold, params: centre.params };
      promo.registry.exam = { v: exam.v, atMs: exam.atMs, alarms: exam.alarms, worse: exam.worse };
      if (honestChange) promo.changes.push(honestChange);
    }
    var ratings = ratedReport(rows, opts.rated, prevReg && prevReg.rated, nowMs), ratedChange = ratings && ratings.changed;
    if (ratings) delete ratings.changed;
    if (promo && ratings) {
      promo.registry.rated = { v: ratings.v, state: ratings.state, sinceMs: ratings.sinceMs, needs: ratings.needs, test: ratings.test, params: ratings.params, history: ratings.history };
      if (ratedChange) promo.changes.push(ratedChange);
    }
    var gateEv = {}, gateSettled = {};
    rows.forEach(function (r) { if (r.gateOk) { gateEv[r.eventKey] = 1; if (r.settled) gateSettled[r.eventKey] = 1; } });
    coverage.totals.gateVerifiedEvents = Object.keys(gateEv).length;
    coverage.totals.gateVerifiedSettledEvents = Object.keys(gateSettled).length;
    coverage.totals.decisionProvenanceUnknownRows = rows.filter(function (r) { return !r.decisionOk; }).length;
    coverage.totals.duplicateRowsDropped = rows.duplicateRowsDropped || 0;
