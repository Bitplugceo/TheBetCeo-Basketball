/* PART of index.html. Inside , piece 10a of 11. */

  /* Design: The better number and the honest chance. The number of a market is four parts team ratings (all games of the season, every opponent counted,
     home court and level of its own league) and one part the last five games with their meetings: on past seasons that mix was nearer than either alone.
     The chance is then taken round the bookmaker's line, moved by the share of the difference that finished games proved for that market and league,
     and never round our own number. How far results spread is learnt for each market and league and grows with the height of the line. Every chance has a
     lower and an upper end: how unsure the number, and the proven share, still are. */
  var CENTRE_VERSION = "BB-CENTRE-V1", CENTRE = Object.freeze({ ratings: 0.8, trustStart: 0.15, trustStartSd: 0.15, marketSd: 0.08, leagueSd: 0.08, spreadPriorGames: 300, minLeagueGames: 10, height: 0.6, range: 1.2816, worseAfter: 300, sure: 2 });
  /* rate: the ratings of the game as seen from Team A; own: the numbers of the last five, by market. Gives by market what has to be added to the last-five number. */
  function betterShifts(rate, own) {
    var n = ratedNumbers(soundRate(rate)), out = {}; if (!n || !own) return out;
    Object.keys(own).forEach(function (mk) { var a = own[mk], b = n[mk]; if (typeof a === "number" && isFinite(a) && typeof b === "number" && isFinite(b)) out[mk] = round(CENTRE.ratings * (b - a), 3); });
    return out;
  }
  /* the six numbers of a game moved to the better ones; the two halves of a team stay its whole game */
  function betterGame(o, s) {
    var up = function (v, k) { return fin(v) ? Math.max(0, v + (fin(s && s[k]) ? s[k] : 0)) : v; }, half = function (all, h) { return fin(h) ? Math.min(all, h) : h; }, A = up(o.A, "team_a"), B = up(o.B, "team_b"), a1 = half(A, up(o.a1, "h1_team_a")), b1 = half(B, up(o.b1, "h1_team_b"));
    return { A: A, B: B, a1: a1, b1: b1, a2: fin(a1) ? A - a1 : o.a2, b2: fin(b1) ? B - b1 : o.b2 };
  }
  /* The quarters of the better game. s: the last-five shares of a half that its first quarter gets [A 1st half, A 2nd, B 1st, B 2nd]; o, g: the game with the last-five and with the better number; r: the
     numbers of the ratings. Each quarter is mixed as every other market and then fitted to its half, so that the parts still add up. Gives the new shares and by how much each quarter moved. */
  function betterQuarters(s, o, g, r) {
    if (!r || ![r.q1, r.q2, r.q3, r.q4, o.a1, o.b1, o.a2, o.b2, g.a1, g.b1, g.a2, g.b2].every(fin) || !(g.a1 > 0 && g.b1 > 0 && g.a2 > 0 && g.b2 > 0)) return null;
    var w = CENTRE.ratings, out = s.slice(), moved = {}, keep = function (v) { return clamp(v, 0.05, 0.95); };
    [["a1", "b1", 0, 2, "q1", "q2"], ["a2", "b2", 1, 3, "q3", "q4"]].forEach(function (h) {
      var oa = o[h[0]] * s[h[2]], ob = o[h[1]] * s[h[3]], half = o[h[0]] + o[h[1]], x = (1 - w) * (oa + ob) + w * r[h[4]], y = (1 - w) * (half - oa - ob) + w * r[h[5]], now = g[h[0]] + g[h[1]], first = now * x / (x + y), a, b;
      if (h[4] === "q1" && fin(r.q1_team_a) && fin(r.q1_team_b)) { a = (1 - w) * oa + w * r.q1_team_a; b = (1 - w) * ob + w * r.q1_team_b; } else { a = g[h[0]] * s[h[2]]; b = g[h[1]] * s[h[3]]; }
      var d = (first - a - b) / 2; out[h[2]] = keep((a + d) / g[h[0]]); out[h[3]] = keep((b + d) / g[h[1]]); a = out[h[2]] * g[h[0]]; b = out[h[3]] * g[h[1]];
      moved[h[4]] = round(a + b - oa - ob, 3); moved[h[5]] = round(now - a - b - (half - oa - ob), 3); if (h[4] === "q1") { moved.q1_team_a = round(a - oa, 3); moved.q1_team_b = round(b - ob, 3); }
    });
    return { shares: out, moved: moved };
  }
  /* The settings the page takes the chance from. own: the game has no rating, so the share that the last-five number proved counts, with the same doubt. hold: the chance came out too high on new
     games, so nothing of our number counts and the bookmaker's own chance is said until it is right again. */
  function centreParams(C, H, own) {
    var p = C && C.v === CENTRE_VERSION && C.params && C.params.v === CENTRE_VERSION ? C.params : null; if (!p) return null; var t = p.trust; if (own) { t = H && H.params && H.params.trust; if (!t) return null; }
    if (C.hold) { var none = {}; Object.keys(t).forEach(function (k) { none[k] = 0; }); t = none; } return Object.assign({}, p, { trust: t });
  }
  function centreHeight(par, league, market, main) { var l = par.level && par.level[market + "|" + league]; return market === "handicap" || !(l > 0) || !(main > 0) ? 1 : clamp(Math.pow(main / l, CENTRE.height), 0.85, 1.15); }
  function centreSd(par, league, market, main) { var s = par.spread && (par.spread[market + "|" + league] || par.spread[market]); return s > 0 ? s * centreHeight(par, league, market, main) : NaN; }
  /* q = { league, market, side: 1 over or Team A, -1 under or Team B, main, line, edge: number less main line, games: earlier games of the less known team } */
  function centreChance(par, q) {
    if (!par || par.v !== CENTRE_VERSION || !par.trust || !par.se || ![q.main, q.line, q.edge].every(function (v) { return typeof v === "number" && isFinite(v); })) return null;
    var mk = q.market, side = q.side > 0 ? 1 : q.side < 0 ? -1 : 0, sd = centreSd(par, q.league, mk, q.main), t = honestTrust(par, q.league, mk), se = par.se[mk + "|" + q.league]; if (se == null) se = par.se[mk];
    if (!side || !(sd > 0) || !fin(t) || !(se >= 0)) return null;
    var room = side * (mk === "handicap" ? q.line - q.main : q.main - q.line), unsure = HONEST_SPREAD[mk] * Math.sqrt(0.06 + 1.2 / ((q.games >= 0 ? Number(q.games) : 5) + 4)), v = t * t * unsure * unsure + q.edge * q.edge * se * se, wide = CENTRE.range * Math.sqrt(v), c = honestAt(room + side * t * q.edge, Math.sqrt(sd * sd + v), q.line);
    return { win: c.win, push: c.push, loss: c.loss, chance: c.chance, low: Math.min(c.chance, honestAt(room + side * t * q.edge - wide, sd, q.line).chance), high: Math.max(c.chance, honestAt(room + side * t * q.edge + wide, sd, q.line).chance), trust: t, se: se, sd: sd, fair: honestAt(room, sd, q.line).chance, main: honestAt(side * t * q.edge, sd, q.main).chance };
  }
  /* Winner & Total: two picks in one, as in honestPair */
  function centrePair(par, q) {
    var t = centreChance(par, { league: q.league, market: "ft", side: q.over, main: q.line, line: q.line, edge: q.edge, games: q.games }), w = centreChance(par, { league: q.league, market: "handicap", side: q.teamA, main: q.hcpLine, line: 0, edge: q.hcpEdge, games: q.games }); if (!t || !w) return null;
    var win = w.chance * t.win, push = w.chance * t.push; return { win: win, push: push, loss: 1 - win - push, chance: win / (1 - push), low: w.low * t.low, high: w.high * t.high };
  }
  function centreSolve(S) {
    var C = CENTRE, out = { v: CENTRE_VERSION, trust: {}, se: {}, spread: {}, level: {} }, p0 = 1 / (C.trustStartSd * C.trustStartSd), whole = [0, 0];
    Object.keys(HONEST_SPREAD).forEach(function (mk) { var s = S.g[mk]; if (s) { whole[0] += s[0]; whole[1] += s[1]; } });
    Object.keys(HONEST_SPREAD).forEach(function (mk) {
      var g = S.g[mk] || [0, 0], own = S.m[mk] || [0, 0], q = Math.max(0, whole[0] - g[0]) + p0, up = (whole[1] - g[1] + C.trustStart * p0) / q, pm = 1 / (1 / q + C.marketSd * C.marketSd), all = own[0] + pm, m = S.miss[mk] || [0, 0];
      out.trust[mk] = (own[1] + up * pm) / all; out.se[mk] = 1 / Math.sqrt(all); out.spread[mk] = HONEST_SPREAD[mk] * (m[0] > 0 ? Math.exp(m[0] * Math.log(honestWidth(m[1] / m[0])) / (m[0] + C.spreadPriorGames)) : 1);
    });
    out.trust["*"] = (whole[1] + C.trustStart * p0) / (whole[0] + p0);
    Object.keys(S.l).forEach(function (k) {
      var mk = k.split("|")[0], s = S.l[k], pl = 1 / (C.leagueSd * C.leagueSd), h = S.high[k]; if (h && h[0] >= C.minLeagueGames) out.level[k] = h[1] / h[0]; if (!(s[2] >= C.minLeagueGames)) return;
      var share = pl / (s[0] + pl); out.trust[k] = (s[1] + out.trust[mk] * pl) / (s[0] + pl); out.se[k] = Math.sqrt(1 / (s[0] + pl) + share * share * out.se[mk] * out.se[mk]);
      var m = S.miss[k]; if (m && m[0] >= 25) out.spread[k] = out.spread[mk] * Math.exp(m[0] * Math.log(honestWidth(m[1] / m[0]) * HONEST_SPREAD[mk] / out.spread[mk]) / (m[0] + C.spreadPriorGames));
    });
    /* a share is never below nothing and never the whole */
    Object.keys(out.trust).forEach(function (k) { out.trust[k] = clamp(out.trust[k], 0, 1); }); return out;
  }
  /* the days in order: learn from every game that had ended before the day began, then judge what was saved on it. List: honest rows whose edge is that of the better number */
  function centreWalk(list, nowMs) {
    var DAY = 86400000, S = { m: {}, l: {}, g: {}, miss: {}, high: {} }, out = [], per = {}, last = null, i = 0, done = list.filter(function (q) { return q.miss !== null && q.known <= nowMs; }).sort(function (a, b) { return a.known - b.known || (a.key < b.key ? -1 : 1); }), saved = list.slice().sort(function (a, b) { return a.from - b.from || (a.key < b.key ? -1 : 1); });
    done.forEach(function (q) { per[q.game] = (per[q.game] || 0) + 1; });
    function add(o, k, v) { var s = o[k] || (o[k] = v.map(function () { return 0; })); v.forEach(function (x, j) { s[j] += x; }); }
    function until(ms) {
      var day = Math.floor(ms / DAY); if (last !== null && day > last) { var f = Math.pow(0.5, (day - last) / HONEST_POLICY.halfLifeDays); Object.keys(S).forEach(function (k) { honestFade(S[k], f); }); } last = last === null ? day : Math.max(last, day);
      for (; i < done.length && done[i].known <= ms; i++) {
        var q = done[i], sd = HONEST_SPREAD[q.market], k = q.market + "|" + q.league, x = clamp(q.edge / sd, -2, 2), y = clamp(q.miss / sd, -HONEST_POLICY.clip, HONEST_POLICY.clip), w = 1 / per[q.game], c = Math.min(HONEST_CUT, Math.abs(q.miss / sd));
        add(S.m, q.market, [x * x, x * y]); add(S.l, k, [x * x, x * y, 1]); add(S.g, q.market, [w * x * x, w * x * y]); add(S.miss, q.market, [1, c * c]); add(S.miss, k, [1, c * c]); if (q.market !== "handicap") add(S.high, k, [1, q.main]);
      }
      return centreSolve(S);
    }
    for (var j = 0; j < saved.length;) { var d = Math.floor(saved[j].from / DAY), par = null; for (; j < saved.length && Math.floor(saved[j].from / DAY) === d; j++) { var r = saved[j]; if (r.won === null || r.known > nowMs) continue; par = par || until(d * DAY); var c0 = centreChance(par, r); if (c0) out.push({ row: r, p: c0.chance, low: c0.low, high: c0.high, sd: c0.sd, fair: c0.fair, main: c0.main, trust: c0.trust, push: c0.push }); } }
    return { judged: out, params: until(nowMs), games: Object.keys(per).length, rows: done.length };
  }
  /* one saved pick, seen with the better number: the side that number takes, on the line the pick was made on when it is the same side, else on the main line */
  function centreRow(r) {
    var q = honestRow(r); if (!q || HONEST_TYPES[q.type] !== 1) return null; var v = ratedOf(r); if (v === null) return null;
    var own = q.edge, rated = r.market === "handicap" ? v + q.main : v - q.main, edge = own + CENTRE.ratings * (rated - own), side = edge > 0 ? 1 : edge < 0 ? -1 : 0; if (!side) return null;
    var line = side === q.side ? q.line : q.main, off = q.miss === null ? null : side * (r.market === "handicap" ? r.actual + line : r.actual - line);
    return Object.assign(q, { line: line, edge: edge, side: side, won: off === null || Math.abs(off) < 1e-9 ? null : off > 0 ? 1 : 0, wonMain: q.miss === null || Math.abs(q.miss) < 1e-9 ? null : side * q.miss > 0 ? 1 : 0, games: r.rate && r.rate.n, sr: r.rate && r.rate.id || null, ownEdge: own, ratedEdge: rated, same: side === q.side });
  }
  /* each game and market once, the way it was saved first; src: the saved pick itself */
  function centreList(rows) {
    var have = {}; return rows.map(function (r) { var q = centreRow(r); if (q) q.src = r; return q; }).filter(Boolean).sort(function (a, b) { return a.from - b.from || (a.key < b.key ? -1 : 1); }).filter(function (q) { var k = (q.sr || q.game) + "|" + q.market; if (have[k]) return false; have[k] = true; if (q.sr) q.game = "sr:" + q.sr; return true; });
  }
  function centreReport(rows, prev, nowMs) {
    var w = centreWalk(centreList(rows), nowMs), J = w.judged, since = prev && prev.v === CENTRE_VERSION && isMs(prev.sinceMs) ? prev.sinceMs : nowMs, inside = 0, all = 0, miss = {}, mix = {};
    J.forEach(function (it) { var q = it.row; if (q.miss === null) return; all++; if (Math.abs(q.miss - it.trust * q.edge) <= CENTRE.range * it.sd) inside++; [q.market, "*"].forEach(function (k) { var m = miss[k] || (miss[k] = [0, 0, 0, 0, 0, 0]); [1, Math.abs(q.miss), Math.abs(q.miss - q.ownEdge), Math.abs(q.miss - q.ratedEdge), Math.abs(q.miss - q.edge), Math.abs(q.miss - it.trust * q.edge)].forEach(function (v, i) { m[i] += v; }); }); [0.4, 0.6, 0.7, 0.8, 0.9].forEach(function (a) { mix[a] = (mix[a] || 0) + Math.abs(q.miss - q.ownEdge - a * (q.ratedEdge - q.ownEdge)); }); });
    Object.keys(miss).forEach(function (k) { var m = miss[k]; miss[k] = { n: m[0], line: round(m[1] / m[0], 3), own: round(m[2] / m[0], 3), ratings: round(m[3] / m[0], 3), number: round(m[4] / m[0], 3), pulled: round(m[5] / m[0], 3) }; }); Object.keys(mix).forEach(function (a) { mix[a] = round(mix[a] / all, 3); });
    /* tenths of the said chance: how often the share that came lies between the average ends */
    var by = J.slice().sort(function (a, b) { return a.p - b.p; }), tenths = []; for (var t = 0; t < 10; t++) { var l = by.slice(Math.floor(t * by.length / 10), Math.floor((t + 1) * by.length / 10)); if (l.length) tenths.push([l.length, round(mean(l.map(function (x) { return x.low; })), 4), round(mean(l.map(function (x) { return x.p; })), 4), round(mean(l.map(function (x) { return x.high; })), 4), round(mean(l.map(function (x) { return x.row.won; })), 4)]); }
    var par = w.params, tidy = function (o, d) { var x = {}; Object.keys(o).forEach(function (k) { x[k] = round(o[k], d); }); return x; }, params = { v: CENTRE_VERSION, atMs: nowMs, trust: tidy(par.trust, 3), se: tidy(par.se, 3), spread: tidy(par.spread, 2), level: tidy(par.level, 1) }; params.fp = fingerprintOf([params.trust, params.se, params.spread]);
    var fresh = honestScore(J.filter(function (it) { return it.row.from >= since; })), old = honestScore(J.filter(function (it) { return it.row.from < since; })), wrong = fresh.games >= CENTRE.worseAfter && fresh.gap < -0.03 && fresh.gap < -CENTRE.sure * fresh.gapSe;
    return { v: CENTRE_VERSION, atMs: nowMs, sinceMs: since, hold: wrong ? "said " + round(100 * fresh.called, 1) + "%, came " + round(100 * fresh.won, 1) + "% on " + fresh.games + " games" : null, inRange: all ? round(inside / all, 4) : null, test: fresh, before: old, every: honestScore(J), miss: miss, mix: mix, tenths: tenths, params: params, learntFrom: { games: w.games, rows: w.rows } };
  }
