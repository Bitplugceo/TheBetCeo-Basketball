/* PART of index.html. Inside , piece 3 of 11. */


  function tierOf(nVerifiedEvents) {
    if (nVerifiedEvents >= TIERS.promotion) return "PROMOTION_READY";
    if (nVerifiedEvents >= TIERS.research) return "RESEARCH_READY";
    return "COLLECTING";
  }

  function coverageMatrix(rows) {
    var scopes = {};
    function bucket(key, league, comp, market) {
      return scopes[key] || (scopes[key] = {
        scope: key, league: league, competitionId: comp, market: market,
        rows: 0, events: {}, settledEvents: {}, verifiedSettledEvents: {},
        play: 0, noPlay: 0, wins: 0, losses: 0, pushes: 0,
        withLine: 0, l10Complete: 0, l5Only: 0,
        verified: 0, partial: 0, quarantined: 0, unrepairable: 0, disabledScopeRows: 0
      });
    }
    var reasonTotals = {};
    rows.forEach(function (r) {
      [["league", r.league + "|*|" + r.market, r.league, null]].concat(r.competitionId == null || r.competitionId === "" ? [] : [["comp", r.league + "|" + r.competitionId + "|" + r.market, r.league, r.competitionId]]).forEach(function (lv) {
        var s = bucket(lv[1], lv[2], lv[3], r.market);
        s.rows++;
        s.events[r.eventKey] = 1;
        if (r.decision === "NO PLAY") s.noPlay++; else s.play++;
        if (r.line !== null) s.withLine++;
        if (r.seriesDepth >= WINDOW) s.l10Complete++;
        else if (r.seriesDepth >= 5) s.l5Only++;
        if (!r.leagueAllowed) s.disabledScopeRows++;
        s[{ VERIFIED: "verified", PARTIAL: "partial", QUARANTINED: "quarantined", UNREPAIRABLE: "unrepairable" }[r.quality]]++;
        if (r.settled) {
          s.settledEvents[r.eventKey] = 1;
          if (r.quality === STATUS.VERIFIED) s.verifiedSettledEvents[r.eventKey] = 1;
          if (r.decision !== "NO PLAY") {
            if (r.result === "WIN") s.wins++; else if (r.result === "LOSS") s.losses++; else s.pushes++;
          }
        }
      });
      (r.qualityReasons || []).forEach(function (q) { reasonTotals[q] = (reasonTotals[q] || 0) + 1; });
    });
    var list = Object.keys(scopes).sort().map(function (k) {
      var s = scopes[k];
      var ve = Object.keys(s.verifiedSettledEvents).length;
      return {
        scope: s.scope, level: s.competitionId === null && /\|\*\|/.test(s.scope) ? "league" : "competition",
        league: s.league, competitionId: s.competitionId, market: s.market,
        rows: s.rows, uniqueEvents: Object.keys(s.events).length, settledEvents: Object.keys(s.settledEvents).length,
        verifiedSettledEvents: ve, play: s.play, noPlay: s.noPlay, wins: s.wins, losses: s.losses, pushes: s.pushes,
        withLine: s.withLine, l10Complete: s.l10Complete, l5Only: s.l5Only,
        verified: s.verified, partial: s.partial, quarantined: s.quarantined, unrepairable: s.unrepairable,
        disabledScopeRows: s.disabledScopeRows, tier: tierOf(ve)
      };
    });
    var uniq = {}, settledUniq = {}, verifiedSettledUniq = {};
    rows.forEach(function (r) {
      uniq[r.eventKey] = 1;
      if (r.settled) settledUniq[r.eventKey] = 1;
      if (r.settled && r.quality === STATUS.VERIFIED) verifiedSettledUniq[r.eventKey] = 1;
    });
    var byStatus = rows.reduce(function (a, r) { a[r.quality] = (a[r.quality] || 0) + 1; return a; }, {});
    var results = { graded: 0, withNumber: 0, readBack: 0 };
    rows.forEach(function (r) {
      if (!r.result) return;
      results.graded++;
      if (r.actual !== null) results.withNumber++;
      if (r.actualFrom) results.readBack++;
    });
    results.numberRate = results.graded ? round(results.withNumber / results.graded, 4) : null;
    return {
      totals: {
        rows: rows.length, uniqueEvents: Object.keys(uniq).length,
        settledEvents: Object.keys(settledUniq).length, verifiedSettledEvents: Object.keys(verifiedSettledUniq).length,
        byStatus: byStatus, qualityReasonCounts: reasonTotals, results: results
      },
      tiers: TIERS,
      scopes: list
    };
  }


  function recencyBlendMean(values, lam) {
    var v = values.filter(isFinite), n = v.length;
    if (!n) return NaN;
    var flat = 0;
    for (var i = 0; i < n; i++) flat += v[i];
    flat /= n;
    if (!(lam > 0) || n < 2) return flat;
    var num = 0, den = 0;
    for (var j = 0; j < n; j++) { var w = Math.pow(lam, j); num += v[j] * w; den += w; }
    var rec = den > 0 ? num / den : flat;
    return flat + (rec - flat) * (n / (n + 2));
  }
  function coreProjection(series, market, cfg) {
    if (!series) return NaN;
    var win = cfg.window || 10, lam = cfg.lam > 0 ? cfg.lam : 0;
    function wavg(a) { return recencyBlendMean(a.slice(0, win), lam); }
    var aS = wavg(series.aS), aA = wavg(series.aA), bS = wavg(series.bS), bA = wavg(series.bA);
    if (![aS, aA, bS, bA].every(isFinite)) return NaN;
    var A = cfg.wOff * aS + (1 - cfg.wOff) * bA, B = cfg.wOff * bS + (1 - cfg.wOff) * aA;
    var hn = Math.min(series.aH.length, series.bH.length);
    if (hn >= 3 && cfg.hCap > 0) {
      var share = cfg.hCap * (hn / (hn + 5));
      A = (1 - share) * A + share * mean(series.aH.slice(0, Math.min(10, hn)));
      B = (1 - share) * B + share * mean(series.bH.slice(0, Math.min(10, hn)));
    }
    var mk = lower(market);
    if (/^(h1_|q1_)?team_a$/.test(mk)) return A;
    if (/^(h1_|q1_)?team_b$/.test(mk)) return B;
    if (mk === "winner" || mk === "handicap") return A - B;
    return /^(ft|h1|h2|q[1-4])$/.test(mk) ? A + B : NaN;
  }

  /* Design: The one formula. The app predicts with these functions and the learner replays them, so both can only give the
     same number. A team scores its own average plus what the opponent lets in, each counted from the league's average team
     (b); then come home court and rest (x), the games against each other (h), the second half's home court (y) and injuries (i).
     One period of one game is kept as
       v: [A scores, B lets in, B scores, A lets in]   b: league average per team   c: most the total may move
       h: [A's and B's average against each other, largest weight, share of it, usual spread, free part, slope, big gap, cut]
       i: [A's part left, B's part left, how much the other team gains].
     A setting: g = how much of a team's distance from the league average counts, wOff = own attack against the other
     defence, hCap = largest weight of the games against each other, lam = how much newer games count, window = games. */
  /* c stops damaged numbers, it is no limit for uneven games: with g = 0.6 it only comes into play when the total is more than 150 points (whole game) or 75 points (one half) away from twice the league's average team */
  var LIVE_BASELINE = Object.freeze({ f: 2, window: 10, wOff: 0.5, hCap: 0.35, lam: 0.8, g: 0.6 });
  var OLD_BASELINE = Object.freeze({ window: 10, wOff: 0.5, hCap: 0.35, lam: 0.8 });
  function fin(v) { return typeof v === "number" && isFinite(v); }
  function h2hWeight(h, divergence, gap) {
    if (!h || !(h[2] > 0) || !(h[4] > 0)) return 0;
    var over = Math.max(0, divergence / h[4] - h[5]), w = h[2] * h[3] / (1 + over * over * h[6]);
    if (fin(h[7]) && gap > h[7]) w *= 1 - h[8];
    return Math.max(0, Math.min(h[2], w));
  }
  /* the inputs of one period without an injury part that can not be right */
  function soundInputs(q) {
    var i = q && q.i; if (!i) return q;
    return fin(i[0]) && fin(i[1]) && fin(i[2]) && i[0] >= 0 && i[0] <= 1.5 && i[1] >= 0 && i[1] <= 1.5 && i[2] >= 0 ? q : Object.assign({}, q, { i: null });
  }
  function teamPoints(q, cfg) {
    var c = cfg || LIVE_BASELINE, v = q && q.v;
    if (!v || !(fin(v[0]) && fin(v[1]) && fin(v[2]) && fin(v[3]))) return null;
    var A = c.wOff * v[0] + (1 - c.wOff) * v[1], B = c.wOff * v[2] + (1 - c.wOff) * v[3], w = 0;
    if (q.b > 0) {
      A = q.b + 2 * c.g * (A - q.b); B = q.b + 2 * c.g * (B - q.b);
      var moved = A + B - (v[0] + v[1] + v[2] + v[3]) / 2;
      if (Math.abs(moved) > q.c) { var back = (Math.sign(moved) * q.c - moved) / 2; A += back; B += back; }
    }
    if (q.x) { A += q.x[0]; B += q.x[1]; }
    var preA = A, preB = B, h = q.h;
    if (h) {
      var okA = fin(h[0]), okB = fin(h[1]);
      w = Math.min(1, h2hWeight(h, okA && okB ? Math.max(Math.abs(h[0] - A), Math.abs(h[1] - B)) : 0, Math.abs(A - B)) * c.hCap / LIVE_BASELINE.hCap);
      if (okA) A += w * (h[0] - A);
      if (okB) B += w * (h[1] - B);
    }
    if (q.y) { A += q.y[0]; B += q.y[1]; }
    if (q.i) {
      var ia = q.i[0], ib = q.i[1];
      A *= ia; B *= ib;
      if (ia < 1) B *= 1 + Math.min(0.2, (1 - ia) * q.i[2]);
      if (ib < 1) A *= 1 + Math.min(0.2, (1 - ib) * q.i[2]);
    }
    return { a: A, b: B, preA: preA, preB: preB, w: w };
  }
  /* Design: One game put together: first what a proven setting adds (d, points per market), then both halves are scaled so
     that they add up to the full game. n: A and B in the full game, a1 b1 first half, a2 b2 second half. */
  function fitGame(n, d) {
    function D(k) { return d && fin(d[k]) ? d[k] : 0; }
    var A = n.A, B = n.B, da = D("team_a"), db = D("team_b"), dt = D("ft");
    if (da || db || dt) { var r = (dt - (da + db)) / 2; A = Math.max(0, A + da + r); B = Math.max(0, B + db + r); }
    var has1 = fin(n.a1) && fin(n.b1), has2 = fin(n.a2) && fin(n.b2), o = { A: A, B: B, a1: NaN, b1: NaN, a2: NaN, b2: NaN };
    if (!has1 && !has2) return o;
    var a1 = has1 ? n.a1 : Math.max(0, A - n.a2), b1 = has1 ? n.b1 : Math.max(0, B - n.b2);
    var a2 = has2 ? n.a2 : Math.max(0, A - a1), b2 = has2 ? n.b2 : Math.max(0, B - b1);
    a1 = Math.max(0, a1 + D("h1_team_a") + D("h1") / 2); b1 = Math.max(0, b1 + D("h1_team_b") + D("h1") / 2);
    a2 = Math.max(0, a2 + D("h2") / 2); b2 = Math.max(0, b2 + D("h2") / 2);
    if (has1 || has2) {
      a1 = a1 + a2 > 0 ? A * a1 / (a1 + a2) : A * 0.5; b1 = b1 + b2 > 0 ? B * b1 / (b1 + b2) : B * 0.5;
      a2 = Math.max(0, A - a1); b2 = Math.max(0, B - b1);
    } else if (has1) {
      a1 = Math.min(A, a1); b1 = Math.min(B, b1); a2 = Math.max(0, A - a1); b2 = Math.max(0, B - b1);
    } else {
      a2 = a1 + a2 > 0 ? A * a2 / (a1 + a2) : A * 0.5; b2 = b1 + b2 > 0 ? B * b2 / (b1 + b2) : B * 0.5;
      a1 = Math.max(0, A - a2); b1 = Math.max(0, B - b2);
    }
    o.a1 = a1; o.b1 = b1; o.a2 = a2; o.b2 = b2;
    return o;
  }
  /* k: points the simulation adds to each team (the average miss saved on the device); the halves move in proportion */
  function withShift(o, k) {
    if (!o || !k || !(k[0] || k[1])) return o;
    var A = Math.max(0, o.A + (k[0] || 0)), B = Math.max(0, o.B + (k[1] || 0)), ra = o.A > 0 ? A / o.A : 1, rb = o.B > 0 ? B / o.B : 1;
    return { A: A, B: B, a1: o.a1 * ra, b1: o.b1 * rb, a2: o.a2 * ra, b2: o.b2 * rb };
  }
  /* the number of one market; s: what part of a half the first of its two quarters gets, [A 1st half, A 2nd, B 1st, B 2nd] */
  function marketNumber(o, s, market) {
    var mk = lower(market);
    if (!o) return NaN;
    if (mk === "ft") return o.A + o.B;
    if (mk === "team_a") return o.A;
    if (mk === "team_b") return o.B;
    if (mk === "winner" || mk === "handicap") return o.A - o.B;
    if (mk === "h1") return o.a1 + o.b1;
    if (mk === "h1_team_a") return o.a1;
    if (mk === "h1_team_b") return o.b1;
    if (mk === "h2") return o.a2 + o.b2;
    if (!s) return NaN;
    if (mk === "q1_team_a") return o.a1 * s[0];
    if (mk === "q1_team_b") return o.b1 * s[2];
    if (mk === "q1") return o.a1 * s[0] + o.b1 * s[2];
    if (mk === "q2") return o.a1 * (1 - s[0]) + o.b1 * (1 - s[2]);
    if (mk === "q3") return o.a2 * s[1] + o.b2 * s[3];
    if (mk === "q4") return o.a2 * (1 - s[1]) + o.b2 * (1 - s[3]);
    return NaN;
  }
  /* Design: The averages of the game itself are used; only another window or another weight for newer games needs the list of
     scores, and then only the difference between the two averages is taken from it. */
  function withAverages(q, series, cfg, memo) {
    if (!q || cfg.window === LIVE_BASELINE.window && (cfg.lam || 0) === LIVE_BASELINE.lam) return q;
    if (!series) return null;
    var id = cfg.window + "|" + (cfg.lam || 0), v = memo && memo[id];
    if (!v) {
      var at = [series.aS, series.bA, series.bS, series.aA];
      v = q.v.map(function (x, i) {
        return x + recencyBlendMean((at[i] || []).slice(0, cfg.window), cfg.lam || 0) - recencyBlendMean((at[i] || []).slice(0, LIVE_BASELINE.window), LIVE_BASELINE.lam);
      });
      if (memo) memo[id] = v;
    }
    return { v: v, b: q.b, c: q.c, x: q.x, h: q.h, y: q.y, i: q.i };
  }
  /* series: the lists of scores by period (ft, h1, h2) */
  function rawNumbers(form, series, cfg, memo) {
    if (!form || !form.ft) return null;
    var s = series || {}, m = memo || {};
    function points(p) { return form[p] ? teamPoints(withAverages(form[p], s[p], cfg, m[p] || (m[p] = {})), cfg) : null; }
    var f = points("ft"), h1 = points("h1"), h2 = points("h2");
    if (!f || form.h1 && !h1 || form.h2 && !h2) return null;
    return { A: f.a, B: f.b, a1: h1 ? h1.a : NaN, b1: h1 ? h1.b : NaN, a2: h2 ? h2.a : NaN, b2: h2 ? h2.b : NaN };
  }
  /* every setting has a number of its own, so a game can keep its results for all of them in one short list */
  var KEPT = 256, cfgNos = {}, cfgCount = 0, cfgNoOf = new WeakMap();
  function cfgNo(c) {
    var n = cfgNoOf.get(c);
    if (n === undefined) { var id = cfgId(c); n = id in cfgNos ? cfgNos[id] : (cfgNos[id] = cfgCount++); cfgNoOf.set(c, n); }
    return n;
  }
  /* game: { form, series }; the fitted game under a setting, kept so that every market of the game uses the same one */
  function gameUnder(game, cfg) {
    if (!game || !game.form) return null;
    var no = cfgNo(cfg), at = no * 6, k = game.kept || (game.kept = { has: new Uint8Array(KEPT), n: new Float32Array(KEPT * 6), avg: {} });
    if (no >= KEPT || !k.has[no]) {
      var n = rawNumbers(game.form, game.series, cfg, k.avg), o = n ? fitGame(n) : null;
      if (no >= KEPT) return o;
      k.has[no] = o ? 1 : 2;
      if (o) [o.A, o.B, o.a1, o.b1, o.a2, o.b2].forEach(function (v, i) { k.n[at + i] = v; });
    }
    return k.has[no] === 2 ? null : { A: k.n[at], B: k.n[at + 1], a1: k.n[at + 2], b1: k.n[at + 3], a2: k.n[at + 4], b2: k.n[at + 5] };
  }
  var MAX_SHIFT = 12;
  function isLive(c) { return !!c && c.f === 2 && sameCfg(c, LIVE_BASELINE); }
  /* Design: The points by which a setting moves the number of a market. The app adds exactly this and the learner judges
     exactly this. own: the market's own lists of scores; now: its number without a setting (a quarter moves with its half).
     A setting proven under the old formula (no f) keeps the meaning it was proven with. */
  function settingShift(game, own, market, cfg, now) {
    if (isLive(cfg)) return 0;
    var mk = lower(market), q = /^q([1-4])(_team_[ab])?$/.exec(mk), d = NaN;
    if (cfg.f !== 2) d = own ? coreProjection(own, mk, cfg) - coreProjection(own, mk, OLD_BASELINE) : NaN;
    else {
      var of = q ? (q[1] < 3 ? "h1" : "h2") + (q[2] || "") : mk, live = marketNumber(gameUnder(game, LIVE_BASELINE), null, of);
      d = marketNumber(gameUnder(game, cfg), null, of) - live;
      if (q) d = fin(now) && live > 0 ? d * now / live : NaN;
    }
    return isFinite(d) ? Math.round(clamp(d, -MAX_SHIFT, MAX_SHIFT) * 1000) / 1000 : NaN;
  }
  /* Design: The app adds a correction before the halves are fitted to the full game, so only a part of it is left in the
     end. This is the number the app would have shown with delta more. */
  function replayWith(row, base, delta) {
    var mk = row.market, g = row.game;
    if (!delta) return delta === 0 ? base : NaN;
    if (/^q/.test(mk)) return base + (/_team_/.test(mk) ? delta / 2 : delta);
    var n = rawOf(g);
    if (!n) return base + delta;
    var d0 = {}, d1;
    if (g.form.d) d0 = g.form.d; else if (row.liveShift) d0[mk] = row.liveShift;
    d1 = Object.assign({}, d0); d1[mk] = (d0[mk] || 0) + delta;
    return base + marketNumber(withShift(fitGame(n, d1), g.shift), null, mk) - marketNumber(withShift(fitGame(n, d0), g.shift), null, mk);
  }
