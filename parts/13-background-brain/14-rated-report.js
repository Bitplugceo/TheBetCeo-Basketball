/* PART of index.html. Inside , piece 10 of 11. */
  function honestDrift(items, sinceMs) {
    var g = {};
    items.forEach(function (it) { if (!(it.row.from >= sinceMs)) return; var a = g[it.row.game] || (g[it.row.game] = { s: 0, n: 0, t: it.row.at }); a.s += it.p - it.row.won; a.n++; a.t = Math.min(a.t, it.row.at); });
    var seq = Object.keys(g).sort(function (x, y) { return g[x].t - g[y].t || (x < y ? -1 : 1); }).map(function (k) { return { v: g[k].s / g[k].n, t: g[k].t }; });
    var high = harmSequence(seq, { alpha: ALPHA / 2, targetN: HONEST_POLICY.passGames }), low = harmSequence(seq.map(function (o) { return { v: -o.v, t: o.t }; }), { alpha: ALPHA / 2, targetN: HONEST_POLICY.passGames });
    return { games: seq.length, wrong: high.harm ? "too high" : low.harm ? "too low" : null, mean: high.mean == null ? null : high.mean };
  }
  function honestReport(rows, prev, nowMs) {
    var P = HONEST_POLICY, same = !!(prev && prev.v === HONEST_VERSION && isMs(prev.sinceMs)), since = same ? prev.sinceMs : nowMs;
    var w = honestWalk(honestRows(rows), { nowMs: nowMs }), plays = w.judged.filter(function (it) { return it.row.play; });
    var test = honestScore(plays.filter(function (it) { return it.row.from >= since; })), before = honestScore(plays.filter(function (it) { return it.row.from < since; }));
    var need = [];
    if (!(test.games >= P.passGames)) need.push(test.games + " of " + P.passGames + " new games");
    if (test.n && !(Math.abs(test.gap) <= P.passGap)) need.push("called " + round(test.called * 100, 1) + "%, won " + round(test.won * 100, 1) + "% (at most " + P.passGap * 100 + " points apart)");
    if (test.n && !(test.vsFair < 0)) need.push("error score " + round(test.score, 4) + ", must be below the bookmaker's own chance (" + round(test.fairScore, 4) + ")");
    if (test.n && !(test.vsOld < 0)) need.push("not better than the old chance");
    var state = same && prev.state === "LIVE" ? "LIVE" : "TESTING", from = same ? prev.state : null, liveSince = state === "LIVE" ? prev.liveSinceMs : null, why = "", drift = null, history = same && Array.isArray(prev.history) ? prev.history.slice() : [];
    if (state === "TESTING" && !need.length) { state = "LIVE"; liveSince = nowMs; why = "passed on " + test.games + " new games: called " + round(test.called * 100, 1) + "%, won " + round(test.won * 100, 1) + "%, error score " + round(test.score, 4) + " (the bookmaker's own chance " + round(test.fairScore, 4) + ", the old chance " + round(test.oldScore, 4) + ")"; }
    else if (state === "LIVE") {
      drift = honestDrift(plays, liveSince);
      if (drift.wrong) { state = "TESTING"; since = nowMs; liveSince = null; why = "the chance was " + drift.wrong + " on " + drift.games + " games since it went live; the old chance is back and the test starts again"; }
    }
    if (state !== from) history = history.concat([{ atMs: nowMs, from: from, to: state, why: why || (same ? "" : "first run of " + HONEST_VERSION) }]).slice(-20);
    function tidy(o, d) { var r = {}; Object.keys(o).forEach(function (k) { r[k] = round(o[k], d); }); return r; }
    var par = { v: HONEST_VERSION, atMs: nowMs, trust: tidy(w.params.trust, 3), lean: tidy(w.params.lean, 2), spread: tidy(w.params.spread, 2), cap: w.params.cap }; par.fp = fingerprintOf([par.trust, par.lean, par.spread, par.cap]);
    var bars = HONEST_BARS.map(function (b) { var l = plays.filter(function (it) { return it.main >= b && it.row.wonMain !== null; }), s0 = honestMean(l, function (it) { return it.row.wonMain; }); return { bar: b, n: s0.n, games: s0.games, won: round(s0.mean, 4), wonSe: round(s0.se, 4), called: round(mean(l.map(function (it) { return it.main; })), 4) }; });
    return { v: HONEST_VERSION, state: state, sinceMs: since, liveSinceMs: liveSince, needs: need, rule: { games: P.passGames, gap: P.passGap }, test: test, before: before, everyLine: honestScore(w.judged), bars: bars, drift: drift, learntFrom: { games: w.games, rows: w.rows, picks: plays.length }, params: par, history: history, judged: w.judged, changed: state !== from ? { key: "honest:chance", from: from || "NEW", to: state, why: why || "first run of " + HONEST_VERSION } : null };
  }

  /* Design: Team ratings. The server's daily job (tools/ratings-job.mjs) keeps two ratings for every team of a competition: how many points its games
     have more than an average game, and how many points it is better than an average team, both learnt game by game against the opponent it had. A game
     then needs few numbers: t, the points of both teams in regular time; d, the first team less the second, with home court; f and m, the same two for
     the first half alone; h and q, the shares of the points that fall into the first half and each quarter in this competition. From them come all
     markets: a clear favourite makes games higher (d squared), overtime adds half a point in the middle of all games, and a team's own first halves
     count for a fifth. Every constant was read from the seasons before July 2025 and held on the 61,875 games since. */
  var RATED = Object.freeze({ overtime: 0.5, big: 0.2, h1: -0.27, h1Big: 0.19, regular: -0.25, regularBig: 0.3, ownHalf: 0.2, h1Margin: 0.54, h1MarginGame: 0.46, h1MarginOwn: 0.13, q: [-0.04, 0, -0.08, 0.1], qBig: [0.085, 0.075, 0.09, 0.015], q1Margin: 0.285 });
  /* the numbers of one game as the rule below may read them, or null */
  function soundRate(x) {
    if (!x || !fin(x.t) || !fin(x.d) || !fin(x.h)) return null;
    var half = fin(x.f) && fin(x.m), q = Array.isArray(x.q) && x.q.length === 4 && x.q.every(function (v) { return fin(v) && v >= 0 && v <= 1; }) && Math.abs(x.q[0] + x.q[1] + x.q[2] + x.q[3] - 1) <= 0.1;
    return (half || x.f == null && x.m == null) && (q || x.q == null) ? x : Object.assign({}, x, half ? {} : { f: null, m: null }, q ? {} : { q: null });
  }
  function ratedNumbers(x) {
    if (!x || typeof x.t !== "number" || typeof x.d !== "number" || !(x.t > 0) || !isFinite(x.d) || !(x.h > 0 && x.h < 1)) return null;
    var K = RATED, big = x.d * x.d / 100, ft = x.t + K.overtime + K.big * big, h1 = x.h * x.t + K.h1 + K.h1Big * big, m1 = K.h1Margin * x.d, out = {};
    function pair(name, total, margin) { out[name + "_a"] = (total + margin) / 2; out[name + "_b"] = (total - margin) / 2; }
    if (typeof x.f === "number" && typeof x.m === "number" && x.f > 0) { h1 += K.ownHalf * (x.f - h1); m1 = K.h1MarginGame * x.d + K.h1MarginOwn * x.m; }
    out.ft = ft; out.winner = out.handicap = x.d; out.h1 = h1; out.h2 = x.t + K.regular + K.regularBig * big - h1;
    pair("team", ft, x.d); pair("h1_team", h1, m1);
    if (Array.isArray(x.q) && x.q.length === 4) { x.q.forEach(function (share, i) { out["q" + (i + 1)] = share * x.t + K.q[i] + K.qBig[i] * big; }); pair("q1_team", out.q1, K.q1Margin * x.d); }
    return out;
  }
  var RATED_ID = "1." + codeId([RATED, ratedNumbers]);

  /* Design: A coming game is found in the ratings of the day by the last results of both teams: the exact scores of their last four games name a team
     better than any spelling and also tell which one is the home team. Its id, or its competition and start, say where to look. x: { league, startMs,
     ids: [...], a: { own: [...], other: [...] }, b: the same } with the newest results first. Gives the numbers as seen from team A, or null. */
  function ratedGame(file, x) {
    if (!file || file.v !== 1 || !file.leagues || !x || !x.a || !x.b) return null;
    var key = lower(x.league), ids = {}, best = null, tie = false; (x.ids || []).forEach(function (i) { ids[String(i).replace(/^sr:match:/i, "")] = true; });
    function pairs(s) { return (s.own || []).map(function (v, i) { return v + "-" + (s.other || [])[i]; }); }
    function met(last, have) { var pool = have.slice(), n = 0; for (var i = 0; i + 1 < last.length; i += 2) { var at = pool.indexOf(last[i] + "-" + last[i + 1]); if (at >= 0) { pool.splice(at, 1); n++; } } return n; }
    var A = pairs(x.a), B = pairs(x.b);
    Object.keys(file.leagues).forEach(function (ut) {
      var L = file.leagues[ut], mine = (L.keys || []).some(function (k) { return lower(k) === key; });
      (L.games || []).forEach(function (g) {
        var named = ids[String(g[0])] === true; if (!named && !(mine && Math.abs(g[1] * 1000 - x.startMs) <= 36 * 36e5)) return;
        var h = g[10] || [], a = g[11] || [], all = (h.length + a.length) / 2, to = [met(h, A), met(a, B)], fro = [met(h, B), met(a, A)], turned = fro[0] + fro[1] > to[0] + to[1], s = turned ? fro : to, n = s[0] + s[1];
        if (to[0] + to[1] === fro[0] + fro[1] || !(named ? n >= 2 : n >= 3 && n >= 0.6 * all && s[0] > 0 && s[1] > 0)) return;
        var rank = n + (named ? 100 : 0); if (best && rank === best.rank) tie = true; if (best && rank <= best.rank) return; tie = false; best = { rank: rank, g: g, L: L, turned: turned, n: n };
      });
    });
    if (!best || tie) return null;
    var g = best.g, side = best.turned ? -1 : 1, out = { v: file.id, id: g[0], at: file.at, n: g[8], same: best.n, t: g[4], d: side * g[5], f: g[6], m: side * g[7], h: best.L.h }; if (best.L.q) out.q = best.L.q; return out;
  }

  /* Design: The ratings are judged beside the bookmaker's line and the app's own number on every finished game, with the ratings as they stood when the
     app saved its prediction. Their chance is learnt like the honest chance, day by day from earlier games only, and starts from a quarter of the
     difference to the line, because on the past seasons they missed by far less than the live formula. They pass on new games alone: 300 or more, an
     error score below the bookmaker's own chance and below the honest chance of the live formula on the same lines, and picks from 53% on that do not
     win clearly less than called. A pick that wins more than called holds nothing back. Passing alone changes no pick. */
  var RATED_POLICY = Object.freeze({ trustStart: 0.25, play: 0.53, passGames: 300, passGap: 0.02, bars: [0.5, 0.51, 0.52, 0.53, 0.54, 0.55, 0.57] });
  function ratedOf(r) { var n = r.rate ? r.rate.numbers || (r.rate.numbers = ratedNumbers(soundRate(r.rate))) : null, v = n ? n[r.market] : null; return typeof v === "number" && isFinite(v) ? v : null; }
  function ratedRow(r) {
    var v = ratedOf(r), q = v === null ? null : honestRow(r); if (!q) return null;
    var edge = r.market === "handicap" ? v + q.main : v - q.main, side = edge > 0 ? 1 : edge < 0 ? -1 : 0; if (!side || HONEST_TYPES[q.type] !== 1) return null;
    var won = q.miss === null || Math.abs(q.miss) < 1e-9 ? null : side * q.miss > 0 ? 1 : 0;
    return Object.assign(q, { line: q.main, edge: edge, side: side, won: won, wonMain: won, old: null, oldNoPush: false, rated: v, sr: r.rate.id || null, said: r.market === "handicap" || r.baseProjection === null ? null : r.baseProjection - (r.better || 0), actual: r.actual });
  }
  /* the server's rating as of the prediction; where the server could not tell which game it was, the one the app found and saved itself */
  function linkRates(rows, rated) { if (!rated || rated.v !== 1 || !rated.games || !rated.id) return; var id = RATED_ID + "/" + rated.id; rows.forEach(function (r) { var x = r.rate || rated.games[r.eventKey] || (r.appRate && r.appRate.v === id ? r.appRate : null); if (x) r.rate = x; }); }
  function ratedReport(rows, rated, prev, nowMs) {
    if (!rated || rated.v !== 1 || !rated.games || !rated.id) return null;
    /* the server's rating as of the prediction; where the server could not tell which game it was, the one the app found and saved itself */
    var P = RATED_POLICY, id = RATED_ID + "/" + rated.id; linkRates(rows, rated);
    var same = !!(prev && prev.v === id && isMs(prev.sinceMs)), since = same ? prev.sinceMs : nowMs, list = rows.map(ratedRow).filter(Boolean), have = {}, twice = 0;
    /* a game that was saved under two names counts once, with the line that was saved first */
    list = list.sort(function (a, b) { return a.from - b.from || (a.key < b.key ? -1 : 1); }).filter(function (q) { if (!q.sr) return true; var k = q.sr + "|" + q.market; if (have[k]) { twice++; return false; } have[k] = true; q.game = "sr:" + q.sr; return true; });
    var w = honestWalk(list, { nowMs: nowMs, policy: { trustStart: P.trustStart } }), other = {}; honestWalk(honestRows(rows), { nowMs: nowMs }).judged.forEach(function (it) { if (it.row.wonMain !== null) other[it.row.key] = (it.main - it.row.wonMain) * (it.main - it.row.wonMain); });
    function part(items) {
      var s = honestScore(items), v = honestMean(items, function (it) { var o = other[it.row.key]; return o === undefined ? null : (it.p - it.row.won) * (it.p - it.row.won) - o; }), old = honestMean(items, function (it) { var o = other[it.row.key]; return o === undefined ? null : o; });
      return { n: s.n, games: s.games, called: s.called, won: s.won, score: s.score, fairScore: s.fairScore, vsFair: s.vsFair, vsFairSe: s.vsFairSe, formulaN: v.n, formulaScore: round(old.mean, 5), vsFormula: round(v.mean, 5), vsFormulaSe: round(v.se, 5),
        picks: P.bars.map(function (b) { var l = items.filter(function (it) { return it.p >= b; }), m = honestMean(l, function (it) { return it.row.won; }); return { bar: b, n: m.n, games: m.games, won: round(m.mean, 4), wonSe: round(m.se, 4), called: round(mean(l.map(function (it) { return it.p; })), 4) }; }) };
    }
    /* how far the line, the app's own number and the ratings were from the results, and which share of the ratings' difference to the line came true */
    var miss = {}, share = {}, all = [0, 0, 0, 0], sums = {};
    list.forEach(function (q) {
      if (q.miss === null || q.said === null) return; var a = Math.abs(q.miss), b = Math.abs(q.actual - q.said), c = Math.abs(q.actual - q.rated); if (![a, b, c].every(isFinite)) return;
      [miss[q.market] || (miss[q.market] = [0, 0, 0, 0]), all].forEach(function (z) { z[0]++; z[1] += a; z[2] += b; z[3] += c; }); var g = sums[q.game] || (sums[q.game] = [0, 0]); g[0] += q.edge * q.miss; g[1] += q.edge * q.edge;
    });
    function tell(z) { return { n: z[0], line: round(z[1] / z[0], 3), app: round(z[2] / z[0], 3), ratings: round(z[3] / z[0], 3) }; }
    Object.keys(miss).forEach(function (k) { miss[k] = tell(miss[k]); }); var xy = 0, xx = 0, err = 0, ks = Object.keys(sums); ks.forEach(function (k) { xy += sums[k][0]; xx += sums[k][1]; }); ks.forEach(function (k) { var e = sums[k][0] - xy / xx * sums[k][1]; err += e * e; });
    if (xx > 0) share = { part: round(xy / xx, 3), se: round(Math.sqrt(err) / xx, 3), games: ks.length };
    /* the rating the app itself found and saved, beside the one worked out here for the same moment */
    var own = {}, gaps = []; rows.forEach(function (r) { var o = r.appRate, x = r.rate, n = o && x && x !== o && !own[r.eventKey] && o.v === id ? ratedNumbers(soundRate(o)) : null, y = n ? ratedOf(r) === null ? ratedNumbers(x) : x.numbers : null; if (n && y) { own[r.eventKey] = true; gaps.push(Math.max(Math.abs(n.ft - y.ft), Math.abs(n.winner - y.winner))); } });
    /* of the games saved in the last day that the server could rate, how many carry the app's own rating: a silent fault on that way shows here */
    var day = {}, dayFrom = Math.max(nowMs - 864e5, since); rows.forEach(function (r) { if (r.capturedAtMs > dayFrom && r.capturedAtMs <= nowMs && rated.games[r.eventKey]) day[r.eventKey] = day[r.eventKey] || !!r.appRate; }); var dayGames = Object.keys(day), dayOwn = dayGames.filter(function (k) { return day[k]; }).length;
    var app = gaps.length || dayGames.length ? { games: gaps.length, typical: gaps.length ? round(median(gaps), 3) : null, near: gaps.length ? round(gaps.filter(function (v) { return v <= 1; }).length / gaps.length, 4) : null, lastDay: dayGames.length, lastDayOwn: dayOwn } : null;
    /* each market alone: how often the ratings were on the right side of the line, on every line and on the picks */
    var markets = {}; w.judged.forEach(function (it) { (markets[it.row.market] || (markets[it.row.market] = [])).push(it); });
    Object.keys(markets).forEach(function (k) {
      function won(l) { return honestMean(l, function (it) { return it.row.won; }); }
      var l = markets[k], a = won(l), b = won(l.filter(function (it) { return it.p >= P.play; })); markets[k] = { n: a.n, won: round(a.mean, 4), wonSe: round(a.se, 4), picks: b.n, picksWon: round(b.mean, 4) };
    });
    var test = part(w.judged.filter(function (it) { return it.row.from >= since; })), before = part(w.judged.filter(function (it) { return it.row.from < since; })), need = [], pick = test.picks.filter(function (b) { return b.bar === P.play; })[0];
    if (!(test.games >= P.passGames)) need.push(test.games + " of " + P.passGames + " new games");
    if (test.n && !(test.vsFair < 0)) need.push("error score " + round(test.score, 4) + ", must be below the bookmaker's own chance (" + round(test.fairScore, 4) + ")");
    if (test.formulaN && !(test.vsFormula < 0)) need.push("not better than the honest chance of the live formula");
    if (test.n && !(pick.n > 0 && pick.won >= pick.called - P.passGap)) need.push(pick.n ? "picks from " + P.play * 100 + "% on: called " + round(pick.called * 100, 1) + "%, won " + round(pick.won * 100, 1) + "%" : "no pick from " + P.play * 100 + "% on yet");
    var state = need.length ? "TESTING" : "PASSED", from = same ? prev.state : null, history = same && Array.isArray(prev.history) ? prev.history.slice() : [], par = {}, why = state === "PASSED" ? "passed on " + test.games + " new games: error score " + round(test.score, 4) + " (the bookmaker's own chance " + round(test.fairScore, 4) + "); " + pick.n + " picks from " + P.play * 100 + "% on won " + round(pick.won * 100, 1) + "%" : from ? "no longer passes: " + need.join("; ") : "first run of these ratings";
    if (state !== from) history = history.concat([{ atMs: nowMs, from: from, to: state, why: why }]).slice(-20);
    ["trust", "lean", "spread"].forEach(function (k) { par[k] = {}; Object.keys(w.params[k]).forEach(function (m) { par[k][m] = round(w.params[k][m], 3); }); });
    return { v: id, state: state, sinceMs: since, needs: need, rule: { games: P.passGames, gap: P.passGap, play: P.play }, madeAtMs: rated.at || null, games: Object.keys(rated.games).length, sameGameTwice: twice, miss: miss, missAll: all[0] ? tell(all) : null, share: share, markets: markets, app: app, test: test, before: before, params: { v: id, atMs: nowMs, trust: par.trust, lean: par.lean, spread: par.spread }, history: history, past: rated.past || null, changed: state !== from ? { key: "ratings:chance", from: from || "NEW", to: state, why: why } : null };
  }

  function groupBy(rows, keyFn) {
    var g = {};
    rows.forEach(function (r) { var k = keyFn(r); (g[k] || (g[k] = [])).push(r); });
    return g;
  }
