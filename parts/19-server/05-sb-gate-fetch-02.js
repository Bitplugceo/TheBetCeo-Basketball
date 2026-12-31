/* PART of new-worker.js. */
function sbRepRepairBatch(batch, shard) {
  let dirty = false, repaired = 0, mismatches = 0, insufficient = 0, skipped = 0;
  const lg = sbRepNormLg(batch.league);
  const shardLg = shard && typeof shard === "object" ? shard[lg] : null;
  const teams = shardLg && typeof shardLg === "object" && shardLg.t && typeof shardLg.t === "object" ? shardLg.t : null;
  const mkts = Array.isArray(batch.markets) ? batch.markets : [];
  for (const m of mkts) {
    try {
      if (!m || typeof m !== "object") continue;
      if (m.repairedInputs && Number(m.repairedInputs.version) >= SB_REPAIR_VERSION) continue;
      const mk = String(m.marketKey || "").toLowerCase();
      if (!SB_REPAIR_MARKETS.includes(mk)) { skipped++; continue; }
      const capturedAtMs = Number(batch.capturedAtMs), eventDateMs = Number(batch.eventDateMs);
      if (!Number.isFinite(capturedAtMs) || !Number.isFinite(eventDateMs) || capturedAtMs >= eventDateMs) { skipped++; continue; }
      const excludeEventId = lg + "|" + String(batch.eventId || batch.eventKey || "");
      const keyA = sbRepTeamKey(batch.league, batch.teamAId, batch.teamAName);
      const keyB = sbRepTeamKey(batch.league, batch.teamBId, batch.teamBName);
      if (!keyA || !keyB || keyA === keyB) { skipped++; continue; }
      if (!teams) { skipped++; continue; }
      const fA = sbRepRecomputeForm(teams, keyA, capturedAtMs, excludeEventId, SB_REPAIR_WINDOW);
      const fB = sbRepRecomputeForm(teams, keyB, capturedAtMs, excludeEventId, SB_REPAIR_WINDOW);
      if (fA.n < SB_REPAIR_MIN_GAMES || fB.n < SB_REPAIR_MIN_GAMES) { insufficient++; continue; }
      /* the scores the prediction was made with, team by team, as the page's own repair compares them */
      const kept = batch.omegaCtx && batch.omegaCtx.series && batch.omegaCtx.series[mk] || null;
      const dA = kept ? sbRepDelta(kept.aS, fA.games.map(function (g) { return g.scored; })) : null;
      const dB = kept ? sbRepDelta(kept.bS, fB.games.map(function (g) { return g.scored; })) : null;
      const delta = dA == null && dB == null ? null : Math.max(dA || 0, dB || 0);
      const status = delta == null ? "NO_STORED_SERIES" : delta <= SB_REPAIR_TOLERANCE_PTS ? "OK" : "MISMATCH_CORRECTED";
      repaired++;
      if (status === "MISMATCH_CORRECTED") mismatches++;
      m.repairedInputs = {
        version: SB_REPAIR_VERSION,
        at: new Date().toISOString(),
        asOfMs: capturedAtMs,
        window: SB_REPAIR_WINDOW,
        teamA: { key: keyA, scored: fA.games.map(function (g) { return g.scored; }), allowed: fA.games.map(function (g) { return g.allowed; }) },
        teamB: { key: keyB, scored: fB.games.map(function (g) { return g.scored; }), allowed: fB.games.map(function (g) { return g.allowed; }) },
        complete: fA.n >= SB_REPAIR_WINDOW && fB.n >= SB_REPAIR_WINDOW,
        storedComparison: delta == null ? null : { path: "omegaCtx.series." + mk, delta: +delta.toFixed(2) },
        status: status,
        source: "worker_game_index"
      };
      dirty = true;
    } catch (_e) { skipped++; }
  }
  return { dirty: dirty, repaired: repaired, mismatches: mismatches, insufficient: insufficient, skipped: skipped };
}
__name(sbRepRepairBatch, "sbRepRepairBatch");
