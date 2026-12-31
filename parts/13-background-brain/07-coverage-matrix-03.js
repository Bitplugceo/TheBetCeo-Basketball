/* PART of index.html. Inside , piece 3 of 11. */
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
    if (!q || (cfg.lam || 0) === LIVE_BASELINE.lam) return q;
    if (!series) return null;
    var id = "5|" + (cfg.lam || 0), v = memo && memo[id];
    if (!v) {
      var at = [series.aS, series.bA, series.bS, series.aA];
      v = q.v.map(function (x, i) {
        return x + recencyBlendMean((at[i] || []).slice(0, 5), cfg.lam || 0) - recencyBlendMean((at[i] || []).slice(0, 5), LIVE_BASELINE.lam);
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
