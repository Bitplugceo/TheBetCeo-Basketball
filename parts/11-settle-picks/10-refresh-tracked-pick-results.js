/* PART of index.html. */
/* Design: the same game's summary asked at the same moment by two refreshes (background and raid) is asked once; a good answer stands for ten seconds, as in the fetch cache. */
const _bbSummaryOnce = new Map;
async function refreshTrackedPickResults(stageCtx) {
/* Design: The background predictor cannot save the tracker, so it never asks for the results of tracked picks. */
if (window.__bbShadowRun === true) return;
try {
if (stageCtx && stageCtx.signal && stageCtx.signal.aborted) return;
if (typeof bbTmBackfillGameScores === "function") {
if (stageCtx && stageCtx.skipBackfill) {} else if (stageCtx) await bbTmBackfillGameScores({
signal: stageCtx.signal,
force: true
});
}
} catch (_tmBf) {
if (stageCtx) throw _tmBf;
}
try {
const active = Array.isArray(g_trackerState.activePicks) ? g_trackerState.activePicks : [];
const archived = Array.isArray(g_trackerState.archivedPicks) ? g_trackerState.archivedPicks : [];
const allBuckets = [ ...active, ...archived ];
if (!allBuckets.length) {
renderTrackedPicks();
return;
}
let changed = false;
const changedPicks = [];
const _askNow = Date.now();
const pendingPicks = allBuckets.filter(p => p && p.eventId && (!p.resultStatus || p.resultStatus === "pending") && isTrackerSupportedLeague(p.league) && bbTrackerResultDue(p, _askNow, !!stageCtx));
pendingPicks.forEach(p => g_bbResultAskedAt.set(String(p.eventId), _askNow));
const earlyPicks = bbEarlyToCheck(allBuckets, _askNow), askPicks = pendingPicks.concat(earlyPicks, bbFinalToCheck(allBuckets, _askNow));
if (askPicks.length) {
const realOf = await bbRealGameIds(askPicks);
if (stageCtx && stageCtx.signal && stageCtx.signal.aborted) return;
const eventEntries = [ ...new Map(askPicks.map(p => {
if (!/^\d+$/.test(String(p.eventId || "")) && /^sr:match:/.test(String(p.eventId || ""))) {
const real = realOf(p) || {}, us = typeof isUsEspnLeague === "function" && isUsEspnLeague(p.league), espnBase = us && real.espn ? getTrackedLeagueApiBase(p.league) : "";
const entry = espnBase ? { source: "espn", base: espnBase, askId: real.espn } : real.sr ? { source: "sr", askId: real.sr } : null;
return entry ? [ `${typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(p.league || "") : String(p.league || "").toLowerCase().trim()}:${p.eventId}`, Object.assign(entry, { league: p.league, eventId: p.eventId }) ] : null;
}
if (typeof isIncrowdEuroAutoFetchLeague === "function" && isIncrowdEuroAutoFetchLeague(p.league)) {
return [ `${typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(p.league || "") : String(p.league || "").toLowerCase().trim()}:${p.eventId}`, {
source: "incrowd",
league: p.league,
eventId: p.eventId
} ];
}
if (typeof isKblAutoFetchLeague === "function" && isKblAutoFetchLeague(p.league)) {
return [ `${typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(p.league || "") : String(p.league || "").toLowerCase().trim()}:${p.eventId}`, {
source: "kbl",
league: p.league,
eventId: p.eventId
} ];
}
if (typeof isSportradarAutoFetchLeague === "function" && isSportradarAutoFetchLeague(p.league) && /^\d+$/.test(String(p.eventId || ""))) {
return [ `${typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(p.league || "") : String(p.league || "").toLowerCase().trim()}:${p.eventId}`, {
source: "sr",
league: p.league,
eventId: p.eventId
} ];
}
if (typeof bbIsGenericSrFallbackLeague === "function" && bbIsGenericSrFallbackLeague(p.league) && /^\d+$/.test(String(p.eventId || ""))) {
return [ `${typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(p.league || "") : String(p.league || "").toLowerCase().trim()}:${p.eventId}`, {
source: "sr",
league: p.league,
eventId: p.eventId
} ];
}
const base = getTrackedLeagueApiBase(p.league);
if (!base) return null;
if (!/^\d+$/.test(String(p.eventId || ""))) return null;
return [ `${typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(p.league || "") : String(p.league || "").toLowerCase().trim()}:${p.eventId}`, {
source: "espn",
base: base,
league: p.league,
eventId: p.eventId
} ];
}).filter(Boolean)).values() ];
const _rdPool = bbRdLimiter(BB_RD_FETCH_POOL);
const eventResults = await Promise.all(eventEntries.map(entry => (entry.source === "espn" ? _rdPool : fn => fn())(async () => {
if (entry.source === "sr") {
let competition = null;
try {
competition = await fetchSportradarCompetitionForEvent(entry.league, entry.askId || entry.eventId);
} catch (_eSr) {
competition = null;
}
return [ `${typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(entry.league || "") : String(entry.league || "").toLowerCase().trim()}:${entry.eventId}`, competition ? {
header: {
competitions: [ competition ]
},
_sr: true
} : null ];
}
if (entry.source === "incrowd") {
let competition = null;
try {
if (typeof fetchIncrowdEuroCompetitionForEvent === "function") {
competition = await fetchIncrowdEuroCompetitionForEvent(entry.league, entry.eventId);
}
/* Design: a game the league's own list did not show is saved under Sportradar's number, and its score is asked for there */
if (!competition && /^\d{7,9}$/.test(String(entry.eventId))) competition = await fetchSportradarCompetitionForEvent(entry.league, entry.eventId);
} catch (_eInc) {
competition = null;
}
const data = competition ? {
header: {
competitions: [ competition ]
},
_incrowd: true
} : null;
return [ `${typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(entry.league || "") : String(entry.league || "").toLowerCase().trim()}:${entry.eventId}`, data ];
}
if (entry.source === "kbl") {
let competition = null;
try {
if (typeof fetchKblCompetitionForEvent === "function") {
competition = await fetchKblCompetitionForEvent(entry.league, entry.eventId);
}
if (!competition && /^\d{7,9}$/.test(String(entry.eventId))) competition = await fetchSportradarCompetitionForEvent(entry.league, entry.eventId);
} catch (_eKbl) {
competition = null;
}
const data = competition ? {
header: {
competitions: [ competition ]
},
_kbl: true
} : null;
return [ `${typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(entry.league || "") : String(entry.league || "").toLowerCase().trim()}:${entry.eventId}`, data ];
}
const url = `${entry.base}/summary?event=${entry.askId || entry.eventId}&_=${Date.now()}`;
const _sumKey = entry.base + "/summary?event=" + (entry.askId || entry.eventId), _sumHit = _bbSummaryOnce.get(_sumKey);
if (_sumHit && (_sumHit.p || Date.now() - _sumHit.at < 1e4)) return [ `${typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(entry.league || "") : String(entry.league || "").toLowerCase().trim()}:${entry.eventId}`, _sumHit.p ? await _sumHit.p : _sumHit.data ];
let data = null;
let _rdNetErr = false;
const _rdDirect = async () => {
const _directCtrl = new AbortController;
const _directTimer = setTimeout(() => _directCtrl.abort(), 5e3);
try {
const res = await fetch(url, {
cache: "no-store",
mode: "cors",
signal: _directCtrl.signal
});
if (res.ok) return await res.json();
if (res.status >= 500) _rdNetErr = true;
throw new Error("Direct fetch failed");
} catch (e) {
if (e && e.name === "TypeError") _rdNetErr = true;
throw e;
} finally {
clearTimeout(_directTimer);
}
};
const _sumWork = (async () => {
try {
return await _rdDirect();
} catch (err) {
let d = await proxyFetch(url, 4e3).catch(() => null);
if (d == null && _rdNetErr) {
await new Promise(r => setTimeout(r, 300));
d = await _rdDirect().catch(() => null);
}
return d;
}
})();
_bbSummaryOnce.set(_sumKey, { p: _sumWork, at: Date.now() });
data = await _sumWork;
if (data && data.header && data.header.competitions && data.header.competitions[0]) _bbSummaryOnce.set(_sumKey, { data: data, at: Date.now() }); else if ((_bbSummaryOnce.get(_sumKey) || {}).p === _sumWork) _bbSummaryOnce.delete(_sumKey);
return [ `${typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(entry.league || "") : String(entry.league || "").toLowerCase().trim()}:${entry.eventId}`, data ];
})));
if (stageCtx && stageCtx.signal && stageCtx.signal.aborted) return;
const eventMap = new Map(eventResults);
{
const _anyAnswer = eventResults.some(r => r && r[1]?.header?.competitions?.[0]);
eventResults.forEach(r => {
if (!r) return;
const c = r[1]?.header?.competitions?.[0];
if (c) BB_RESULT_SEEN.set(r[0], { at: Date.now() }); else if (_anyAnswer && !(BB_RESULT_SEEN.get(r[0])?.at > 0)) BB_RESULT_SEEN.set(r[0], { at: 0 });
});
}
/* Design: the same final corrects the pick and the learner's record of the game. */
new Map(earlyPicks.map(p => [ `${typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(p.league || "") : String(p.league || "").toLowerCase().trim()}:${p.eventId}`, String(p.eventId) ])).forEach((id, key) => {
const c = eventMap.get(key)?.header?.competitions?.[0];
if (c && bbIsCompetitionFinalStatus(c) && window.settlePendingPicksFromCompetition(id, c, true)) changed = true;
});
const _liveByKey = new Map;
[ ...g_trackerState.archivedPicks || [], ...g_trackerState.activePicks || [] ].forEach(lp => {
if (!lp) return;
const k = makeTrackerActiveMergeKey(lp);
if (k) _liveByKey.set(k, lp);
});
const _seenLive = new Set;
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
const _isPeriodMarket = isPeriodAutoSettleMarket(pick.marketKey);
if (_periodDone && _isPeriodMarket && bbEarlySure(pick.eventId, pick.marketKey, competition, pick.league)) {
const midSettled = settleTrackedPickFromCompetition(pick, competition, true);
if (bbIsCommitSafeSettlementStatus(midSettled) && pick.resultStatus !== midSettled) {
pick.resultStatus = midSettled;
pick.settledAt = (new Date).toISOString();
pick.settlementSource = "api_period";
pick.settledVersion = ENGINE_MODEL_VERSION;
pick.updatedAt = pick.settledAt;
changed = true;
changedPicks.push(pick);
if (!eventStillHasPendingPicks(pick.eventId, pick)) {
g_liveGameStatus.delete(pick.eventId);
}
g_settlementDebugLog.set(_dbgKey, {
pick: `${pick.homeTeam} vs ${pick.awayTeam} · ${pick.marketKey}`,
eventId: pick.eventId,
status: `✅ PERIOD SETTLED: ${midSettled.toUpperCase()}`,
apiFinal: false,
clock: clock,
period: period,
settled: midSettled,
actual: pick.actualScore,
line: pick.lineAtPick || pick.line,
ts: bbFmt12Time(new Date, true)
});
trackerDebug("period-settled pick", {
eventId: pick.eventId,
market: pick.marketKey,
result: midSettled,
actual: pick.actualScore
});
}
}
}
}
if (g_settlementDebugLog.size > 200) {
const keysToDelete = [ ...g_settlementDebugLog.keys() ].slice(0, g_settlementDebugLog.size - 150);
keysToDelete.forEach(k => g_settlementDebugLog.delete(k));
}
});
}
if (stageCtx && stageCtx.signal && stageCtx.signal.aborted) return;
const archivedChanged = archiveExpiredTrackedPicks();
if (changed || archivedChanged) {
g_trackerState.updatedAt = (new Date).toISOString();
rebuildTrackerStats();
await forceTrackerSaveNow(changedPicks);
bbRecordSettledResults(changedPicks);
try { window.__bbSettlePassAt = Date.now(); } catch (_sp) {}
if (window.bbBreath) await window.bbBreath();
renderTrackedPicks();
}
} catch (err) {
console.error("[BB Engine] refresh failed", err);
}
}
