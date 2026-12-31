/* PART of index.html. Inside , piece 3 of 11. */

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
    var win = 5, lam = cfg.lam > 0 ? cfg.lam : 0; /* last 5 only, whatever window a stored setting names */
    function wavg(a) { return recencyBlendMean(a.slice(0, win), lam); }
    var aS = wavg(series.aS), aA = wavg(series.aA), bS = wavg(series.bS), bA = wavg(series.bA);
    if (![aS, aA, bS, bA].every(isFinite)) return NaN;
    var A = cfg.wOff * aS + (1 - cfg.wOff) * bA, B = cfg.wOff * bS + (1 - cfg.wOff) * aA;
    var hn = Math.min(series.aH.length, series.bH.length);
    if (hn >= 3 && cfg.hCap > 0) {
      var share = cfg.hCap * (hn / (hn + 5));
      A = (1 - share) * A + share * mean(series.aH.slice(0, Math.min(5, hn)));
      B = (1 - share) * B + share * mean(series.bH.slice(0, Math.min(5, hn)));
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
  var LIVE_BASELINE = Object.freeze({ f: 2, window: 5, wOff: 0.5, hCap: 0.35, lam: 0.8, g: 0.6 });
  var OLD_BASELINE = Object.freeze({ window: 5, wOff: 0.5, hCap: 0.35, lam: 0.8 });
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
