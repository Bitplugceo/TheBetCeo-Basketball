/* PART of index.html. Inside , piece 10 of 11. */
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
    return Object.assign(q, { line: q.main, edge: edge, side: side, won: won, wonMain: won, old: null, oldNoPush: false, rated: v, sr: r.rate.id || null, said: r.market === "handicap" || r.baseProjection === null ? null : r.baseProjection, actual: r.actual });
  }
  /* the server's rating as of the prediction; where the server could not tell which game it was, the one the app found and saved itself */
  function linkRates(rows, rated) { if (!rated || rated.v !== 1 || !rated.games || !rated.id) return; var id = RATED_ID + "/" + rated.id; rows.forEach(function (r) { var x = r.rate || rated.games[r.eventKey] || (r.appRate && r.appRate.v === id ? r.appRate : null); if (x) r.rate = x; }); }
  function ratedReport(rows, rated, prev, nowMs) {
    if (!rated || rated.v !== 1 || !rated.games || !rated.id) return null;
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
