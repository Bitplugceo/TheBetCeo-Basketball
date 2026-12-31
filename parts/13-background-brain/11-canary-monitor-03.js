/* PART of index.html. Inside , piece 7 of 11. */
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

