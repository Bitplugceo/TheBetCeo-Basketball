/* PART of index.html. Inside , piece 4 of 11. */
  function rawOf(g) { return g && g.form ? g.raw || (g.raw = rawNumbers(g.form, g.series, LIVE_BASELINE)) : null; }
  /* The number the app would have shown for this pick with this setting in place of the one it used. */
  function deltaReplay(row, cfg) {
    var base = row.baseProjection;
    if (base === null) return NaN;
    base += (row.madeBy || 0);
    var used = row.liveShift || 0, d = settingShift(row.game, row.series, row.market, cfg, base - (/_team_/.test(row.market) ? used / 2 : used));
    return isFinite(d) ? replayWith(row, base, d - used) : NaN;
  }

  /* Design: Every pick carries the version of the formula that made it: a number, and a code made from the formula's own
     text, so no change of it can go unseen. 1 was the plain average of a team's own attack and the other defence, until
     16 Dec 2026, 20:26 UTC. 2 counted the whole distance of both from the league's average team, until 22 Dec 2026.
     3 counts 0.6 of that distance: the strength with the smallest misses in every market over 158,638 past games. */
  function codeId(parts) {
    return hash32(parts.map(function (f) { return (typeof f === "string" ? f : typeof f === "function" ? String(f) : JSON.stringify(f)).replace(/\/\*[\s\S]*?\*\//g, "").replace(/\s+/g, ""); }).join("|")).toString(36);
  }
  /* Design: What was left out of that code: every number and function here plays a part too. The last word is the code of their text of today, so nothing that was
     learnt is lost now, and any change of them from now on makes a new version. */
  function plus(id, more, known) { var c = codeId(more); return c === known ? id : id + "." + c; }
  var FORMULA_NO = 5, FORMULA_ID = FORMULA_NO + "." + codeId([LIVE_BASELINE, teamPoints, h2hWeight, fitGame, withShift, marketNumber, recencyBlendMean]);
  FORMULA_ID = plus(FORMULA_ID, [rawNumbers, withAverages, gameUnder, settingShift, replayWith, MAX_SHIFT], "objv8w");
  var OLD_FORMULA = Object.freeze(Object.assign({}, LIVE_BASELINE, { g: 0.5 })), SECOND_FORMULA = Object.freeze(Object.assign({}, LIVE_BASELINE, { g: 1 })), OLD_UNTIL_MS = Date.UTC(2026, 11, 16, 20, 26), LIVE_FROM_MS = Date.UTC(2026, 11, 16, 20, 29);
  /* the pick's number is the average of 6,000 simulated games, so luck alone moves it by up to about 0.6 */
  var PERIODS = ["ft", "h1", "h2"], SAME_POINTS = 0.75, SAME_FORMULA = 0.05;
  function formOf(b) { var f = b && b.omegaCtx && b.omegaCtx.form; return f && typeof f === "object" && f.ft && teamPoints(f.ft) ? Object.assign({}, f, { ft: soundInputs(f.ft), h1: soundInputs(f.h1), h2: soundInputs(f.h2) }) : null; }
  function median(a) { var s = a.filter(isFinite).sort(function (x, y) { return x - y; }), n = s.length; return n ? (n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2) : NaN; }
  function averagesOf(s) { return s ? [s.aS, s.bA, s.bS, s.aA].map(function (a) { return recencyBlendMean(a.slice(0, LIVE_BASELINE.window), LIVE_BASELINE.lam); }) : null; }

  /* Design: A game saved with its inputs is replayed exactly. For an older game the inputs are put together from its saved
     lists: the four averages, the league average the saved numbers show, and the games against each other. Only the
     difference between two settings is taken from such a game, never its number. Every pick of a game gets
       replayable: a setting may be judged on it
       again: the number the formula gives for it, only for a game saved with its inputs
       madeBy: what this version gives more than the version that made the pick. */
  function completeGames(rows) {
    var level = {}, games = [];
    function at(lg, p) { return level[lg + "|" + p] || (level[lg + "|" + p] = { own: [], live: [], any: [] }); }
    rows.forEach(function (r) {
      var g = r.game;
      if (!g) return;
      if (!g.seen) { g.seen = 1; games.push(g); }
      if (PERIODS.indexOf(r.market) < 0) return;
      if (g.form) { if (g.form[r.market] && g.form[r.market].b > 0) at(r.league, r.market).own.push(g.form[r.market].b); return; }
      var v = averagesOf(g.series[r.market]);
      if (!v || !v.every(isFinite)) return;
      var sum = v[0] + v[1] + v[2] + v[3], P = r.baseProjection === null ? NaN : r.baseProjection - (r.liveShift || 0);
      at(r.league, r.market).any.push(sum / 4);
      if (r.capturedAtMs >= LIVE_FROM_MS && isFinite(P)) at(r.league, r.market).live.push((sum - P) / 2);
    });
    function base(lg, p) { var l = level[lg + "|" + p]; return !l ? NaN : l.own.length >= 5 ? median(l.own) : l.live.length >= 8 ? median(l.live) : l.any.length >= 5 ? median(l.any) : NaN; }
    games.forEach(function (g) {
      delete g.seen;
      if (g.form) { checkFormula(g); return; }
      if (!(g.capturedAtMs < OLD_UNTIL_MS || g.capturedAtMs >= LIVE_FROM_MS)) return;
      var form = { guess: true };
      PERIODS.forEach(function (p) {
        var s = g.series[p], v = averagesOf(s), b = base(g.league, p);
        if (!v || !v.every(isFinite) || !(b > 0)) return;
        var q = form[p] = { v: v, b: b, c: p === "ft" ? 30 : 15 }, m = Math.min(s.aH.length, s.bH.length, 10);
        if (m >= 3) q.h = [mean(s.aH.slice(0, m)), mean(s.bH.slice(0, m)), 0.35, 0.75 * m / (m + 5), p === "ft" ? 16 : 11, 0.12, 2.5];
      });
      /* a game without its inputs is older than formula 3 */
      if (form.ft) { g.form = form; g.formula = g.capturedAtMs < OLD_UNTIL_MS ? OLD_FORMULA : SECOND_FORMULA; }
    });
    rows.forEach(function (r) {
      var g = r.game, base0 = r.baseProjection, q = /^q([1-4])(_team_[ab])?$/.exec(r.market);
      r.replayable = false;
      /* a quarter without a line is worked out in another way than the simulated half */
      if (!g || !g.form || base0 === null || TOTAL_MARKETS.indexOf(r.market) < 0 || q && r.line === null) return;
      if (!g.form.guess) {
        var again = marketNumber(withShift(g.fitted, g.shift), g.form.s, r.market);
        if (!isFinite(again)) return;
        r.again = again;
        if (g.ownFormula) r.replayable = g.sameFormula && Math.abs(again - base0) <= SAME_POINTS;
        else { r.madeBy = again - base0; r.replayable = true; }
        return;
      }
      var of = q ? (q[1] < 3 ? "h1" : "h2") + (q[2] || "") : r.market, live = marketNumber(gameUnder(g, LIVE_BASELINE), null, of);
      if (!(live > 0)) return;
      var then = g.formula ? marketNumber(gameUnder(g, g.formula), null, of) : live;
      if (g.formula) r.madeBy = q ? base0 * (live / then - 1) : live - then;
      if (!q) r.guessMiss = base0 - (r.liveShift || 0) - marketNumber(withShift(gameUnder(g, g.formula || LIVE_BASELINE), g.shift), null, of);
      r.replayable = isFinite(r.madeBy || 0) && (q ? true : Math.abs(r.guessMiss) <= 0.08 * base0);
    });
    return rows;
  }
  /* The app calls these two in every run: the first keeps the inputs of the three periods, the second adds what proven
     settings changed (d), the six numbers before the simulation (n), the quarter shares (s) and the points per team the
     simulation added (k). The result is saved with the game. */
  function digits(v) { return fin(v) ? Number(v.toPrecision(7)) : null; }
  function formOfRun(ft, h1, h2) {
    function inputs(r) {
      var q = soundInputs(r && r.formula), p = q ? teamPoints(q) : null;
      return p && isFinite(p.a + p.b) ? { v: q.v.map(digits), b: digits(q.b), c: q.c, x: q.x && (q.x[0] || q.x[1]) ? q.x.map(digits) : undefined, h: q.h ? q.h.map(digits) : undefined, y: q.y && (q.y[0] || q.y[1]) ? q.y.map(digits) : undefined, i: q.i ? q.i.map(digits) : undefined } : null;
    }
    var f = inputs(ft);
    return f ? { v: FORMULA_ID, ft: f, h1: inputs(h1), h2: inputs(h2) } : null;
  }
