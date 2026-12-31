/* PART of index.html. Inside , piece 11 of 11. */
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
