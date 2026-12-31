/* PART of index.html. Inside , piece 3 of 11. */
  /* Design: The points by which a setting moves the number of a market. The app adds exactly this and the learner judges
     exactly this. own: the market's own lists of scores; now: its number without a setting (a quarter moves with its half).
     A setting proven under the old formula (no f) keeps the meaning it was proven with. */
  function settingShift(game, own, market, cfg, now) {
    if (isLive(cfg)) return 0;
    var mk = lower(market), q = /^q([1-4])(_team_[ab])?$/.exec(mk), d = NaN;
    if (cfg.f !== 2) d = own ? coreProjection(own, mk, cfg) - coreProjection(own, mk, OLD_BASELINE) : NaN;
    else {
      var of = q ? (q[1] < 3 ? "h1" : "h2") + (q[2] || "") : mk, live = marketNumber(gameUnder(game, LIVE_BASELINE), null, of);
      d = marketNumber(gameUnder(game, cfg), null, of) - live;
      if (q) d = fin(now) && live > 0 ? d * now / live : NaN;
    }
    return isFinite(d) ? Math.round(clamp(d, -MAX_SHIFT, MAX_SHIFT) * 1000) / 1000 : NaN;
  }
  /* Design: The app adds a correction before the halves are fitted to the full game, so only a part of it is left in the
     end. This is the number the app would have shown with delta more. */
  function replayWith(row, base, delta) {
    var mk = row.market, g = row.game;
    if (!delta) return delta === 0 ? base : NaN;
    if (/^q/.test(mk)) return base + (/_team_/.test(mk) ? delta / 2 : delta);
    var n = rawOf(g);
    if (!n) return base + delta;
    var d0 = {}, d1;
    if (g.form.d) d0 = g.form.d; else if (row.liveShift) d0[mk] = row.liveShift;
    d1 = Object.assign({}, d0); d1[mk] = (d0[mk] || 0) + delta;
    return base + marketNumber(withShift(fitGame(n, d1), g.shift), null, mk) - marketNumber(withShift(fitGame(n, d0), g.shift), null, mk);
  }
