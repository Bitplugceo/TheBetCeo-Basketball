/* PART of index.html. */
const livePendingPicks = [];
pendingPicks.forEach(sp => {
const lp = _liveByKey.get(makeTrackerActiveMergeKey(sp));
if (!lp || _seenLive.has(lp)) return;
if (lp.resultStatus && lp.resultStatus !== "pending") return;
_seenLive.add(lp);
livePendingPicks.push(lp);
});
livePendingPicks.forEach(pick => {
const data = eventMap.get(`${typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(pick.league || "") : String(pick.league || "").toLowerCase().trim()}:${pick.eventId}`);
const competition = data?.header?.competitions?.[0];
const _dbgKey = `${pick.league}:${pick.eventId}:${pick.marketKey}`;
if (!data) {
g_settlementDebugLog.set(_dbgKey, {
pick: `${pick.homeTeam} vs ${pick.awayTeam} · ${pick.marketKey}`,
eventId: pick.eventId,
status: "❌ NO API RESPONSE",
apiFinal: false,
clock: null,
period: null,
settled: null,
actual: null,
line: pick.lineAtPick || pick.line,
ts: bbFmt12Time(new Date, true)
});
return;
}
if (!competition) {
g_settlementDebugLog.set(_dbgKey, {
pick: `${pick.homeTeam} vs ${pick.awayTeam} · ${pick.marketKey}`,
eventId: pick.eventId,
status: "❌ NO COMPETITION IN RESPONSE",
apiFinal: false,
clock: null,
period: null,
settled: null,
actual: null,
line: pick.lineAtPick || pick.line,
ts: bbFmt12Time(new Date, true)
});
return;
}
const apiFinal = bbIsCompetitionFinalStatus(competition);
const clock = competition?.status?.displayClock;
const period = competition?.status?.period;
const stateName = competition?.status?.type?.state;
const statusName = competition?.status?.type?.name;
const _regPeriodsForSettle = getLeagueRegulationPeriods(pick.league || "");
const _clockZero = clock === "0.0" || clock === "0:00";
const _atRegEnd = _clockZero && (_regPeriodsForSettle === 2 || _regPeriodsForSettle === 4) && Number(period) >= _regPeriodsForSettle;
const _mk = String(pick.marketKey || "").toLowerCase();
const _isPartialMkt = _mk === "h1" || _mk === "h1_team_a" || _mk === "h1_team_b";
const forceSettle = _atRegEnd && _isPartialMkt && (typeof isPickPeriodComplete !== "function" || isPickPeriodComplete(pick.marketKey, Number(period || 0), String(statusName || "").toUpperCase().includes("HALFTIME"), !!apiFinal, _regPeriodsForSettle, clock, [ statusName, competition?.status?.type?.description, competition?.status?.type?.shortDetail ].filter(Boolean).join(" ")) !== false);
