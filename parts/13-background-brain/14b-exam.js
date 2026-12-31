/* PART of index.html. Inside , piece 10b of 11. */

  /* Design: The exam. On every run the learner looks back at what the page really said before the games: the chance beside
     each pick, held against what came. A game counts only when it was saved before it began and its result is known. For each
     market and league: said and came, the error score beside the bookmaker's own chance, how far its line, our number and
     our number pulled to the line missed, and what 100 brought back at the price that was shown. It changes nothing by
     itself; it says where the chances are not honest. */
  var EXAM_VERSION = "BB-EXAM-V1", EXAM_POLICY = Object.freeze({ days: 30, minPicks: 300, gap: 0.03, sure: 2, worseDays: 7 });
  function examRows(rows, judged) {
    var by = new Map(rows.map(function (r) { return [r.key, r]; }));
    return judged.map(function (it) {
      var r = by.get(it.row.key), w = r ? r.winProbability : null, push = r && r.pushProbability || 0;
      if (!r || !(it.row.from < it.row.at)) return null;
      return { row: { game: it.row.game, won: it.row.won }, league: r.league, market: r.market, at: r.eventMs, play: it.row.play, on: r.honestOn, said: w > 0 && w <= 1 && push < 1 ? Math.min(1, w / (1 - push)) : null, fair: it.fair,
        paid: r.paid > 1 ? r.paid : null, line: it.row.miss === null ? null : Math.abs(it.row.miss), number: it.row.miss === null ? null : Math.abs(it.row.miss - it.row.edge), pulled: it.row.miss === null ? null : Math.abs(it.row.miss - it.trust * it.row.edge) };
    }).filter(Boolean);
  }
  function examBlock(items) {
    var P = items.filter(function (x) { return x.play && x.said !== null; }), sq = function (p, y) { return (p - y) * (p - y); }, m = function (l, f, d) { var v = honestMean(l, f); return round(v.mean, d == null ? 4 : d); };
    var gap = honestMean(P, function (x) { return x.said - x.row.won; }), worse = honestMean(P, function (x) { return sq(x.said, x.row.won) - sq(x.fair, x.row.won); }), priced = P.filter(function (x) { return x.paid; }), back = honestMean(priced, function (x) { return x.row.won ? x.paid : 0; });
    return { lines: items.length, line: m(items, function (x) { return x.line; }, 3), number: m(items, function (x) { return x.number; }, 3), pulled: m(items, function (x) { return x.pulled; }, 3),
      picks: P.length, games: gap.games, said: m(P, function (x) { return x.said; }), came: m(P, function (x) { return x.row.won; }), gap: round(gap.mean, 4), gapSe: round(gap.se, 4), score: m(P, function (x) { return sq(x.said, x.row.won); }, 5), fairScore: m(P, function (x) { return sq(x.fair, x.row.won); }, 5), worse: round(worse.mean, 5), worseSe: round(worse.se, 5),
      priced: priced.length, back: round(100 * back.mean, 1), backSe: round(100 * back.se, 1) };
  }
  function examReport(rows, judged, prev, nowMs) {
    var E = EXAM_POLICY, DAY = 86400000, all = examRows(rows, judged), last = all.filter(function (x) { return x.at > nowMs - E.days * DAY; }), on = last.filter(function (x) { return x.on; }), grown = on.filter(function (x) { return x.play && x.said !== null; }).length >= E.minPicks; if (grown) last = on; /* once the honest chance has enough picks of its own, only they are examined */
    var group = function (f) { var o = {}; last.forEach(function (x) { var k = f(x); (o[k] || (o[k] = [])).push(x); }); return o; };
    var markets = {}, table = {}, alarms = [], old = prev && prev.v === EXAM_VERSION && prev.worse || {}, worse = {}, M = group(function (x) { return x.market; }), T = group(function (x) { return x.league + "|" + x.market; });
    Object.keys(M).sort().forEach(function (k) { markets[k] = examBlock(M[k]); });
    Object.keys(T).sort().forEach(function (k) { var b = examBlock(T[k]); if (b.picks >= 10) table[k] = [b.picks, b.said, b.came, b.score, b.fairScore, b.line, b.number, b.pulled, b.priced, b.back]; });
    var month = examBlock(last), bins = [];
    [["*", month]].concat(Object.keys(markets).map(function (k) { return [k, markets[k]]; })).forEach(function (a) {
      var k = a[0], b = a[1]; if (b.picks < E.minPicks) return;
      if (b.gap > E.gap && b.gap > E.sure * b.gapSe) alarms.push({ market: k, kind: "TOO_HIGH", why: "said " + round(100 * b.said, 1) + "%, came " + round(100 * b.came, 1) + "% of " + b.picks + " picks" });
      if (!(b.worse > E.sure * b.worseSe)) return;
      worse[k] = isMs(old[k]) ? old[k] : nowMs;
      if (nowMs - worse[k] >= E.worseDays * DAY) alarms.push({ market: k, kind: "WORSE_THAN_THE_LINE", why: "error score " + b.score + ", the bookmaker's own chance " + b.fairScore + ", for " + E.worseDays + " days or more" });
    });
    for (var i = 0; i < 20; i++) { var l = last.filter(function (x) { return x.play && x.said !== null && Math.min(19, Math.floor(x.said * 20 + 1e-9)) === i; }); if (l.length) { var s = examBlock(l); bins.push({ from: i / 20, to: (i + 1) / 20, n: s.picks, said: s.said, came: s.came }); } }
    return { v: EXAM_VERSION, atMs: nowMs, rule: E, night: examBlock(all.filter(function (x) { return x.at > nowMs - DAY - COMPLETION_BOUND_MS; })), month: month, own: examBlock(on), onlyOwn: grown, before: examBlock(all.filter(function (x) { return !(x.at > nowMs - E.days * DAY); })), markets: markets, table: table, bins: bins, alarms: alarms, worse: worse };
  }
