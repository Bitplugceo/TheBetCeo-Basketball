/* PART of index.html. Inside fetchScheduleCore, piece 1 of 6. */
/* LOCKED INPUT fetchScheduleCore: owner order, do not change. */
async function fetchScheduleCore(base, teamId, leagueKey, allowFallback = true, _bbOrderRetry = false) {
if (typeof bbIsExcludedWomenLeague === "function" && bbIsExcludedWomenLeague(leagueKey)) {
engineDebug("women's competition blocked at fetch time", {
leagueKey: leagueKey
});
return null;
}
if (teamId == null || teamId === "" || String(teamId) === "undefined" || String(teamId) === "null") {
engineDebug("fetchScheduleCore skipped — missing teamId", {
teamId: teamId,
leagueKey: leagueKey
});
return null;
}
if (!base || String(base).includes("/undefined")) {
engineDebug("fetchScheduleCore skipped — invalid base URL", {
base: base,
teamId: teamId,
leagueKey: leagueKey
});
return null;
}
const rules = getLeagueFetchRulesForLeague(leagueKey);
if (!rules) return null;
const _verifiedRegP = getLeagueRegulationPeriods(leagueKey);
const tId = String(teamId);
const _diag = {
requests: 0,
failed: 0,
firstError: "",
eventsSeen: 0,
notFinal: 0
};
window.__bbSchedDiag = window.__bbSchedDiag || {};
window.__bbSchedDiag[tId] = _diag;
const gameRefs = [];
const currentSeason = getCurrentSeasonYear(leagueKey);
if ((typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(leagueKey) : String(leagueKey).toLowerCase().trim()) === "nba_summer") {
const summerRefs = await fetchNbaSummerGameRefsViaScoreboard(base, teamId);
summerRefs.forEach(r => gameRefs.push(r));
} else {
const _schedJobList = [];
const _schedMeta = [];
const _minSeasons = Math.max(3, Number(rules.recentSeasons) || 3);
for (let i = 0; i < _minSeasons; i++) {
const season = String(currentSeason - i);
for (const stype of rules.scheduleTypes) {
const key = `${base}:sched:${teamId}:${season}:${stype}`;
const _bbPs = window.__bbPrimedSched && window.__bbPrimedSched.exp > Date.now() ? window.__bbPrimedSched.map[key] : null;
const _schedHit = _bbPs ? Promise.resolve(_bbPs) : bbSchedCacheEntry(key);
const req = _schedHit ? _schedHit : (() => {
const p = proxyFetch(`${base}/teams/${teamId}/schedule?season=${season}&seasontype=${stype}`).catch(err => {
_schedCache.delete(key);
throw err;
});
bbSchedCacheStore(key, p);
return p;
})();
_schedJobList.push(req);
_schedMeta.push({
season: season,
stype: stype
});
}
}
const _schedPayloads = await Promise.allSettled(_schedJobList);
_diag.requests = _schedJobList.length;
_schedPayloads.forEach((_cr, _ci) => {
if (_cr.status === "fulfilled") return;
if (String((_schedMeta[_ci] || {}).season) !== String(currentSeason)) return;
if (/HTTP 404\b/.test(String(_cr.reason && _cr.reason.message || _cr.reason))) return;
_diag.currentSeasonFailed = true;
if (!_diag.firstError) _diag.firstError = String(_cr.reason && _cr.reason.message || _cr.reason).slice(0, 160);
});
if (_diag.currentSeasonFailed) {
_diag.failed = _schedPayloads.filter(x => x.status !== "fulfilled").length;
engineDebug("fetchScheduleCore failing closed: current-season schedule request failed; older seasons would be a stale sample", {
teamId: teamId,
leagueKey: leagueKey,
firstError: _diag.firstError
});
return null;
}
_schedPayloads.forEach((result, _schedIdx) => {
if (result.status !== "fulfilled") {
const _schedFailMeta = _schedMeta[_schedIdx] || {};
_diag.failed++;
if (!_diag.firstError) _diag.firstError = String(result.reason?.message || result.reason).slice(0, 160);
engineDebug("fetchScheduleCore schedule fetch failed for teamId=" + teamId, {
season: _schedFailMeta.season,
seasontype: _schedFailMeta.stype,
reason: result.reason?.message || String(result.reason)
});
return;
}
const r = result.value;
const events = r?.events || r?.team?.schedule?.events || [];
for (const ev of events) {
if (!ev?.id) continue;
