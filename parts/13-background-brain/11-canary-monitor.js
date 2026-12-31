/* PART of index.html. Inside , piece 7 of 11. */


  function teamMarketMemory(rows) {
    var league = {}, team = {};
    rows.forEach(function (r) {
      if (!r.settled || r.decision === "NO PLAY" || rowWin(r) === null) return;
      var lk = r.league + "|" + r.market;
      var l = league[lk] || (league[lk] = { w: 0, n: 0 });
      l.w += rowWin(r); l.n++;
      var teams = r.market === "team_a" || /_team_a$/.test(r.market) ? [r.teamA] : r.market === "team_b" || /_team_b$/.test(r.market) ? [r.teamB] : [r.teamA, r.teamB];
      teams.forEach(function (t) {
        if (!t) return;
        var k = r.league + "|" + t + "|" + r.market + "|" + (r.side || "?");
        var s = team[k] || (team[k] = { league: r.league, team: t, market: r.market, side: r.side || null, w: 0, n: 0, lk: lk });
        s.w += rowWin(r); s.n++;
      });
    });
    return Object.keys(team).sort().map(function (k) {
      var s = team[k], parent = league[s.lk], pr = parent && parent.n ? parent.w / parent.n : 0.5;
      var raw = s.w / s.n, shr = shrink(raw, s.n, pr, 20), ci = wilson(s.w, s.n);
      var p = binomLowerTail(s.w, s.n, Math.max(0.01, Math.min(0.99, pr)));
      return { league: s.league, team: s.team, market: s.market, side: s.side, n: s.n, wins: s.w, rawRate: round(raw, 4), shrunkRate: round(shr, 4), leagueRate: round(pr, 4), ci: [round(ci[0], 4), round(ci[1], 4)], pWorseThanLeague: round(p, 5) };
    }).filter(function (x) { return x.n >= 3; });
  }



  function shadowVetoLab(rows) {
    var w = 0, l = 0, p = 0, n = 0;
    rows.forEach(function (r) {
      if (!r.shadowVeto || r.decision === "NO PLAY") return;
      n++;
      if (!r.settled) return;
      if (r.result === "WIN") w++; else if (r.result === "LOSS") l++; else if (r.result === "PUSH") p++;
    });
    var d = w + l, ci = wilson(w, d);
    var verdict = d < 30 ? "COLLECTING" : ci[1] < MIN_WIN_RATE ? "VETO_WOULD_HAVE_HELPED" : ci[0] > MIN_WIN_RATE ? "VETO_WOULD_HAVE_COST_WINS" : "INCONCLUSIVE";
    return { flagged: n, settledDecisive: d, vetoedWins: w, vetoedLosses: l, pushes: p, hitRate: d ? round(w / d, 4) : null, ci: [round(ci[0], 4), round(ci[1], 4)], verdict: verdict };
  }


  function slimFeatures(f) {
    if (!f || typeof f !== "object") return null;
    var out = {}, any = false;
    ["bbBrShadowVeto", "bbEvLiveCfg", "bbEvArm", "bbEvCorrection", "bbEvThreshold", "bbAdvProjection", "bbAdvBase", "bbAdvCorrection", "bbAdvW", "bbAdvArm",
      "bbBufV", "bbBufSteps", "bbBufMidLine", "bbBufMidEdge", "bbBufMidPick", "bbBufAt", "bbEvVersion", "bbEvHonest", "bbEvHonestV", "bbEvHonestFp", "bbEvOldWin", "bbEvFormula", "bbBetterCorrection", "bbBetterNumber", "bbChanceLow", "bbChanceHigh", "bbCentreV", "bbCentre", "bbCentreOn", "bbSwitches"].forEach(function (k) {
      if (f[k] != null && f[k] !== "") { out[k] = typeof f[k] === "object" ? JSON.stringify(f[k]) : f[k]; any = true; }
    });
    return any ? out : null;
  }
  function slimBatch(b) {
    if (!b || typeof b !== "object" || !Array.isArray(b.markets)) return null;
    var keep = {}, ctx = b.omegaCtx, series = ctx && ctx.series, form = formOf(b), shift = form ? null : shiftOf(b);
    PERIODS.concat(b.markets.map(function (m) { return lower(m && m.marketKey); })).forEach(function (mk) { if (series && series[mk]) keep[mk] = series[mk]; });
    ctx = Object.keys(keep).length || form ? { series: keep } : null;
    if (ctx && b.omegaCtx.venue) ctx.venue = b.omegaCtx.venue;
    if (form) ctx.form = form;
    if (ctx && b.omegaCtx.rate) ctx.rate = b.omegaCtx.rate;
    return {
      slimV: SLIM_VERSION,
      id: b.id || null, league: b.league || null, eventId: b.eventId || null, eventIdVerified: !!b.eventIdVerified,
      eventKey: b.eventKey || null, eventDateMs: num(b.eventDateMs), capturedAtMs: num(b.capturedAtMs),
      competitionId: competitionOf(b), teamAName: b.teamAName || null, teamBName: b.teamBName || null, roleA: b.roleA || undefined,
      homeAwayReversedWarning: !!b.homeAwayReversedWarning, eventIdentityVerified: b.eventIdentityVerified === true,
      modelVersion: b.modelVersion || null, shadowSlate: b.shadowSlate === true, reconstructed: b.reconstructed === true,
      reconstructionVersion: b.reconstructionVersion || (b.reconstruction && b.reconstruction.version) || null,
      omegaCtx: ctx, simShift: shift || undefined,
      markets: b.markets.filter(Boolean).map(function (m) {
        var got = actualOf(b, m);
        return {
          marketKey: m.marketKey, line: num(m.line), projection: num(m.projection), baseProjection: num(m.baseProjection),
          edge: num(m.edge), baseThreshold: num(m.baseThreshold), side: m.side || null, pick: m.pick || null, originalPick: m.originalPick || null,
          decision: m.decision || null, reason: m.reason || "", gateClass: m.gateClass || null,
          winProbability: num(m.winProbability) || null, pushProbability: num(m.pushProbability) || null, paid: num(m.paid) || undefined, confidence: m.confidence || null,
          result: m.result || null, actualValue: got.value, leagueAllowed: m.leagueAllowed !== false,
          actualFrom: got.value !== null && num(m.actualValue) === null ? "saved_pick" : m.actualFrom || undefined, actualValueWhy: got.value === null && got.why || undefined,
          modelVersion: m.modelVersion || null, configFingerprint: m.configFingerprint || null,
          forecastOnly: m.forecastOnly === true,
          features: slimFeatures(m.features)
        };
      })
    };
  }


