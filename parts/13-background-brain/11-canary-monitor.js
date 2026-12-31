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



  var MONITOR_POLICY = Object.freeze({ harmAlpha: 0.05, minEvents: 20, minClusters: 5, canaryTargetEvents: 100, championTargetEvents: 300, epochDays: 90, clusterMs: 86400000,
    method: "always-valid one-sided normal-mixture confidence sequence; day-clustered + lag-1 Newey-West variance" });
  function mixtureRho(targetN, alpha) { var l = 2 * Math.log(1 / alpha); return targetN / (l + Math.log(1 + l)); }
  function asObs(list) {
    return (list || []).map(function (x, i) { return x && typeof x === "object" ? { v: num(x.v), t: num(x.t) } : { v: num(x), t: null, i: i }; }).filter(function (o) { return o.v !== null; });
  }
  function clusteredSigma2(obs, clusterMs) {
    var n = obs.length;
    if (n < 2) return NaN;
    var m = 0; obs.forEach(function (o) { m += o.v; }); m /= n;
    var iid = 0; obs.forEach(function (o) { iid += (o.v - m) * (o.v - m); }); iid /= (n - 1);
    var cl = {}, order = [];
    obs.forEach(function (o, i) {
      var k = o.t !== null && o.t > 0 ? Math.floor(o.t / clusterMs) : "i" + (o.i != null ? o.i : i);
      if (!(k in cl)) { cl[k] = 0; order.push(k); }
      cl[k] += o.v - m;
    });
    order.sort(function (a, b) { return typeof a === "number" && typeof b === "number" ? a - b : String(a) < String(b) ? -1 : 1; });
    var G = order.length;
    if (G < 2) return iid;
    var cr = 0, lag = 0;
    for (var g = 0; g < G; g++) { var e = cl[order[g]]; cr += e * e; if (g > 0) lag += e * cl[order[g - 1]]; }
    var adj = G / (G - 1);
    cr = cr / n * adj;
    var nw = (cr / adj + lag / n) * adj;
    return Math.max(iid, cr, nw);
  }
  function harmSequence(list, opts) {
    opts = opts || {};
    var P = MONITOR_POLICY, alpha = opts.alpha || P.harmAlpha, obs = asObs(list), n = obs.length;
    var out = { n: n, alpha: round(alpha, 6), harm: false };
    if (!n) return out;
    var m = 0; obs.forEach(function (o) { m += o.v; }); m /= n;
    var days = {}; obs.forEach(function (o, i) { days[o.t !== null && o.t > 0 ? Math.floor(o.t / P.clusterMs) : "i" + i] = 1; });
    var G = Object.keys(days).length;
    out.mean = round(m, 5); out.clusters = G;
    if (n < P.minEvents || G < Math.min(P.minClusters, P.minEvents)) { out.reason = "collecting (" + n + " games, " + G + " days)"; return out; }
    var s2 = clusteredSigma2(obs, P.clusterMs), s = Math.sqrt(s2), rho = mixtureRho(opts.targetN || P.canaryTargetEvents, alpha);
    var radius = s > 0 ? s * Math.sqrt((n + rho) * (Math.log(1 + n / rho) + 2 * Math.log(1 / alpha))) / n : 0;
    var lower = m - radius;
    out.sigma = round(s, 5); out.radius = round(radius, 5); out.lower = round(lower, 5);
    out.harm = s > 0 ? lower > 0 : m > 0 && n >= P.minEvents;
    return out;
  }

  function canaryMonitor(perEventDiffs, opts) {
    opts = opts || {};
    var P = CANARY_POLICY, minN = opts.minEvents || P.minEvents, practical = opts.practical == null ? 0 : opts.practical;
    var obs = asObs(perEventDiffs), d = obs.map(function (o) { return o.v; }), n = d.length;
    var bs = clusteredBootstrap(d, { seed: opts.seed || "canary" });
    var K = P.passLooks.length, aLook = ALPHA / K;
    var stateful = Array.isArray(opts.looksUsed), used = stateful ? opts.looksUsed.slice() : [];
    var base = { n: n, mean: round(bs.mean, 4), ci: [round(bs.lo, 4), round(bs.hi, 4)], need: minN, practical: practical };
    var h = harmSequence(obs, { targetN: P.harmTargetEvents || MONITOR_POLICY.canaryTargetEvents });
    base.harm = h;
    function passTest(sub, a) {
      var t = seqTest(sub);
      return { t: t, pass: t.mean < 0 && -t.mean >= practical && t.pBetter <= a };
    }
    function verdictPass(N, k, a, t, lookList) {
      return Object.assign(base, { verdict: "PASS", decidedAt: N, look: k, alpha: round(a, 6), pBetter: round(t.pBetter, 6), looksUsed: lookList,
        reason: "better than its control on " + N + " fresh games by " + round(-t.mean, 4) + " (p=" + round(t.pBetter, 5) + " <= alpha " + round(a, 5) + " at look " + k + " of " + K + ")" });
    }
    if (h.harm) return Object.assign(base, { verdict: "ROLLBACK", decidedAt: n, looksUsed: used, pWorse: null,
      reason: "worse than its control on " + n + " fresh games (mean " + round(h.mean, 4) + ", always-valid 95% lower bound " + h.lower + " > 0)" });
    var expired = n >= P.maxEvents || (opts.ageMs != null && opts.ageMs > P.maxDays * 86400000);
    if (!stateful) {
      for (var k0 = 0; k0 < K; k0++) {
        var N0 = P.passLooks[k0];
        if (N0 > n || N0 < minN) continue;
        used.push(N0);
        var r0 = passTest(d.slice(0, N0), aLook);
        if (r0.pass) return verdictPass(N0, k0 + 1, aLook, r0.t, used);
      }
    } else {
      var due = P.passLooks.filter(function (N) { return N <= n && N >= minN && used.indexOf(N) < 0; });
      if (expired) due = P.passLooks.filter(function (N) { return used.indexOf(N) < 0; });
      if (due.length && n >= minN) {
        var a = aLook * due.length;
        used = used.concat(due).sort(function (x, y) { return x - y; });
        var r1 = passTest(d, a);
        if (r1.pass) return verdictPass(n, used.length, a, r1.t, used);
        base.lastLook = { n: n, looks: due, alpha: round(a, 6), pBetter: round(r1.t.pBetter, 6) };
      }
    }
    base.looksUsed = used;
    if (expired) return Object.assign(base, { verdict: "EXPIRE", reason: "no proven improvement after " + n + " fresh games" + (opts.ageMs != null ? " and " + Math.floor(opts.ageMs / 86400000) + " days" : "") });
    return Object.assign(base, { verdict: n < minN ? "COLLECTING" : "WATCH" });
  }
  function seqTest(d) {
    var n = d.length, m = mean(d), s = sd(d), se = s > 0 ? s / Math.sqrt(n) : 0;
    return { n: n, mean: m, pBetter: se > 0 ? normCdf(m / se) : (m < 0 ? 0 : 1), pWorse: se > 0 ? 1 - normCdf(m / se) : (m > 0 ? 0 : 1) };
  }
  function championMonitor(perEventDiffs, opts) {
    opts = opts || {};
    var P = MONITOR_POLICY, obs = asObs(perEventDiffs), n = obs.length, a = P.harmAlpha;
    var cum = harmSequence(obs, { alpha: a / 2, targetN: P.championTargetEvents });
    var out = { verdict: "HEALTHY", n: n, mean: n ? cum.mean : null, harm: cum, method: P.method };
    if (cum.harm) return Object.assign(out, { verdict: "ROLLBACK", decidedAt: n, reason: "worse than the setting it replaced on " + n + " fresh games (mean " + cum.mean + ", always-valid lower bound " + cum.lower + " > 0)" });
    var timed = obs.filter(function (o) { return o.t !== null && o.t > 0; });
    if (timed.length === n && n) {
      var t0 = isMs(opts.sinceMs) ? opts.sinceMs : timed[0].t, ep = {}, E_MS = P.epochDays * 86400000;
      timed.forEach(function (o) { var j = Math.max(0, Math.floor((o.t - t0) / E_MS)) + 1; (ep[j] || (ep[j] = [])).push(o); });
      var keys = Object.keys(ep).map(Number).sort(function (x, y) { return x - y; });
      out.epochs = [];
      for (var i = 0; i < keys.length; i++) {
        var j = keys[i], hs = harmSequence(ep[j], { alpha: (a / 2) * 6 / (Math.PI * Math.PI * j * j), targetN: P.canaryTargetEvents });
        out.epochs.push({ epoch: j, n: hs.n, mean: hs.mean, lower: hs.lower == null ? null : hs.lower, alpha: hs.alpha, harm: hs.harm });
        if (hs.harm) return Object.assign(out, { verdict: "ROLLBACK", decidedAt: n, epoch: j, reason: "worse than the setting it replaced in days " + ((j - 1) * P.epochDays) + "-" + (j * P.epochDays) + " of its reign (" + hs.n + " games, mean " + hs.mean + ", always-valid lower bound " + hs.lower + " > 0)" });
      }
    }
    return out;
  }


  /* Design: A proven setting goes to 20% of games first, then to all of them when it stays better, and is rolled back by
     itself when it does not. */
  var PROMOTION_POLICY = Object.freeze({ canaryShare: 0.2, canaryMinEvents: CANARY_POLICY.minEvents, canaryEntryMinEvents: TIERS.promotion, rollbackCooldownMs: 30 * 86400000, maxHistory: 100, maxArchive: 50 });
  var PROMOTION_AUTHORITY = "owner order 2026-12-14: proven settings may go live (CANARY then CHAMPION, automatic rollback); BB-LEARNER-REPAIR-V2 2026-12-21: champion history kept, improvement required";
  var REGISTRY_VERSION = 2;
  var KINDS = { projection: 1, threshold: 1, thrmult: 1, advanced: 1 };
  var EXPERIMENT_KIND = { projection_blend: "projection", edge_threshold: "threshold", edge_threshold_mult: "thrmult", advanced_blend: "advanced" };

  function hash32(str) {
    var h = 2166136261 >>> 0;
    str = String(str);
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return h >>> 0;
  }
  function canaryArm(eventKey, share) {
    var s = share == null ? PROMOTION_POLICY.canaryShare : share;
    return (hash32("bb-canary|" + String(eventKey)) % 10000) < Math.round(s * 10000) ? "CANARY" : "CONTROL";
  }
  function rowReturn(r, t) {
    if (!(Math.abs(r.edge) >= t)) return 0;
    var o = sideOutcome(r);
    if (!o || o === "PUSH") return 0;
    return lineScore(o, paidOf(r));
  }
  function scopeRows(rows, scope) {
    var parts = String(scope).split("|"), lg = parts[0], mk = parts[1];
    return rows.filter(function (r) { return r.market === mk && (lg === "ALL" || r.league === lg); });
  }
  function perEventChrono(rows, fn) {
    var acc = {};
    rows.forEach(function (r) {
      var v = fn(r);
      if (!isFinite(v)) return;
      var a = acc[r.eventKey] || (acc[r.eventKey] = { s: 0, n: 0, t: r.eventMs });
      a.s += v; a.n++; a.t = Math.min(a.t, r.eventMs);
    });
    return Object.keys(acc).sort(function (x, y) { return acc[x].t - acc[y].t || (x < y ? -1 : 1); }).map(function (k) { return { v: acc[k].s / acc[k].n, t: acc[k].t }; });
  }
  function thresholdPopulation(rows, relative) {
    var out = [];
    rows.forEach(function (r) {
      if (!r.settled || !r.gateOk || !r.decisionOk || !thresholdEligible(r)) return;
      var d = decisionView(r);
      if (relative) {
        var ref = d.thrRef > 0 ? d.thrRef : d.baseThreshold > 0 ? d.baseThreshold : null;
        if (!(ref > 0) || d.edge === null) return;
        d = Object.assign({}, d, { edge: d.edge / ref });
      }
      if (sideOutcome(d) !== null) out.push(d);
    });
    return out;
  }
  function settingOf(kind, x) { return kind === "projection" ? { cfg: x && x.cfg ? x.cfg : null } : { value: x && x.value != null ? Number(x.value) : null }; }
  function settingId(kind, s) { return kind === "projection" ? (s && s.cfg ? cfgId(s.cfg) : "default") : "v" + (s && s.value != null ? Number(s.value) : "default"); }
  function settingFp(kind, scope, s) { return fingerprintOf(kind + "|" + scope + "|" + settingId(kind, s)); }
  function sameSetting(kind, a, b) { if (!a || !b) return false; return kind === "projection" ? !!(a.cfg && b.cfg && sameCfg(a.cfg, b.cfg)) : a.value != null && b.value != null && Number(a.value) === Number(b.value); }
  function defaultSetting(kind, e) { return kind === "projection" ? { cfg: LIVE_BASELINE } : kind === "advanced" ? { value: 0 } : kind === "thrmult" ? { value: 1 } : { value: e && e.defaultValue != null ? Number(e.defaultValue) : null }; }
  /* what plays when a scope has no champion of its own: the champion of all leagues, else the default */
  function withoutOwn(reg, e, what) { var i = incumbentOf(reg, e.kind, e.scope); return i.source === "pooled-champion" ? "champion v" + i.version + " of all leagues " + what : "default " + what; }
