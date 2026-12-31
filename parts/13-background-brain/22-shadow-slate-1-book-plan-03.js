/* PART of index.html. Inside bbShadowSlateInstall, piece 1 of 2. */
/* LOCKED NOTE #68: chosen by the owner, see LOCKED-NOTES.md. */
    var rank = (/^(main line|line moved|new result|time is up)$/.test(due) ? 2 : 0) + (hold[league] ? 1 : 0), near = ts - now <= SOON_FIRST_MS, part = out[(near ? "soon" : "") + rank + league] || (out[(near ? "soon" : "") + rank + league] = { league: league, rank: near ? -1 : rank, near: near, games: [] });
    part.games.push({ cloudId: cloudId, recId: known.length ? known.slice().sort(BBCompact.better).pop().id : "", startMs: ts, home: home, away: away, why: due, fromDay: Math.round((dayOf - day0) / 86400000) });
  });
  var order = Object.keys(out).map(function (k) { out[k].games.sort(function (a, b) { return a.startMs - b.startMs; }); return out[k]; });
  /* LOCKED NOTE #2: chosen by the owner, see LOCKED-NOTES.md. */
  /* the owner's order: the NBA first */
  function nbaFirst(p) { return lk(p.league) === "nba" ? 0 : 1; }
  order.sort(function (a, b) { return nbaFirst(a) - nbaFirst(b) || a.rank - b.rank || (a.near && b.near ? a.games[0].startMs - b.games[0].startMs : 0) || a.games.length - b.games.length || a.games[0].startMs - b.games[0].startMs || a.league.localeCompare(b.league); });
  log("List of games: " + events.length + " events, " + (status.gamesInWindow || 0) + " games in the window, " + status.skippedAlreadyCaptured + " already predicted, " + (status.skippedJustTried || 0) + " tried a short time ago, " + order.length + " leagues to open; due: " + JSON.stringify(reasons) + "; the server's list " + (index ? "holds " + index.length : "was not read") + ", the again list " + (againList ? "holds " + Object.keys(againList.ids).length : "was not read"));
  return order;
}
/* Design: one league at a time, soonest game first, so its feeds are loaded once and each game is uploaded when done. A league may stand twice in the plan: its new games, and later on those to be predicted once more. */
async function predictPlan(plan, deadline, budget, nearWorkerCap) {
  var ls = document.getElementById("leagueSelect"), sel = document.getElementById("fixtureSelect"), left = plan.reduce(function (n, p) { return n + p.games.length; }, 0);
  save();
  for (var pi = 0; pi < plan.length && budget > 0; pi++) {
    var league = plan[pi].league, L = status.leagues[league], day = null, t0 = Date.now();
    if (Date.now() > deadline) { status.stoppedByTimeBudget = true; status.gamesNotReached = left; break; }
    if (nearWorkerCap()) { status.stoppedByWorkerBudget = true; status.gamesNotReached = left; break; }
    if (!OPT.dryRun) { ls.value = league; ls.dispatchEvent(new Event("change", { bubbles: true })); await sleep(800); }
    for (var gi = 0; gi < plan[pi].games.length && budget > 0; gi++) {
      var g = plan[pi].games[gi];
      if (Date.now() > deadline) { status.stoppedByTimeBudget = true; status.gamesNotReached = left; break; }
      if (nearWorkerCap()) { status.stoppedByWorkerBudget = true; status.gamesNotReached = left; break; }
      left--;
      if (OPT.dryRun) { status.games.push({ league: league, id: g.cloudId, cloudId: g.cloudId, home: g.home, away: g.away, startMs: g.startMs, why: g.why, outcome: "DRY_RUN" }); continue; }
      try { if (g.fromDay !== day) { await loadDay(league, g.fromDay); day = g.fromDay; } } catch (e) { L.errors++; status.errors.push(league + " fixtures: " + e.message); day = null; continue; }
      var opt = Array.prototype.find.call(sel.options, function (o) {
        if (!o || !o.value) return false;
        if (g.cloudId && (o.dataset.cloudbetEventId === g.cloudId || o.value === g.cloudId)) return true;
        return sameGame(g.home, g.away, g.startMs, { eventDateMs: optionStartMs(o), homeTeam: o.dataset.home, awayTeam: o.dataset.away, league: league }, league);
      });
      if (!opt) { L.errors++; status.errors.push(league + ": " + g.home + " v " + g.away + " is not in the match list"); continue; }
      if (optionStartMs(opt) - Date.now() < OPT.minLeadMs) { status.skippedStarted = (status.skippedStarted || 0) + 1; continue; }
      if (alreadyCaptured(opt.value)) { status.skippedAlreadyCaptured++; continue; }
      budget--;
      await predictAndUpload(league, { id: String(opt.value), cloudId: g.cloudId, recId: g.recId, why: g.why, startMs: optionStartMs(opt), home: opt.dataset.home || g.home, away: opt.dataset.away || g.away }, L);
    }
    L.ms += Date.now() - t0;
  }
  if (left > 0 && status.gamesNotReached == null) status.gamesNotReached = left;
  await finishSlate();
}
