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
    var report = {
      engine: VERSION,
      generatedAtMs: nowMs,
      runtimeMs: null,
      hardGates: HARD_GATES,
      tiers: TIERS,
      split: SPLIT,
      liveBaseline: LIVE_BASELINE,
      governance: { minPractical: MIN_PRACTICAL, lookPolicy: LOOK_POLICY, canaryPolicy: CANARY_POLICY, monitorPolicy: MONITOR_POLICY, promotionPolicy: PROMOTION_POLICY, pastPolicy: PAST_POLICY, alpha: ALPHA, registryVersion: REGISTRY_VERSION, acceptance: ACCEPTANCE,
        /* Design: Only one form window exists; a window is judged only on games where it is full. */
        windows: { allowed: [5], rule: "Last-5 only; a setting is scored on a game only when every team series of that game holds at least its window of verified games" },
        pooling: { rule: "league x market searches shrink each candidate's training score toward the same market in other leagues of a compatible format (mean final within 0.8-1.25x), using only games up to the league's training cut-off; weight of local evidence n/(n+k); validation and forward tests use the league's own games only. A league with no champion of its own uses the pooled ALL x market champion, else the default.", policy: POOLING } },
      coverage: coverage,
      replayParity: parity,
      formula: formulaReport(rows),
      past: pastSummary(opts.past),
      experiments: experiments,
      summary: {
        experiments: experiments.length,
        byStatus: experiments.reduce(function (a, e) { a[e.status] = (a[e.status] || 0) + 1; return a; }, {}),
        testedThisRun: experiments.filter(function (e) { return e.test; }).length
      },
      calibration: calibrationLab(rows),
      honest: honest,
      exam: exam,
      centre: centre,
      ratings: ratings,
      noPlay: noPlayLab(rows),
      shadowVeto: shadowVetoLab(rows),
      residuals: residuals,
      teamMarketMemory: teamMarketMemory(rows).sort(function (a, b) { return a.pWorseThanLeague - b.pWorseThanLeague; }).slice(0, opts.teamLimit || 80),
      reconstructedInputs: (function () {
        var rr = rows.filter(function (r) { return r.reconstructed; }), ev = {};
        rr.forEach(function (r) { ev[r.eventKey] = 1; });
        var vg = {}, vf = {};
        rr.forEach(function (r) { if (r.venue) { vg[r.eventKey] = 1; if (r.venue.used && r.venue.used.full) vf[r.eventKey] = 1; } });
        return { rows: rr.length, games: Object.keys(ev).length, observedRows: rr.filter(function (r) { return r.observed; }).length, complete5Rows: rr.filter(function (r) { return r.seriesDepth >= 5; }).length, gamesWithVenueWindows: Object.keys(vg).length, gamesWithFullVenueWindows: Object.keys(vf).length };
      })(),
      shadowSlate: (function () {
        var sr = rows.filter(function (r) { return r.shadowSlate; }), ev = {}, lg = {};
        sr.forEach(function (r) { ev[r.eventKey] = 1; lg[r.league] = 1; });
        return { rows: sr.length, games: Object.keys(ev).length, leagues: Object.keys(lg).length, observedRows: sr.filter(function (r) { return r.observed; }).length, noPlayRows: sr.filter(function (r) { return r.decision === "NO PLAY"; }).length };
      })(),
      promotions: promo ? promo.registry : null,
      promotionChanges: promo ? promo.changes : [],
      liveEffect: "Live settings change ONLY through the promotion registry: VALIDATED (beat the incumbent) -> CANARY (20% of games, >= 120 verified events; a formula setting must also win on the past seasons) -> CHAMPION only after a proven improvement on fresh games; failed challengers never touch the champion; a harmful champion is replaced by the exact previous champion. Everything else in this report is research."
    };
    report.runtimeMs = Date.now() - t0;
    return report;
  }

  return {
    VERSION: VERSION,
    COMPLETION_BOUND_MS: COMPLETION_BOUND_MS,
    WINDOW: WINDOW,
    SPLIT: SPLIT,
    TIERS: TIERS,
    STATUS: STATUS,
    PROMOTION: PROMOTION,
    HARD_GATES: HARD_GATES,
    TOTAL_MARKETS: TOTAL_MARKETS,
    MARGIN_MARKETS: MARGIN_MARKETS,
    NO_PLAY_CATEGORIES: NO_PLAY_CATEGORIES,
    soundInputs: soundInputs, LIVE_BASELINE: LIVE_BASELINE, OLD_BASELINE: OLD_BASELINE, FORMULA_ID: FORMULA_ID, FORMULA_NO: FORMULA_NO, SAME_POINTS: SAME_POINTS, SAME_FORMULA: SAME_FORMULA,
    THRESHOLD_GRID: THRESHOLD_GRID,
    mean: mean, sd: sd, wilson: wilson, shrink: shrink, holm: holm,
    binomLowerTail: binomLowerTail, normCdf: normCdf, pNotBetter: pNotBetter, clusteredBootstrap: clusteredBootstrap, rng: rng, seedOf: seedOf,
    finalAvailableAt: finalAvailableAt, pointInTimeWindow: pointInTimeWindow,
    classifyRecord: classifyRecord, flatten: flatten, coverageMatrix: coverageMatrix, eventKeyOf: eventKeyOf,
    coreProjection: coreProjection, recencyBlendMean: recencyBlendMean, deltaReplay: deltaReplay, replayParity: replayParity,
    teamPoints: teamPoints, h2hWeight: h2hWeight, fitGame: fitGame, withShift: withShift, marketNumber: marketNumber, rawNumbers: rawNumbers, formOfRun: formOfRun, finishRunForm: finishRunForm, settingShift: settingShift, formulaReport: formulaReport,
    chronoSplit: chronoSplit, tCdf: tCdf, pNotBetter: pNotBetter, candidateGrid: candidateGrid, projectionExperiment: projectionExperiment,
    advancedExperiment: advancedExperiment, advReplay: advReplay, ADV_GRID: ADV_GRID, ADV_MARKETS: ADV_MARKETS,
    sideOutcome: sideOutcome, policyStats: policyStats, thresholdExperiment: thresholdExperiment, thresholdMultExperiment: thresholdMultExperiment, MULT_GRID: MULT_GRID, SLIM_VERSION: SLIM_VERSION,
    calibrationLab: calibrationLab,
    categorizeReason: categorizeReason, noPlayLab: noPlayLab,
    residualProfile: residualProfile,
    teamMarketMemory: teamMarketMemory,
    shadowVetoLab: shadowVetoLab, slimBatch: slimBatch, pickActual: pickActual,
    canaryMonitor: canaryMonitor,
    PROMOTION_POLICY: PROMOTION_POLICY, canaryArm: canaryArm, advancePromotions: advancePromotions, PAST_POLICY: PAST_POLICY, pastVerdict: pastVerdict, livePromotionFor: livePromotionFor, promotionExplain: promotionExplain, sameCfg: sameCfg, cfgId: cfgId,
    MIN_WIN_RATE: MIN_WIN_RATE, lineScore: lineScore, paidOf: paidOf, moneyProof: moneyProof, MONEY_NEED: MONEY_NEED,
    MIN_PRACTICAL: MIN_PRACTICAL, LOOK_POLICY: LOOK_POLICY, CANARY_POLICY: CANARY_POLICY, REGISTRY_VERSION: REGISTRY_VERSION, BUFFER_RELEASE_MS: BUFFER_RELEASE_MS,
    spendAlpha: spendAlpha, championMonitor: championMonitor, harmSequence: harmSequence, clusteredSigma2: clusteredSigma2, MONITOR_POLICY: MONITOR_POLICY, seqTest: seqTest, migrateRegistry: migrateRegistry, validateRegistry: validateRegistry, incumbentOf: incumbentOf, incumbentKey: incumbentKey,
    windowOk: windowOk, dedupeGames: dedupeGames, projectionPrior: projectionPrior, POOLING: POOLING,
    freshDiffs: freshDiffs, controlRepeatedTesting: controlRepeatedTesting, decisionType: decisionType, thresholdEligible: thresholdEligible, decisionView: decisionView, policyMetrics: policyMetrics,
    fingerprintOf: fingerprintOf, settingFp: settingFp, hash32: hash32,
    RATED: RATED, RATED_ID: RATED_ID, RATED_POLICY: RATED_POLICY, ratedNumbers: function (x) { return ratedNumbers(soundRate(x)); }, ratedRow: ratedRow, ratedGame: ratedGame, ratedReport: ratedReport, codeId: codeId,
    CENTRE_VERSION: CENTRE_VERSION, CENTRE: CENTRE, betterShifts: betterShifts, betterGame: betterGame, betterQuarters: betterQuarters, centreParams: centreParams, centreChance: centreChance, centrePair: centrePair, centreWalk: centreWalk, centreRow: centreRow, centreList: centreList, linkRates: linkRates, centreReport: centreReport,
    EXAM_POLICY: EXAM_POLICY, examRows: examRows, examBlock: examBlock, examReport: examReport,
    HONEST_VERSION: HONEST_VERSION, HONEST_SPREAD: HONEST_SPREAD, HONEST_POLICY: HONEST_POLICY, honestSide: honestSide, honestPair: honestPair, honestRow: honestRow, honestRows: honestRows, honestChance: honestChance, honestTrust: honestTrust, honestWalk: honestWalk, honestScore: honestScore, honestMean: honestMean, honestReport: honestReport,
    runAll: runAll
  };
});
/* === BB-EVIDENCE-V1 END === */
