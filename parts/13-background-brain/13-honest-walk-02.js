/* PART of index.html. Inside , piece 9 of 11. */

  /* Design: The honest chance starts at 50% on the bookmaker's main line, because that line is right on average, and adds only
     the share of the engine's edge that finished games proved: the trust. The trust starts at zero, is learnt per market
     and then per league, and every game is judged with what was known before its own day. */
  var HONEST_VERSION = "BB-HONEST-V1";
  /* Design: how far results fall from the main line, in points. The start values are the bookmaker's own, read from the
     chance it gives every line of its ladder on 21 Dec 2026; the highest and the lowest quarter are worked out from the
     single quarters. Finished games move them. */
  var HONEST_SPREAD = Object.freeze({ ft: 16.5, h1: 10.5, h2: 12.1, q1: 7.2, q2: 7.4, q3: 7.4, q4: 7.9, team_a: 10.1, team_b: 10.1, h1_team_a: 7.1, h1_team_b: 7.1, q1_team_a: 4.8, q1_team_b: 4.8, hq: 5.4, lq: 5.4, handicap: 11.7 });
  var HONEST_POLICY = Object.freeze({ trustStart: 0, trustStartSd: 0.25, marketSd: 0.1, leagueSd: 0.1, spreadPriorGames: 300, clip: 2.5, edgeCap: 0, lean: 1, leanPriorGames: 100, halfLifeDays: 90, minLeagueGames: 10, passGames: 300, passGap: 0.02 });
  var HONEST_TYPES = { PLAY: 1, THRESHOLD: 1, AUTO_PAUSE: 1, GRADE: 1, MARGIN: 1, FORM_H2H: 1, OTHER: 1 };
  function honestSide(side, edge) { return side === "OVER" || side === "TEAM_A" ? 1 : side === "UNDER" || side === "TEAM_B" ? -1 : edge > 0 ? 1 : edge < 0 ? -1 : 0; }
  function honestRow(r) {
    if (!(HONEST_SPREAD[r.market] > 0) || r.line === null || r.edge === null || !r.gateOk || !r.decisionOk || !isMs(r.capturedAtMs)) return null;
    var margin = r.market === "handicap", main = r.buffer ? r.buffer.mainLine : r.line, edge = (r.buffer ? r.buffer.mainEdge : r.edge) - (r.better || 0), /* the edge of the last-five number alone */ type = decisionType(r), side = honestSide(r.side, edge);
    if (!side) return null;
    var miss = r.actual === null ? null : margin ? r.actual + main : r.actual - main, off = r.actual === null ? null : side * (margin ? r.actual + r.line : r.actual - r.line);
    return { key: r.key, game: r.eventKey, league: r.league, market: r.market, type: type, play: type === "PLAY", from: r.capturedAtMs, known: r.eventMs + COMPLETION_BOUND_MS, at: r.eventMs,
      main: main, line: r.line, edge: edge, side: side, miss: miss, wonMain: miss === null || Math.abs(miss) < 1e-9 ? null : side * miss > 0 ? 1 : 0, won: off === null || Math.abs(off) < 1e-9 ? null : off > 0 ? 1 : 0, old: r.oldChance !== null && r.oldChance !== undefined ? r.oldChance : r.winProbability, oldNoPush: r.oldChance !== null && r.oldChance !== undefined };
  }
  function honestRows(rows) { return rows.map(honestRow).filter(function (q) { return q && HONEST_TYPES[q.type] === 1; }); }
  function honestShape(edge, sd0, cap) { return cap > 0 ? clamp(edge, -cap * sd0, cap * sd0) : edge; }
  function honestTrust(par, league, market) { var t = par.trust, v = t[market + "|" + league]; return v != null ? v : t[market] != null ? t[market] : t["*"] || 0; }
  /* The chance of one pick: q = { league, market, side: 1 for over or Team A and -1 for under or Team B, main, line, edge }.
     A line moved to the safe side keeps the main line as its start and adds the points moved. Beside it: "fair", the
     bookmaker's own chance of the same line, and "main", the honest chance on the main line. */
  function honestChance(par, q) {
    var sd1 = par && par.spread && par.spread[q.market], side = q.side > 0 ? 1 : q.side < 0 ? -1 : 0;
    if (!(sd1 > 0) || !side || !par.trust || typeof par.trust !== "object" || !fin(honestTrust(par, q.league, q.market)) || ![q.main, q.line, q.edge].every(function (v) { return typeof v === "number" && isFinite(v); })) return null;
    var room = side * (q.market === "handicap" ? q.line - q.main : q.main - q.line), t = honestTrust(par, q.league, q.market);
    var add = side * t * honestShape(q.edge - (par.lean && par.lean[q.market] || 0), HONEST_SPREAD[q.market], par.cap);
    var c = honestAt(room + add, sd1, q.line);
    return { win: c.win, push: c.push, loss: c.loss, chance: c.chance, trust: t, fair: honestAt(room, sd1, q.line).chance, main: honestAt(add, sd1, q.main).chance };
  }
  /* Winner & Total is two picks in one: the winner's chance starts from the bookmaker's handicap, the total's from its
     line, and the two are multiplied. q = { league, over: 1 or -1, line, edge, teamA: 1 or -1, hcpLine, hcpEdge }. */
  function honestPair(par, q) {
    var t = honestChance(par, { league: q.league, market: "ft", side: q.over, main: q.line, line: q.line, edge: q.edge }), w = honestChance(par, { league: q.league, market: "handicap", side: q.teamA, main: q.hcpLine, line: 0, edge: q.hcpEdge });
    if (!t || !w) return null;
    var win = w.chance * t.win, push = w.chance * t.push;
    return { win: win, push: push, loss: 1 - win - push, chance: win / (1 - push), winner: w.chance, total: t.chance };
  }
  function honestAt(mu, sd1, line) {
    var whole = Math.abs(line - Math.round(line)) < 1e-9, win = whole ? 1 - normCdf((0.5 - mu) / sd1) : normCdf(mu / sd1), loss = whole ? normCdf((-0.5 - mu) / sd1) : 1 - win;
    return { win: win, push: Math.max(0, 1 - win - loss), loss: loss, chance: win / (win + loss) };
  }
  function honestSums() { return { m: {}, l: {}, g: {}, lean: {}, miss: {} }; }
  function honestAdd(o, k, w, x, y) { var s = o[k] || (o[k] = [0, 0, 0, 0, 0]); s[0] += w; s[1] += w * x; s[2] += w * y; s[3] += w * x * x; s[4] += w * x * y; }
  function honestFade(o, f) { Object.keys(o).forEach(function (k) { for (var i = 0; i < o[k].length; i++) o[k][i] *= f; }); }
  /* share of the edge that came true: the slope, with the engine's usual lean in that market taken out */
  function honestSlope(s, lean) { if (!s || !(s[0] > 0)) return { p: 0, b: 0 }; return lean ? { p: Math.max(0, s[3] - s[1] * s[1] / s[0]), b: s[4] - s[1] * s[2] / s[0] } : { p: s[3], b: s[4] }; }
  function honestSolve(S, P) {
    var trust = {}, lean = {}, spread = {}, seen = {}, whole = { p: 0, b: 0 }, part = {}, prior0 = 1 / (P.trustStartSd * P.trustStartSd);
    Object.keys(HONEST_SPREAD).forEach(function (mk) {
      var g = honestSlope(S.g[mk], P.lean); part[mk] = g; whole.p += g.p; whole.b += g.b;
      var e = S.lean[mk]; lean[mk] = P.lean && e && e[0] > 0 ? e[1] / (e[0] + P.leanPriorGames) : 0;
      var d = S.miss[mk], n = d ? d[0] : 0;
      spread[mk] = HONEST_SPREAD[mk] * (n > 0 ? Math.exp(n * Math.log(honestWidth(d[1] / n)) / (n + P.spreadPriorGames)) : 1);
    });
    trust["*"] = (whole.b + P.trustStart * prior0) / (whole.p + prior0);
    var byMarket = {};
    Object.keys(S.l).forEach(function (k) { var mk = k.split("|")[0]; (byMarket[mk] || (byMarket[mk] = [])).push(k); });
    Object.keys(HONEST_SPREAD).forEach(function (mk) {
      var p0 = whole.p - part[mk].p + prior0, t0 = (whole.b - part[mk].b + P.trustStart * prior0) / p0, pm = 1 / (1 / p0 + P.marketSd * P.marketSd), own = honestSlope(S.m[mk], P.lean);
      trust[mk] = (own.b + t0 * pm) / (own.p + pm);
      seen[mk] = S.m[mk] ? S.m[mk][0] : 0;
      if (!(P.leagueSd > 0)) return;
      (byMarket[mk] || []).forEach(function (k) {
        var s = S.l[k]; if (!(s[0] >= P.minLeagueGames)) return;
        var lg = honestSlope(s, P.lean), pl = 1 / (P.leagueSd * P.leagueSd), t = (lg.b + trust[mk] * pl) / (lg.p + pl);
        if (Math.abs(t - trust[mk]) >= 0.005) trust[k] = t;
      });
    });
    return { v: HONEST_VERSION, trust: trust, lean: lean, spread: spread, cap: P.edgeCap || 0, seen: seen };
  }
  /* The spread is read from the middle of the results: a miss counts at most HONEST_CUT start spreads, so overtime and one
     wrong score cannot stretch it. This gives back the width whose capped average square equals the one seen. */
  var HONEST_CUT = 1.5;
  function honestWidth(avg) {
    var lo = 0.4, hi = 2.5, c = HONEST_CUT;
    for (var i = 0; i < 40; i++) {
      var w = (lo + hi) / 2, k = c / w, inside = 2 * normCdf(k) - 1, v = w * w * (inside - 2 * k * Math.exp(-k * k / 2) / Math.sqrt(2 * Math.PI)) + c * c * (1 - inside);
      if (v < avg) lo = w; else hi = w;
    }
    return (lo + hi) / 2;
  }
