"use strict";
/* Design: The questions behind the honest chance, asked of the finished games. It prints totals only: no team, no game, no
   pick. It changes nothing; the learner's read-only run prints it. */
const path = require("path");
const E = require(path.join(__dirname, "..", "shared", "bb-evidence-engine.js"));
const r3 = v => Number.isFinite(v) ? Math.round(v * 1000) / 1000 : null;
/* The two formula changes of 16 Dec 2026 (commits 5cf04f4 and 1db8198): opponent-adjusted totals, rest and home court. */
const FORMULA_CHANGE_MS = Date.UTC(2026, 11, 16, 20, 29);

/* share of the edge that came true, with its error counted per game; the usual lean of each market is taken out */
function slope(list, groupOf) {
  const g = groupOf || (q => q.market), m = {}, games = {};
  const pts = list.filter(q => q.miss !== null).map(q => { const s = E.HONEST_SPREAD[q.market]; return { q, k: g(q), x: q.edge / s, y: Math.max(-2.5, Math.min(2.5, q.miss / s)) }; });
  pts.forEach(p => { const a = m[p.k] || (m[p.k] = [0, 0, 0]); a[0]++; a[1] += p.x; a[2] += p.y; });
  let sxx = 0, sxy = 0;
  pts.forEach(p => { const a = m[p.k]; p.x -= a[1] / a[0]; p.y -= a[2] / a[0]; sxx += p.x * p.x; sxy += p.x * p.y; });
  if (!(sxx > 0)) return { n: pts.length, trust: null };
  const b = sxy / sxx;
  pts.forEach(p => { games[p.q.game] = (games[p.q.game] || 0) + p.x * (p.y - b * p.x); });
  return { n: pts.length, games: Object.keys(games).length, trust: r3(b), se: r3(Math.sqrt(Object.values(games).reduce((t, v) => t + v * v, 0)) / sxx) };
}
function winRate(list) {
  const w = list.filter(q => q.won !== null), s = E.honestMean(w.map(q => ({ row: q })), it => it.row.won);
  return { n: s.n, games: s.games, won: r3(s.mean), se: r3(s.se) };
}
const by = (list, fn) => list.reduce((o, q) => { const k = fn(q); if (k != null) (o[k] || (o[k] = [])).push(q); return o; }, {});
const table = (list, fn, val) => { const g = by(list, fn); return Object.keys(g).sort().reduce((o, k) => { o[k] = val(g[k]); return o; }, {}); };

function lab(rows, nowMs) {
  const all = rows.map(E.honestRow).filter(Boolean), list = E.honestRows(rows), done = list.filter(q => q.miss !== null), games = by(done, q => q.game), leagues = by(done, q => q.league), size = {};
  Object.keys(leagues).forEach(l => { size[l] = new Set(leagues[l].map(q => q.game)).size; });
  const lean = table(list, q => q.market, l => l.reduce((t, q) => t + q.edge, 0) / l.length), z = q => Math.abs(q.edge - lean[q.market]) / E.HONEST_SPREAD[q.market];
  const both = l => Object.assign(slope(l), { rate: winRate(l) });
  const out = {
    rowsWithLineAndEdge: all.length, usable: list.length, finished: done.length, games: Object.keys(games).length, leagues: Object.keys(leagues).length,
    signOfHandicap: (() => { const h = all.filter(q => q.market === "handicap" && q.play); return { n: h.length, sideFitsEdge: h.filter(q => (q.edge > 0 ? 1 : -1) === q.side).length }; })(),
    byType: table(all, q => q.type, both),
    byMarket: table(done, q => q.market, l => { const m = l.map(q => q.miss).sort((a, b) => a - b), e = l.map(q => q.edge), n = l.length, me = e.reduce((a, b) => a + b, 0) / n;
      return Object.assign(both(l), { lean: r3(me), edgeSd: r3(Math.sqrt(e.reduce((t, v) => t + (v - me) * (v - me), 0) / n)), missMean: r3(m.reduce((a, b) => a + b, 0) / n), missMedian: r3(n % 2 ? m[n >> 1] : (m[n / 2 - 1] + m[n / 2]) / 2), aboveLine: r3(l.filter(q => q.miss > 0).length / Math.max(1, l.filter(q => q.miss !== 0).length)) }); }),
    pooled: both(done), leaguesTakenOut: slope(done, q => q.market + "|" + q.league),
    betweenLeagues: slope(done.map(q => { const l = done.filter(o => o.market === q.market && o.league === q.league); return Object.assign({}, q, { edge: l.reduce((t, o) => t + o.edge, 0) / l.length }); })),
    plays: both(done.filter(q => q.play)), notPlayed: both(done.filter(q => !q.play)),
    byEdgeSize: table(done, q => z(q) < 0.25 ? "a <0.25" : z(q) < 0.5 ? "b 0.25-0.5" : z(q) < 0.75 ? "c 0.5-0.75" : z(q) < 1 ? "d 0.75-1" : "e >1", both),
    byFormula: table(done, q => (["ft", "h1", "h2"].includes(q.market) ? "totals " : "other ") + (q.from < FORMULA_CHANGE_MS ? "before 16 Dec" : "since 16 Dec"), both),
    byLeagueSize: table(done, q => size[q.league] >= 100 ? "100+ games" : size[q.league] >= 30 ? "30-99" : size[q.league] >= 10 ? "10-29" : "under 10", both),
    byMonth: table(done, q => new Date(q.at).toISOString().slice(0, 7), both),
    newGamesPerDay: table(done.filter(q => q.from > (nowMs || Date.now()) - 8 * 864e5), q => new Date(q.at).toISOString().slice(0, 10), l => [new Set(l.map(q => q.game)).size, l.length, l.filter(q => q.play).length])
  };
  /* every real pick, also of the markets without an honest chance of their own: [picks, with one, won, lost, old chance] */
  const old = r => r.oldChance !== null && r.oldChance !== undefined ? r.oldChance : r.winProbability, real = rows.filter(r => r.decision !== "NO PLAY" && (r.result === "WIN" || r.result === "LOSS")), hcpOf = by(rows.filter(r => r.market === "handicap" && r.line !== null && r.edge !== null), r => r.eventKey);
  out.realPicks = table(real, r => r.market, l => { const p = l.map(old).filter(v => v > 0 && v <= 1); return [l.length, l.filter(r => { const q = E.honestRow(r); return !!q && q.won !== null; }).length, l.filter(r => r.result === "WIN").length, l.filter(r => r.result === "LOSS").length, r3(p.reduce((a, b) => a + b, 0) / p.length)]; });
  out.winnerAndTotal = { picks: real.filter(r => r.market === "w_ou").length, withHandicapLine: real.filter(r => r.market === "w_ou" && hcpOf[r.eventKey]).length };
  const rep = E.honestReport(rows, null, nowMs); out.report = { before: rep.before, everyLine: rep.everyLine, bars: rep.bars, learntFrom: rep.learntFrom, trust: Object.fromEntries(Object.entries(rep.params.trust).filter(([k]) => !k.includes("|"))), lean: rep.params.lean };
  out.ways = {};
  [["start values only", { marketSd: 0, leagueSd: 0, lean: 0 }], ["one trust", { marketSd: 0, leagueSd: 0 }], ["per market", { leagueSd: 0 }], ["per market, no lean", { leagueSd: 0, lean: 0 }], ["per market and league", {}],
    ["wider markets", { marketSd: 0.2 }], ["edge cap 0.25", { edgeCap: 0.25 }], ["edge cap 0.5", { edgeCap: 0.5 }], ["edge cap 0.75", { edgeCap: 0.75 }], ["half-life 30 days", { halfLifeDays: 30 }]].forEach(([name, policy]) => {
    const w = E.honestWalk(list, { nowMs, policy }), t = {};
    Object.keys(w.params.trust).filter(k => !k.includes("|")).forEach(k => { t[k] = r3(w.params.trust[k]); });
    out.ways[name] = { all: E.honestScore(w.judged), plays: E.honestScore(w.judged.filter(x => x.row.play)), trust: t };
    if (name === "per market and league") { out.spread = Object.fromEntries(Object.entries(w.params.spread).map(([k, v]) => [k, r3(v)])); out.leagueTrust = Object.keys(w.params.trust).filter(k => k.includes("|")).length; }
  });
  /* how many groups were looked at: among many, a few always look good by luck */
  out.cellsCompared = ["byType", "byMarket", "byEdgeSize", "byFormula", "byLeagueSize", "byMonth"].reduce((n, k) => n + Object.keys(out[k] || {}).length, 0);
  return out;
}
module.exports = { lab, slope };
