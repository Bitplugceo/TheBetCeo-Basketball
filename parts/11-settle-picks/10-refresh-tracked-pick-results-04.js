/* PART of index.html. */
const _explicitVoid = typeof bbSettleExplicitVoid === "function" && bbSettleExplicitVoid(pick, competition);
if (apiFinal || forceSettle && bbEarlySure(pick.eventId, _mk, competition, pick.league) || _explicitVoid) {
const settled = settleTrackedPickFromCompetition(pick, competition, !apiFinal);
g_settlementDebugLog.set(_dbgKey, {
pick: `${pick.homeTeam} vs ${pick.awayTeam} · ${pick.marketKey}`,
eventId: pick.eventId,
status: settled && settled !== "pending" ? `✅ SETTLED: ${settled.toUpperCase()}` : `⚠️ GAME FINAL BUT SETTLED=${settled}`,
apiFinal: apiFinal,
clock: clock,
period: period,
stateName: stateName,
statusName: statusName,
settled: settled,
actual: pick.actualScore,
line: pick.lineAtPick || pick.line,
ts: bbFmt12Time(new Date, true)
});
if (bbIsCommitSafeSettlementStatus(settled) && pick.resultStatus !== settled) {
pick.resultStatus = settled;
pick.settledAt = (new Date).toISOString();
pick.settlementSource = apiFinal || _explicitVoid ? "api" : "api_period";
pick.settledVersion = ENGINE_MODEL_VERSION;
pick.updatedAt = pick.settledAt;
changed = true;
changedPicks.push(pick);
if (!eventStillHasPendingPicks(pick.eventId, pick)) {
g_liveGameStatus.delete(pick.eventId);
}
trackerDebug("auto-settled pick", {
eventId: pick.eventId,
market: pick.marketKey,
result: settled,
actual: pick.actualScore,
line: pick.lineAtPick || pick.line
});
}
} else {
g_settlementDebugLog.set(_dbgKey, {
pick: `${pick.homeTeam} vs ${pick.awayTeam} · ${pick.marketKey}`,
eventId: pick.eventId,
status: `⏳ NOT FINAL`,
apiFinal: apiFinal,
clock: clock,
period: period,
stateName: stateName,
statusName: statusName,
settled: null,
actual: null,
line: pick.lineAtPick || pick.line,
ts: bbFmt12Time(new Date, true)
});
const _liveMeta = isEspnCompetitionLive(competition && competition.status);
if (pick.eventId) bbLiveRemember(pick.eventId, competition);
const _isLiveNow = !!_liveMeta.live;
if (_isLiveNow && pick.eventId) {
const _isHalf = !!_liveMeta.half;
const _existingLive = g_liveGameStatus.get(pick.eventId);
const _rlCompetitors = competition?.competitors || [];
const _rlHome = _rlCompetitors.find(c => c.homeAway === "home");
const _rlAway = _rlCompetitors.find(c => c.homeAway === "away");
const _rlHomeScore = _rlHome ? bbLiveScoreValue(_rlHome.score) : null;
const _rlAwayScore = _rlAway ? bbLiveScoreValue(_rlAway.score) : null;
const _sameClock = !!_existingLive && Number(_existingLive.period || 0) === Number(period || 0) && _existingLive.clock === (_isHalf ? "HALF" : String(clock || ""));
if (!(_sameClock && _existingLive._expiredAt && Date.now() - _existingLive._expiredAt > 5 * 60 * 1e3)) {
g_liveGameStatus.set(pick.eventId, {
clockSource: typeof isKblAutoFetchLeague === "function" && isKblAutoFetchLeague(pick.league || "") ? "last-play" : undefined,
period: Number(period || 0),
clock: _isHalf ? "HALF" : String(clock || ""),
statusName: String(statusName || ""),
league: pick.league || "",
capturedAt: Date.now(),
clockFrozen: false,
homeScore: _rlHomeScore,
awayScore: _rlAwayScore,
_expiredAt: _sameClock ? _existingLive._expiredAt ?? null : null
});
}
const _regPeriods = getLeagueRegulationPeriods(pick.league || "");
const _periodDone = isPickPeriodComplete(pick.marketKey, Number(period || 0), _isHalf, false, _regPeriods, clock, [ statusName, competition?.status?.type?.description, competition?.status?.type?.shortDetail ].filter(Boolean).join(" "));
