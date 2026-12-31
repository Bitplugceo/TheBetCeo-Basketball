/* PART of new-worker.js. */
function mergeTrackerArchivedPicks(currentArchived = [], incomingArchived = []) {
  const merged = new Map();
  [...currentArchived || [], ...incomingArchived || []].forEach((rawPick) => {
    const pick = ensureTrackedPickKeys(rawPick || {});
    const key = makeTrackedSignature(pick);
    if (!key)
      return;
    if (!merged.has(key)) {
      merged.set(key, pick);
      return;
    }
    const existing = merged.get(key);
    const a = getTrackerPickStamp(pick), b = getTrackerPickStamp(existing), hand = (x) => Math.max(Date.parse(x.manualSettledAt || "") || 0, Date.parse(x.manualReopenedAt || "") || 0), done = (x) => !!x.resultStatus && x.resultStatus !== "pending";
    if (a > b || a === b && (hand(pick) > hand(existing) || hand(pick) === hand(existing) && done(pick) && !done(existing))) {
      merged.set(key, pick);
    }
  });
  return [...merged.values()].sort((a, b) => getTrackerPickStamp(b) - getTrackerPickStamp(a)).slice(0, TRACKER_ARCHIVED_LIMIT);
}
__name(mergeTrackerArchivedPicks, "mergeTrackerArchivedPicks");
function rebuildTrackerStatsForState(state) {
  const active = Array.isArray(state?.activePicks) ? state.activePicks : [];
  const archived = Array.isArray(state?.archivedPicks) ? state.archivedPicks : [];
  const all = [...active, ...archived];
  return {
    total: all.length,
    settled: all.filter((p) => p.resultStatus && p.resultStatus !== "pending").length,
    wins: all.filter((p) => p.resultStatus === "win").length,
    losses: all.filter((p) => p.resultStatus === "loss").length,
    pushes: all.filter((p) => p.resultStatus === "push").length
  };
}
__name(rebuildTrackerStatsForState, "rebuildTrackerStatsForState");
function normalizeTrackerState(raw) {
    const realPick = (p) => p && typeof p === "object" && !Array.isArray(p) && !!(p.signature || p.pickId || p.eventId || p.matchupKey || p.homeTeam || p.marketKey);
  const newest = (list, max) => Array.isArray(list) && list.length > max ? list.filter(realPick).sort((a, b) => getTrackerPickStamp(b) - getTrackerPickStamp(a)) : list;
  if (raw && typeof raw === "object") raw = { ...raw, activePicks: newest(raw.activePicks, TRACKED_PICKS_LIMIT), archivedPicks: newest(raw.archivedPicks, TRACKER_ARCHIVED_LIMIT) };
  const state = {
    activePicks: Array.isArray(raw?.activePicks) ? raw.activePicks.filter(realPick).slice(0, TRACKED_PICKS_LIMIT).map((p) => ensureTrackedPickKeys(p)) : [],
    archivedPicks: Array.isArray(raw?.archivedPicks) ? raw.archivedPicks.filter(realPick).slice(0, TRACKER_ARCHIVED_LIMIT).map((p) => ensureTrackedPickKeys(p)) : [],
    stats: {
      total: Number(raw?.stats?.total) || 0,
      settled: Number(raw?.stats?.settled) || 0,
      wins: Number(raw?.stats?.wins) || 0,
      losses: Number(raw?.stats?.losses) || 0,
      pushes: Number(raw?.stats?.pushes) || 0
    },
    updatedAt: raw?.updatedAt || null
  };
  state.stats = rebuildTrackerStatsForState(state);
  return state;
}
__name(normalizeTrackerState, "normalizeTrackerState");
function mergeTrackerStates(currentState, incomingState) {
  const current = currentState && typeof currentState === "object" ? currentState : {};
  const incoming = incomingState && typeof incomingState === "object" ? incomingState : {};
  const merged = {
    activePicks: mergeTrackerActivePicks(current.activePicks, incoming.activePicks),
    archivedPicks: mergeTrackerArchivedPicks(current.archivedPicks, incoming.archivedPicks),
    stats: { total: 0, settled: 0, wins: 0, losses: 0, pushes: 0 },
    updatedAt: new Date(Math.max(
      getTrackerStateUpdatedAtMs(current),
      getTrackerStateUpdatedAtMs(incoming),
      Date.now()
    )).toISOString()
  };
  const archivedSignatures = new Set(
    merged.archivedPicks.map((p) => makeTrackedSignature(p)).filter(Boolean)
  );
  merged.activePicks = merged.activePicks.filter((p) => {
    const sig = makeTrackedSignature(p);
    return !sig || !archivedSignatures.has(sig);
  });
  merged.stats = rebuildTrackerStatsForState(merged);
  return normalizeTrackerState(merged);
}
__name(mergeTrackerStates, "mergeTrackerStates");
function isTrackerStateMeaningfullyEmpty(state) {
  const active = Array.isArray(state?.activePicks) ? state.activePicks.length : 0;
  const archived = Array.isArray(state?.archivedPicks) ? state.archivedPicks.length : 0;
  const total = Number(state?.stats?.total || 0);
  const settled = Number(state?.stats?.settled || 0);
  return active === 0 && archived === 0 && total === 0 && settled === 0;
}
__name(isTrackerStateMeaningfullyEmpty, "isTrackerStateMeaningfullyEmpty");
