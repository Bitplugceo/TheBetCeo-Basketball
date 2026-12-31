/* PART of index.html. */
function bbArchiveCaptureWindowIdentities(pickMeta) {
  const out = { capturedAtMs: Date.now(), A: null, B: null, h2h: null, forEvent: null, sideTeamIds: null, contextMatchesPick: null };
  try {
    if (pickMeta && typeof pickMeta === "object") {
      out.forEvent = pickMeta.eventId == null ? null : String(pickMeta.eventId);
      const st = typeof selectedTeamIds !== "undefined" && selectedTeamIds ? selectedTeamIds : null;
      const sa = st && st.A != null && String(st.A) !== "" ? String(st.A) : null;
      const sb = st && st.B != null && String(st.B) !== "" ? String(st.B) : null;
      out.sideTeamIds = { A: sa, B: sb };
      const ph = pickMeta.homeId != null && String(pickMeta.homeId) !== "" ? String(pickMeta.homeId) : null;
      const pa = pickMeta.awayId != null && String(pickMeta.awayId) !== "" ? String(pickMeta.awayId) : null;
      if (sa && sb && ph && pa) out.contextMatchesPick = (sa === ph && sb === pa) || (sa === pa && sb === ph);
    }
  } catch (_eId) {}
  try {
    const root = typeof AppState !== "undefined" && AppState.context && AppState.context.data ? AppState.context.data : null;
    [ "A", "B" ].forEach(side => {
      const ov = root && root[side] && root[side].overall;
      if (!ov) return;
      out[side] = {
        eventIds: Array.isArray(ov.eventIds5) ? ov.eventIds5.slice(0, 20).map(v => v == null ? null : String(v)) : [],
        overall: Array.isArray(ov.overallGameRows5) ? ov.overallGameRows5.slice(0, 20).map(bbArchiveRowIdentity).filter(Boolean) : [],
        venueHome: Array.isArray(ov.homeGameRows5) ? ov.homeGameRows5.slice(0, 20).map(bbArchiveRowIdentity).filter(Boolean) : [],
        venueAway: Array.isArray(ov.awayGameRows5) ? ov.awayGameRows5.slice(0, 20).map(bbArchiveRowIdentity).filter(Boolean) : []
      };
    });
  } catch (_e) {}
  try {
    const gate = Array.isArray(window.__h2hGateRows) ? window.__h2hGateRows : [];
    out.h2h = {
      n: Number(window.__bbAutoH2H && window.__bbAutoH2H.n || gate.length),
      sameCompetitionCount: Number(window.__bbAutoH2H && window.__bbAutoH2H.sameCompetitionCount || 0),
      games: gate.slice(0, 20).map(e => ({
        eventId: String(e && (e.eventId || e.id) || ""),
        ts: e && e.ts || null,
        aFT: e ? _bbArchiveScore(e.aFT) : null,
        bFT: e ? _bbArchiveScore(e.bFT) : null
      })).filter(g => g.eventId)
    };
  } catch (_e2) {}
  return out;
}
function bbArchiveBuildPickRecord(p) {
  if (!p || typeof p !== "object") return null;
  const sig = String(p.signature || p.pickId || "");
  if (!sig) return null;
  return {
    schema: BB_ARCHIVE_SCHEMA_PICK,
    signature: sig,
    pickId: p.pickId || null,
    archivedAt: new Date().toISOString(),
    event: {
      eventId: p.eventId || null,
      eventDate: p.eventDate || null,
      league: p.league || null,
      competitionId: p.competitionId == null ? null : String(p.competitionId),
      tournamentId: p.tournamentId == null ? null : String(p.tournamentId)
    },
    market: {
      marketKey: p.marketKey || null,
      line: p.line == null ? null : p.line,
      pick: p.originalPredictionText || p.predictionText || p.pick || null,
      side: p.side || null,
      edgePct: bbStrictFinite(p.edgePct) ? Number(p.edgePct) : null,
      resultStatus: p.resultStatus || "pending"
    },
    config: {
      configFingerprint: p.configFingerprint || p.snapshot && p.snapshot.configFingerprint || null,
      dataSnapshotId: p.dataSnapshotId || p.snapshot && p.snapshot.dataSnapshotId || null,
      capturedAt: p.snapshot && p.snapshot.capturedAt || null,
      resolved: p.resolvedConfig || null
    },
    snapshot: p.snapshot || null,
    windowIdentities: p.windowIdentities || null,
    reproducible: !!(p.windowIdentities && p.resolvedConfig && p.windowIdentities.contextMatchesPick === true)
  };
}
