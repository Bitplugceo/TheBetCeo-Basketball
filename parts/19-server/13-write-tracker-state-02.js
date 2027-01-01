/* PART of new-worker.js. */
function ensureTrackedPickKeys(pick = {}) {
  const next = { ...pick };
  if (typeof BB_REGRADE_PRICE_FIELDS !== "undefined") BB_REGRADE_PRICE_FIELDS.forEach((k) => { delete next[k]; });
  next.homeTeam = next.homeTeam || "\u2014";
  next.awayTeam = next.awayTeam || "\u2014";
  next.homeTeamKey = next.homeTeamKey || normalizeTeamName(next.homeTeam);
  next.awayTeamKey = next.awayTeamKey || normalizeTeamName(next.awayTeam);
  next.matchupKey = next.matchupKey || makeTrackedMatchupKey(next);
  next.marketKey = next.marketKey || "other";
  next.marketName = next.marketName || "\u2014";
  next.side = String(next.side || "").toLowerCase();
  next.inputSource = next.inputSource || "unknown";
  next.isLock = !!next.isLock;
  next.confidence = next.confidence || "";
  next.confidenceGrade = String(next.confidenceGrade || next.confidence || next?.diagnostics?.confidenceGrade || "").toUpperCase();
  next.resultStatus = String(next.resultStatus || "pending").toLowerCase();
  next.modelVersion = normalizeModelVersion(next.modelVersion);
  next.createdAt = next.createdAt || ( new Date()).toISOString();
  next.signature = next.signature || makeTrackedSignature(next);
  return next;
}
__name(ensureTrackedPickKeys, "ensureTrackedPickKeys");
function getTrackerPickStamp(pick) {
  return Date.parse(pick?.updatedAt || "") || Date.parse(pick?.settledAt || "") || Date.parse(pick?.createdAt || "") || Date.parse(pick?.eventDate || "") || 0;
}
__name(getTrackerPickStamp, "getTrackerPickStamp");
function getTrackerStateUpdatedAtMs(state) {
  return Date.parse(state?.updatedAt || "") || 0;
}
__name(getTrackerStateUpdatedAtMs, "getTrackerStateUpdatedAtMs");
function isBetterLineForSide(side, nextLine, savedLine) {
  const next = Number(nextLine);
  const saved = Number(savedLine);
  if (!Number.isFinite(next) || next <= 0)
    return false;
  if (!Number.isFinite(saved) || saved <= 0)
    return true;
  if (side === "over")
    return next < saved;
  if (side === "under")
    return next > saved;
  return false;
}
__name(isBetterLineForSide, "isBetterLineForSide");
function makeTrackerActiveMergeKey(pick = {}) {
  const safe = ensureTrackedPickKeys(pick);
  return makeTrackedSignature(safe);
}
__name(makeTrackerActiveMergeKey, "makeTrackerActiveMergeKey");
function choosePreferredActivePick(existingPick, incomingPick) {
  const current = ensureTrackedPickKeys(existingPick || {});
  const incoming = ensureTrackedPickKeys(incomingPick || {});
  const currentStatus = String(current.resultStatus || "pending").toLowerCase();
  const incomingStatus = String(incoming.resultStatus || "pending").toLowerCase();
  if (incomingStatus === "pending" && currentStatus !== "pending")
    return current;
  if (currentStatus === "pending" && incomingStatus !== "pending")
    return incoming;
  const sameSide = String(current.side || "") === String(incoming.side || "");
  if (sameSide && ["over", "under"].includes(String(current.side || "").toLowerCase())) {
    if (isBetterLineForSide(current.side, incoming.line, current.line))
      return incoming;
    if (isBetterLineForSide(current.side, current.line, incoming.line))
      return current;
  }
  const incomingStamp = getTrackerPickStamp(incoming);
  const currentStamp = getTrackerPickStamp(current);
  if (incomingStamp !== currentStamp)
    return incomingStamp > currentStamp ? incoming : current;
  const incomingEdge = Math.abs(Number(incoming.edgePct || 0));
  const currentEdge = Math.abs(Number(current.edgePct || 0));
  if (incomingEdge !== currentEdge)
    return incomingEdge > currentEdge ? incoming : current;
  return current;
}
__name(choosePreferredActivePick, "choosePreferredActivePick");
function mergeTrackerActivePicks(currentActive = [], incomingActive = []) {
  const merged = new Map();
  [...currentActive || [], ...incomingActive || []].forEach((rawPick) => {
    const pick = ensureTrackedPickKeys(rawPick || {});
    const key = makeTrackerActiveMergeKey(pick) || makeTrackedSignature(pick);
    if (!key)
      return;
    if (!merged.has(key)) {
      merged.set(key, pick);
      return;
    }
    merged.set(key, choosePreferredActivePick(merged.get(key), pick));
  });
  return [...merged.values()].sort((a, b) => getTrackerPickStamp(b) - getTrackerPickStamp(a)).slice(0, TRACKED_PICKS_LIMIT);
}
__name(mergeTrackerActivePicks, "mergeTrackerActivePicks");
