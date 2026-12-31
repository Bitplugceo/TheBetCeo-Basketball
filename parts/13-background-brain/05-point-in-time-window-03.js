/* PART of index.html. Inside , piece 1 of 11. */
  function clusteredBootstrap(values, opts) {
    opts = opts || {};
    var v = values.filter(function (x) { return isFinite(x); });
    var n = v.length;
    if (n < 2) return { n: n, mean: n ? v[0] : NaN, lo: NaN, hi: NaN, pNotBetter: 1 };
    var B = opts.B || BOOTSTRAP_B, r = rng(seedOf(opts.seed || ("boot|" + n)));
    var means = new Array(B), nonNeg = 0;
    for (var b = 0; b < B; b++) {
      var s = 0;
      for (var i = 0; i < n; i++) s += v[Math.floor(r() * n)];
      means[b] = s / n;
      if (means[b] >= 0) nonNeg++;
    }
    means.sort(function (a, c) { return a - c; });
    var alpha = opts.alpha || ALPHA;
    return {
      n: n,
      mean: mean(v),
      lo: means[Math.floor((alpha / 2) * B)],
      hi: means[Math.min(B - 1, Math.floor((1 - alpha / 2) * B))],
      pNotBetter: (nonNeg + 1) / (B + 1)
    };
  }


  function asMs(v) { var x = num(v); return x === null || !(x > 0) ? null : x < 1e11 ? x * 1000 : x; }
  function finalAvailableAt(game) {
    if (!game) return { ms: null, basis: "missing_game" };
    var c = asMs(game.completedAt), o = asMs(game.observedFinishedAt), s = asMs(game.scheduledAt);
    if (isMs(c)) return { ms: c, basis: "actual-completion" };
    if (isMs(o)) return { ms: o, basis: "observed-finished" };
    if (isMs(s)) return { ms: s + COMPLETION_BOUND_MS, basis: "scheduled-start-plus-bound" };
    return { ms: null, basis: "unknown" };
  }

  function pointInTimeWindow(games, opts) {
    opts = opts || {};
    var cutoff = num(opts.cutoffMs), n = opts.n || WINDOW, period = lower(opts.period || "ft");
    if (!isMs(cutoff)) return { ok: false, reason: "cutoff_required", games: [], status: "EMPTY", n: 0 };
    var excluded = [], eligible = [];
    (Array.isArray(games) ? games : []).forEach(function (g) {
      if (!g) return;
      var id = String(g.id == null ? "" : g.id);
      if (opts.excludeEventId != null && id === String(opts.excludeEventId)) { excluded.push({ id: id, reason: "target_event" }); return; }
      if (g.final !== true) { excluded.push({ id: id, reason: "not_final" }); return; }
      if (opts.competitionId != null && String(g.competitionId == null ? "" : g.competitionId) !== String(opts.competitionId)) {
        excluded.push({ id: id, reason: "other_competition" }); return;
      }
      var av = finalAvailableAt(g);
      if (!isMs(av.ms)) { excluded.push({ id: id, reason: "availability_unknown" }); return; }
      if (av.ms >= cutoff) { excluded.push({ id: id, reason: "final_not_available_before_cutoff", availableAt: av.ms }); return; }
      var sc, al;
      if (period === "ft") { sc = num(g.scored); al = num(g.allowed); }
      else {
        var p = g.periods && g.periods[period];
        sc = p ? num(p[0]) : null; al = p ? num(p[1]) : null;
      }
      if (sc === null || al === null) { excluded.push({ id: id, reason: period === "ft" ? "score_missing" : "period_score_missing" }); return; }
      if (sc < 0 || al < 0) { excluded.push({ id: id, reason: "score_negative" }); return; }
      var order = isMs(asMs(g.completedAt)) ? asMs(g.completedAt) : isMs(asMs(g.scheduledAt)) ? asMs(g.scheduledAt) : av.ms;
      eligible.push({ id: id, orderMs: order, availableAt: av.ms, availabilityBasis: av.basis, scored: sc, allowed: al, competitionId: g.competitionId == null ? null : String(g.competitionId) });
    });
    eligible.sort(function (a, b) { return b.orderMs - a.orderMs || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0); });
    var seen = {}, out = [];
    for (var i = 0; i < eligible.length && out.length < n; i++) {
      if (eligible[i].id && seen[eligible[i].id]) continue;
      seen[eligible[i].id] = true;
      out.push(eligible[i]);
    }
    return {
      ok: true,
      period: period,
      cutoffMs: cutoff,
      requested: n,
      n: out.length,
      status: out.length >= n ? "COMPLETE" : out.length > 0 ? "PARTIAL" : "EMPTY",
      games: out,
      scored: out.map(function (g) { return g.scored; }),
      allowed: out.map(function (g) { return g.allowed; }),
      excludedCount: excluded.length,
      excludedReasons: excluded.reduce(function (acc, e) { acc[e.reason] = (acc[e.reason] || 0) + 1; return acc; }, {})
    };
  }


  function eventKeyOf(b) {
    var lg = lower(b && b.league) || "unknown";
    var id = b && (b.eventIdVerified && b.eventId ? b.eventId : b.eventKey || b.eventId || b.id);
    if (id != null && String(id).trim() !== "") return lg + "|" + String(id);
    var a = normName(b && b.teamAName), c = normName(b && b.teamBName), t = num(b && b.eventDateMs);
    return a && c && isMs(t) && t < 8e15 ? lg + "|" + a + "~" + c + "|" + new Date(t).toISOString().slice(0, 10) : "";
  }
  function competitionOf(b) {
    var c = b && (b.competitionId != null ? b.competitionId : b.fixtureMeta && (b.fixtureMeta.competitionId || b.fixtureMeta.tournamentId));
    return c == null || c === "" ? null : String(c);
  }
  function resultOf(m) {
    var r = String(m && m.result || "").toUpperCase();
    return r === "WIN" || r === "LOSS" || r === "PUSH" ? r : null;
  }
