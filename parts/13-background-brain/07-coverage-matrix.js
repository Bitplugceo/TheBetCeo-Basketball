/* PART of index.html. Inside , piece 3 of 11. */


  function tierOf(nVerifiedEvents) {
    if (nVerifiedEvents >= TIERS.promotion) return "PROMOTION_READY";
    if (nVerifiedEvents >= TIERS.research) return "RESEARCH_READY";
    return "COLLECTING";
  }

  function coverageMatrix(rows) {
    var scopes = {};
    function bucket(key, league, comp, market) {
      return scopes[key] || (scopes[key] = {
        scope: key, league: league, competitionId: comp, market: market,
        rows: 0, events: {}, settledEvents: {}, verifiedSettledEvents: {},
        play: 0, noPlay: 0, wins: 0, losses: 0, pushes: 0,
        withLine: 0, l5Complete: 0, l5Only: 0,
        verified: 0, partial: 0, quarantined: 0, unrepairable: 0, disabledScopeRows: 0
      });
    }
    var reasonTotals = {};
    rows.forEach(function (r) {
      [["league", r.league + "|*|" + r.market, r.league, null]].concat(r.competitionId == null || r.competitionId === "" ? [] : [["comp", r.league + "|" + r.competitionId + "|" + r.market, r.league, r.competitionId]]).forEach(function (lv) {
        var s = bucket(lv[1], lv[2], lv[3], r.market);
        s.rows++;
        s.events[r.eventKey] = 1;
        if (r.decision === "NO PLAY") s.noPlay++; else s.play++;
        if (r.line !== null) s.withLine++;
        if (r.seriesDepth >= WINDOW) s.l5Complete++;
        else if (r.seriesDepth >= 5) s.l5Only++;
        if (!r.leagueAllowed) s.disabledScopeRows++;
        s[{ VERIFIED: "verified", PARTIAL: "partial", QUARANTINED: "quarantined", UNREPAIRABLE: "unrepairable" }[r.quality]]++;
        if (r.settled) {
          s.settledEvents[r.eventKey] = 1;
          if (r.quality === STATUS.VERIFIED) s.verifiedSettledEvents[r.eventKey] = 1;
          if (r.decision !== "NO PLAY") {
            if (r.result === "WIN") s.wins++; else if (r.result === "LOSS") s.losses++; else s.pushes++;
          }
        }
      });
      (r.qualityReasons || []).forEach(function (q) { reasonTotals[q] = (reasonTotals[q] || 0) + 1; });
    });
    var list = Object.keys(scopes).sort().map(function (k) {
      var s = scopes[k];
      var ve = Object.keys(s.verifiedSettledEvents).length;
      return {
        scope: s.scope, level: s.competitionId === null && /\|\*\|/.test(s.scope) ? "league" : "competition",
        league: s.league, competitionId: s.competitionId, market: s.market,
        rows: s.rows, uniqueEvents: Object.keys(s.events).length, settledEvents: Object.keys(s.settledEvents).length,
        verifiedSettledEvents: ve, play: s.play, noPlay: s.noPlay, wins: s.wins, losses: s.losses, pushes: s.pushes,
        withLine: s.withLine, l5Complete: s.l5Complete, l5Only: s.l5Only,
        verified: s.verified, partial: s.partial, quarantined: s.quarantined, unrepairable: s.unrepairable,
        disabledScopeRows: s.disabledScopeRows, tier: tierOf(ve)
      };
    });
    var uniq = {}, settledUniq = {}, verifiedSettledUniq = {};
    rows.forEach(function (r) {
      uniq[r.eventKey] = 1;
      if (r.settled) settledUniq[r.eventKey] = 1;
      if (r.settled && r.quality === STATUS.VERIFIED) verifiedSettledUniq[r.eventKey] = 1;
    });
    var byStatus = rows.reduce(function (a, r) { a[r.quality] = (a[r.quality] || 0) + 1; return a; }, {});
    var results = { graded: 0, withNumber: 0, readBack: 0 };
    rows.forEach(function (r) {
      if (!r.result) return;
      results.graded++;
      if (r.actual !== null) results.withNumber++;
      if (r.actualFrom) results.readBack++;
    });
    results.numberRate = results.graded ? round(results.withNumber / results.graded, 4) : null;
    return {
      totals: {
        rows: rows.length, uniqueEvents: Object.keys(uniq).length,
        settledEvents: Object.keys(settledUniq).length, verifiedSettledEvents: Object.keys(verifiedSettledUniq).length,
        byStatus: byStatus, qualityReasonCounts: reasonTotals, results: results
      },
      tiers: TIERS,
      scopes: list
    };
  }

