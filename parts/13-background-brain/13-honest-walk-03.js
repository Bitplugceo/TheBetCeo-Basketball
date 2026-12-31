/* PART of index.html. Inside , piece 9 of 11. */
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
