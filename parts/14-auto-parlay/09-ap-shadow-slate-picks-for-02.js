/* PART of index.html. Inside , piece 8 of 15. */
async function apFillReady() {
  var dk = dayKeyOf(S.cfg.day), todo = [], n = 0, i;
  try { await window.bbAutoPicks.toMainLine(); } catch (_ml) {}
  if (S.run.forgot) return 0;
  scopeGames(dk).forEach(function (g) {
    if (g.status === "pending" || !(Number(startMs(g)) > Date.now() + 60000)) return;
    var s = apShadowSlatePicksFor(g, true);
    if (s && s.shadow === false && apNoAnswer(g)) s = apShadowSlatePicksFor(g, "ready");
    if (apReadyBeats(g, s) || s && g.src === "shadow" && g.pub !== apPub(g)) todo.push([ g, s ]); else if (!s && g.light && window.bbReady && window.bbReady.state.made) delete S.games[g.key];
  });
  apSeedShadowGamesForDay(dk, true);
  pendingFor(dk).forEach(function (g) {
    if (g.__shadowFastCandidate !== true) return;
    var own = apTrackedPicksFor(g), s = own || apShadowSlatePicksFor(g, true);
    if (s) todo.push([ g, s, !!own ]);
  });
  for (i = 0; i < todo.length && !ctx.running && !S.run.forgot; i++) {
    var g = todo[i][0], s = todo[i][1];
    delete g.__shadowFastCandidate;
    delete g.light;
    g.src = todo[i][2] ? "tracked" : "shadow";
    g.shadowBatchId = s.batchId || "";
    g.shadowCapturedAtMs = s.capturedAtMs || 0;
    g.pub = apPub(g);
    var tag = engineRule.tag();
        await apFinishGame(g, s.picks, s.meta);
        if (tag !== engineRule.tag()) apWaitAgain(g);
        n++;
    if (n % 20 === 0) await sleep(0);
  }
  if (n) save(true);
  render();
  return n;
}
/* one chosen match on the main page: its ready prediction as { at, picks: [{ market, pick, win, grade }], none: [market, …] }, or null */
function apReadyOf(g) {
  var s = apShadowSlatePicksFor(g, true);
  if (!s || s.shadow === false) return null;
  var held = [], all = bestOfGame(s.picks, s.meta).alts.filter(function (c) { return !candidateRejectReason(c, g, {}, Date.now()) && !bbH2HHides(c); }), seen = {};
  var picks = all.filter(function (c) { var k = String(c.marketKey); if (seen[k]) return false; seen[k] = 1; return true; }).map(function (c) { return { market: marketLabel(c, g), pick: pickLabel(c, g), win: Number(c.win), grade: c.grade || "", note: c.lineNoteLong || "" }; });
  s.picks.forEach(function (p) { if (p.heldPick) held.push(marketName(p) + ": " + p.noPlayReason); });
  var none = s.picks.filter(function (p) { return !p.heldPick && isFinite(usedLine(p)) && !seen[canonicalParlayMarketKey(p)]; }).map(function (p) { return marketName(p); });
  return { at: s.capturedAtMs, broken: s.broken, picks: picks, held: held, none: none.filter(function (v, i) { return none.indexOf(v) === i; }) };
}
async function apProcessShadowFastQueue(dayKey) {
  var queue = Object.freeze(pendingFor(dayKey).filter(function (g) { return g && g.status === "pending" && g.__shadowFastCandidate === true; }));
  if (!queue.length) return 0;
  bbApLog("INFO", "precomputed shadow queue ready — no fixture, stats or market-line fetch required", { day: dayKey, games: queue.length });
  for (var i = 0; i < queue.length && ctx.want; i++) {
    var g = queue[i];
    if (!g || g.status !== "pending") continue;
    var t0 = Date.now();
    var turns = "";
    try { turns = await predictOne(g); } catch (e) { setErr(g, e && e.message || e); }
    if (g.status === "pending" && (turns === "again" || !ctx.want)) continue;
    delete g.__shadowFastCandidate;
    if (g.status === "pending") {
      g.status = "error";
      g.err = g.err || "Verified shadow prediction could not be applied";
    }
    save();
    renderLive();
    bbApLog(g.status === "play" ? "INFO" : "WARN", "precomputed shadow game populated", {
      position: i + 1, total: queue.length, league: g.league, home: g.home, away: g.away,
      status: g.status, source: g.src || "", ms: Date.now() - t0
    });
  }
  return queue.length;
}
/* show: only to fill the table. After "Forget all predictions" nothing is shown until Predict is tapped or leagues are chosen (S.run.forgot); leagues chosen then show what the background run has ready, and Predict analyses such games anew. */
