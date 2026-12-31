/* PART of index.html. Inside , piece 5 of 11. */

  function rowWin(r) { return r.result === "WIN" ? 1 : r.result === "LOSS" ? 0 : null; }

  function sideOutcome(r) {
    if (r.line === null || r.actual === null || r.edge === null || r.edge === 0) return null;
    if (r.market === "handicap") { var both = r.actual + r.line; return Math.abs(both) < 1e-9 ? "PUSH" : (r.edge > 0) === (both > 0) ? "WIN" : "LOSS"; }
    if (TOTAL_MARKETS.indexOf(r.market) < 0) return null;
    if (r.actual === r.line) return "PUSH";
    var over = r.edge > 0;
    return (over === (r.actual > r.line)) ? "WIN" : "LOSS";
  }

  var THRESHOLD_GRID = [0,0.5,1,1.5,2,2.5,3,3.5,4,4.5,5,5.5,6,6.5,7,7.5,8,9,10,12];
  /* Design (owner's yes of 31 December 2026 to the plan, decision 8): a play with a real price counts by its money: a win earns the price less the stake, a loss costs the stake, a push nothing. So 55% at 1.70
     is a loss and 35% at 3.20 is a gain. A play without a saved price counts as before: a win (1 - m) / m, a loss -1, where m is the minimum win rate. A market is opened only by moneyProof below: real prices alone. */
  var MIN_WIN_RATE = 0.55;
  var WIN_SCORE = (1 - MIN_WIN_RATE) / MIN_WIN_RATE;
  /* the price of the side that is judged, or null: a moved line has another price, and a price of the other side says nothing */
  function paidOf(r) { var o = Number(r && r.paid), s = String(r && r.side || "").toUpperCase(), up = s === "OVER" || s === "TEAM_A" || s === "A", down = s === "UNDER" || s === "TEAM_B" || s === "B"; return o > 1 && o < 100 && r.bufferedLine === undefined && (up && r.edge > 0 || down && r.edge < 0) ? o : null; }
  function lineScore(o, paid) { return o === "WIN" ? paid > 1 ? paid - 1 : WIN_SCORE : o === "LOSS" ? -1 : 0; }
  /* what the plays from an edge of t up to an edge of below brought back at their real prices. Games count together, both halves of the time must stand above the stake */
  var MONEY_NEED = 1146;
  function moneyProof(rows, t, below) {
    var by = {}, list = []; rows.forEach(function (r) { var e = Math.abs(r.edge), o = sideOutcome(r), paid = paidOf(r); if (!(e >= t && e < below) || !o || paid === null) return; var g = by[r.eventKey]; if (!g) { g = by[r.eventKey] = { t: r.eventMs, s: 0, n: 0 }; list.push(g); } g.s += o === "PUSH" ? 1 : o === "WIN" ? paid : 0; g.n++; });
    var sum = function (l) { var n = 0, s = 0; l.forEach(function (g) { n += g.n; s += g.s; }); return { n: n, back: n ? s / n : NaN }; }, all = sum(list), v = 0; list.forEach(function (g) { v += Math.pow(g.s - all.back * g.n, 2); });
    var se = all.n ? Math.sqrt(v) / all.n : NaN; list.sort(function (a, b) { return a.t - b.t; }); var h = list.length >> 1, one = sum(list.slice(0, h)), two = sum(list.slice(h));
    return { n: all.n, need: MONEY_NEED, back: round(100 * all.back, 1), se: round(100 * se, 1), halves: [round(100 * one.back, 1), round(100 * two.back, 1)], ok: all.n >= MONEY_NEED && all.back - 1.645 * se > 1 && one.back > 1 && two.back > 1 };
  }

  function policyStats(rows, t) {
    var w = 0, l = 0, p = 0, total = 0, perEv = {};
    rows.forEach(function (r) {
      if (Math.abs(r.edge) < t) return;
      var o = sideOutcome(r);
      if (!o) return;
      if (o === "PUSH") { p++; return; }
      if (o === "WIN") w++; else l++;
      var ret = lineScore(o, paidOf(r)), e = perEv[r.eventKey] || (perEv[r.eventKey] = { s: 0, n: 0 });
      total += ret; e.s += ret; e.n++;
    });
    var n = w + l;
    return { t: t, n: n, wins: w, losses: l, pushes: p, hitRate: n ? w / n : NaN, total: total, score: n ? total / n : NaN, perEventReturns: Object.keys(perEv).sort().map(function (k) { return perEv[k].s / perEv[k].n; }) };
  }

  var GATECLASS_TYPE = { PLAY: "PLAY", THRESHOLD_BLOCK: "THRESHOLD", AUTO_PAUSE: "AUTO_PAUSE", GRADE_BLOCK: "GRADE", MARGIN_BLOCK: "MARGIN", FORM_H2H_BLOCK: "FORM_H2H", SAFETY_OR_DATA_BLOCK: "DATA_INVALID", INPUT_OR_SIDE_MISSING: "MISSING_INPUT", OTHER_NO_PLAY: "OTHER" };
  var CATEGORY_TYPE = { MEETINGS_FORM: "FORM_H2H", AUTO_PAUSE: "AUTO_PAUSE", THRESHOLD: "THRESHOLD", GRADE: "GRADE", DATA_QUALITY: "DATA_INVALID", SETTLEMENT: "DATA_INVALID", MARKET_INTEGRITY: "DATA_INVALID", IDENTITY: "IDENTITY_INVALID", LINE_MISSING: "MISSING_INPUT", DISABLED_SCOPE: "LEAGUE_INELIGIBLE", BRAIN_VETO: "OTHER_SAFETY", VOLATILITY: "OTHER_SAFETY", INJURY: "OTHER_SAFETY" };
  function decisionType(r) {
    if (!r.gateOk) return r.quality === STATUS.QUARANTINED || r.quality === STATUS.UNREPAIRABLE ? "DATA_INVALID" : "IDENTITY_INVALID";
    if (r.leagueAllowed === false) return "LEAGUE_INELIGIBLE";
    if (r.gateClass && Object.prototype.hasOwnProperty.call(GATECLASS_TYPE, r.gateClass)) return GATECLASS_TYPE[r.gateClass];
    if (r.decision !== "NO PLAY") return "PLAY";
    return CATEGORY_TYPE[categorizeReason(r.reason).id] || "OTHER";
  }
  function thresholdEligible(r) { var t = decisionType(r); return t === "PLAY" || t === "THRESHOLD" || t === "AUTO_PAUSE"; }
  /* Design: a pick moved to a safer ladder line is judged on the main line it was decided on; the moved line is a
     separate, fixed policy. */
  function decisionView(r) {
    if (!r.buffer) return r;
    var b = r.buffer;
    return Object.assign({}, r, { line: b.mainLine, edge: b.mainEdge, bufferedLine: r.line });
  }
  function policyMetrics(rows, t) {
    var w = 0, l = 0, p = 0, total = 0, peak = 0, run = 0, dd = 0, byLeague = Object.create(null), byMonth = Object.create(null), act = { n: 0, wins: 0, losses: 0 }, cf = { n: 0, wins: 0, losses: 0, autoPaused: 0 };
    rows.slice().sort(function (a, b) { return a.eventMs - b.eventMs || (a.key < b.key ? -1 : 1); }).forEach(function (r) {
      if (!(Math.abs(r.edge) >= t)) return;
      var o = sideOutcome(r);
      if (!o) return;
      if (o === "PUSH") { p++; return; }
      var win = o === "WIN", ret = lineScore(o, paidOf(r)), side = win ? "wins" : "losses";
      var lg = byLeague[r.league] || (byLeague[r.league] = { plays: 0, wins: 0, losses: 0 });
      var mo = new Date(r.eventMs).toISOString().slice(0, 7), mm = byMonth[mo] || (byMonth[mo] = { plays: 0, wins: 0, losses: 0 });
      if (win) w++; else l++;
      lg.plays++; lg[side]++; mm.plays++; mm[side]++;
      /* Design: a pick that was really played is kept apart from one that was not (threshold NO PLAY, auto-paused pick) */
      var dt = decisionType(r), part = dt === "PLAY" ? act : cf;
      part.n++; part[side]++;
      if (dt === "AUTO_PAUSE") cf.autoPaused++;
      total += ret; run += ret; peak = Math.max(peak, run); dd = Math.max(dd, peak - run);
    });
    var n = w + l, ci = wilson(w, n);
    return { threshold: t, plays: n, wins: w, losses: l, pushes: p, winRate: n ? round(w / n, 4) : null, winRateCI: [round(ci[0], 4), round(ci[1], 4)], minWinRate: MIN_WIN_RATE, score: round(total, 2), scorePerPlay: n ? round(total / n, 4) : null, maxDrawdown: round(dd, 2), byLeague: byLeague, byMonth: byMonth,
      basis: "line results only: recorded plays plus counterfactual (unplayed) opportunities, scored against a minimum win rate of " + round(MIN_WIN_RATE * 100, 1) + "%",
      recordedPlays: act, counterfactualOpportunities: cf };
  }

