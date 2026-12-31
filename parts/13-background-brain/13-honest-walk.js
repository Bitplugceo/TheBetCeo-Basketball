/* PART of index.html. Inside , piece 9 of 11. */

  function legacyLive(e, k, eventKey) {
    if (!e || (e.state !== "CANARY" && e.state !== "CHAMPION")) return null;
    if (e.state === "CHAMPION") return { entry: e, arm: "CHAMPION", cfg: e.cfg, value: e.value };
    var arm = canaryArm(eventKey, e.canaryShare);
    if (arm === "CANARY") return { entry: e, arm: "CANARY", cfg: e.cfg, value: e.value };
    return e.previous != null ? { entry: e, arm: "CONTROL", cfg: k === "projection" ? e.previous : null, value: k === "threshold" || k === "thrmult" || k === "advanced" ? e.previous : null } : (k === "advanced" ? { entry: e, arm: "CONTROL", cfg: null, value: 0 } : null);
  }
  function livePromotionFor(registry, league, market, eventKey, kind) {
    if (!registry || !registry.entries) return null;
    var k = kind || "projection";
    var le = registry.entries[k + ":" + league + "|" + market], ae = registry.entries[k + ":ALL|" + market];
    if (registry.v !== REGISTRY_VERSION) return legacyLive(le, k, eventKey) || legacyLive(ae, k, eventKey);
    function live(x) { return x && (x.challenger || x.champion) ? x : null; }
    var e = live(le) || live(ae);
    if (!e) return null;
    function pack(arm, s) { return { entry: e, arm: arm, cfg: s.cfg || null, value: s.value != null ? Number(s.value) : null, version: s.version || null, fingerprint: s.fingerprint || null }; }
    if (e.challenger) {
      if (canaryArm(eventKey, e.canaryShare) === "CANARY") return pack("CANARY", e.challenger);
      var inc = e.champion || (e === le && ae && ae.champion ? ae.champion : null);
      if (inc) return pack("CONTROL", inc);
      if (k === "advanced") return { entry: e, arm: "CONTROL", cfg: null, value: 0, version: null, fingerprint: null };
      if (k === "thrmult") return { entry: e, arm: "CONTROL", cfg: null, value: 1, version: null, fingerprint: null };
      if (k === "threshold" && e.defaultValue != null) return { entry: e, arm: "CONTROL", cfg: null, value: Number(e.defaultValue), version: null, fingerprint: null };
      return null;
    }
    return pack("CHAMPION", e.champion);
  }

  function controlRepeatedTesting(experiments, prevTests, nowMs) {
    var tests = prevTests && typeof prevTests === "object" ? JSON.parse(JSON.stringify(prevTests)) : {};
    var tested = experiments.filter(function (e) { return e && e.test && isFinite(e.test.p); });
    var adj = holm(tested.map(function (e) { return e.test.p; }));
    tested.forEach(function (e, i) {
      var hk = e.hypothesisId, t = tests[hk] || { looks: 0, lastEvents: 0, history: [] };
      var newLook = !(t.looks > 0) || e.events >= t.lastEvents * (1 + LOOK_POLICY.minNewShare) || e.events - t.lastEvents >= LOOK_POLICY.minNewEvents;
      var k = newLook ? (t.looks || 0) + 1 : t.looks, a = spendAlpha(k);
      e.test.pRunHolm = round(adj[i], 6); e.test.runFamily = tested.length; e.test.look = k; e.test.alpha = round(a, 6); e.test.newLook = newLook;
      if (e.status === PROMOTION.VALIDATED) {
        if (!newLook) { e.status = PROMOTION.PROMISING; e.reasons.push("no new confirmatory look yet: last tested at " + t.lastEvents + " verified events; the next look needs 20% or " + LOOK_POLICY.minNewEvents + " more"); }
        else if (adj[i] > a) { e.status = PROMOTION.PROMISING; e.reasons.push("not significant after correcting for the " + tested.length + " tests in this run (Holm p=" + round(adj[i], 5) + ") and for repeated looks (look " + k + " may spend alpha " + round(a, 5) + ")"); }
      }
      if (newLook) {
        t.looks = k; t.lastEvents = e.events; t.lastLookMs = nowMs;
        t.history = (t.history || []).concat([{ atMs: nowMs, events: e.events, p: round(e.test.p, 6), pRunHolm: round(adj[i], 6), alpha: round(a, 6), status: e.status }]).slice(-12);
      }
      if (e.cutoff && e.events >= TIERS.validation && (!t.split || e.events >= 2 * t.split.events)) t.split = { frozenAt: nowMs, events: e.events, trainEndMs: e.cutoff.trainEndMs, validationEndMs: e.cutoff.validationEndMs };
      tests[hk] = t;
    });
    var keys = Object.keys(tests);
    if (keys.length > 3000) keys.sort(function (x, y) { return (tests[x].lastLookMs || 0) - (tests[y].lastLookMs || 0); }).slice(0, keys.length - 3000).forEach(function (x) { delete tests[x]; });
    return tests;
  }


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
  /* Goes through the days in order: learn from every game finished before the day began, then judge the picks saved that day. */
  function honestWalk(list, opts) {
    opts = opts || {};
    var P = Object.assign({}, HONEST_POLICY, opts.policy || {}), DAY_MS = 86400000, now = isMs(opts.nowMs) ? opts.nowMs : Infinity, S = honestSums(), out = [];
    var perGame = {}, done = list.filter(function (q) { return q.miss !== null && q.known <= now; });
    done.forEach(function (q) { perGame[q.game] = (perGame[q.game] || 0) + 1; });
    done.sort(function (a, b) { return a.known - b.known || (a.key < b.key ? -1 : 1); });
    var saved = list.slice().sort(function (a, b) { return a.from - b.from || (a.key < b.key ? -1 : 1); }), i = 0, j = 0, last = null;
    function learnUntil(ms) {
      var day = Math.floor(ms / DAY_MS);
      if (last !== null && day > last && P.halfLifeDays > 0) { var f = Math.pow(0.5, (day - last) / P.halfLifeDays); [S.m, S.l, S.g, S.lean, S.miss].forEach(function (o) { honestFade(o, f); }); }
      last = last === null ? day : Math.max(last, day);
      for (; i < done.length && done[i].known <= ms; i++) {
        var q = done[i], sd0 = HONEST_SPREAD[q.market], x = honestShape(q.edge, sd0, P.edgeCap) / sd0, y = clamp(q.miss / sd0, -P.clip, P.clip);
        honestAdd(S.m, q.market, 1, x, y); honestAdd(S.l, q.market + "|" + q.league, 1, x, y); honestAdd(S.g, q.market, 1 / perGame[q.game], x, y);
        var c = Math.min(HONEST_CUT, Math.abs(q.miss / sd0)), z0 = S.miss[q.market] || (S.miss[q.market] = [0, 0]); z0[0]++; z0[1] += c * c;
      }
      for (; j < saved.length && saved[j].from <= ms; j++) { var z = S.lean[saved[j].market] || (S.lean[saved[j].market] = [0, 0]); z[0]++; z[1] += saved[j].edge; }
      return honestSolve(S, P);
    }
    for (var k = 0; k < saved.length;) {
      var d = Math.floor(saved[k].from / DAY_MS), par = null;
      for (; k < saved.length && Math.floor(saved[k].from / DAY_MS) === d; k++) {
        var q1 = saved[k]; if (q1.won === null || q1.known > now) continue;
        par = par || learnUntil(d * DAY_MS);
        var c = honestChance(par, q1); if (c) out.push({ row: q1, p: c.chance, fair: c.fair, main: c.main, trust: c.trust, push: c.push });
      }
    }
    var end = learnUntil(isFinite(now) ? now : Math.max(done.length ? done[done.length - 1].known : 0, saved.length ? saved[saved.length - 1].from : 0));
    return { judged: out, params: end, games: Object.keys(perGame).length, rows: done.length };
  }
  /* mean of a per-pick value, with its error counted per game: the markets of one game are not separate evidence */
  function honestMean(items, fn) {
    var g = {}, n = 0, t = 0;
    items.forEach(function (it) { var v = fn(it); if (v === null || !isFinite(v)) return; var a = g[it.row.game] || (g[it.row.game] = [0, 0]); a[0] += v; a[1]++; t += v; n++; });
    var m = n ? t / n : NaN, s = 0, ks = Object.keys(g);
    ks.forEach(function (k) { var d = g[k][0] - m * g[k][1]; s += d * d; });
    return { n: n, games: ks.length, mean: m, se: n && ks.length > 1 ? Math.sqrt(s * ks.length / (ks.length - 1)) / n : NaN };
  }
  function honestOld(it) { var o = it.row.old; if (o === null || !(o > 0 && o <= 1)) return null; return Math.min(1, it.push > 0 && !it.row.oldNoPush ? o / (1 - it.push) : o); }
  function honestScore(items) {
    var called = honestMean(items, function (it) { return it.p; }), won = honestMean(items, function (it) { return it.row.won; }), gap = honestMean(items, function (it) { return it.row.won - it.p; });
    function sq(p, y) { return (p - y) * (p - y); }
    var score = honestMean(items, function (it) { return sq(it.p, it.row.won); }), fairScore = honestMean(items, function (it) { return sq(it.fair, it.row.won); }), vsFair = honestMean(items, function (it) { return sq(it.p, it.row.won) - sq(it.fair, it.row.won); });
    var withOld = items.filter(function (it) { return honestOld(it) !== null; });
    var oldCalled = honestMean(withOld, honestOld), oldScore = honestMean(withOld, function (it) { return sq(honestOld(it), it.row.won); }), vsOld = honestMean(withOld, function (it) { return sq(it.p, it.row.won) - sq(honestOld(it), it.row.won); });
    var edges = [0, 0.49, 0.51, 0.53, 0.55, 0.57, 0.6, 1.01], bins = [];
    for (var b = 0; b < edges.length - 1; b++) {
      var l = items.filter(function (it) { return it.p >= edges[b] && it.p < edges[b + 1]; });
      if (l.length) bins.push({ from: edges[b], to: Math.min(1, edges[b + 1]), n: l.length, called: round(mean(l.map(function (it) { return it.p; })), 4), won: round(mean(l.map(function (it) { return it.row.won; })), 4) });
    }
    return { n: score.n, games: score.games, called: round(called.mean, 4), won: round(won.mean, 4), gap: round(gap.mean, 4), gapSe: round(gap.se, 4), score: round(score.mean, 5), fairScore: round(fairScore.mean, 5), vsFair: round(vsFair.mean, 5), vsFairSe: round(vsFair.se, 5),
      oldN: withOld.length, oldCalled: round(oldCalled.mean, 4), oldScore: round(oldScore.mean, 5), vsOld: round(vsOld.mean, 5), vsOldSe: round(vsOld.se, 5), bins: bins };
  }

  /* Design: The honest chance replaces the old one only after it passed on new games: picks really played, saved after the
     first run of this version, at least 300 games of them, won and called at most 2 points apart, and an error score below
     the old chance's and below the bookmaker's own chance of the same line (on a main line that is 50%, which scores
     0.250). The state changes by itself. A chance that went live and is later proved wrong goes back to testing by itself. */
  var HONEST_BARS = [0.5, 0.51, 0.52, 0.53, 0.54, 0.55, 0.56];
