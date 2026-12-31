/* PART of index.html. */
/* LOCKED INPUT fetchH2HCore: owner order, do not change. */
async function fetchH2HCore(base, teamAId, teamBId, leagueKey) {
if (typeof bbIsExcludedWomenLeague === "function" && bbIsExcludedWomenLeague(leagueKey)) {
engineDebug("women's competition blocked at fetch time", {
leagueKey: leagueKey
});
return null;
}
if (teamAId == null || teamBId == null || String(teamAId) === "undefined" || String(teamBId) === "undefined" || !base || String(base).includes("/undefined")) {
engineDebug("fetchH2HCore skipped — missing team ids or base", {
teamAId: teamAId,
teamBId: teamBId,
leagueKey: leagueKey
});
return [];
}
const rules = getLeagueFetchRulesForLeague(leagueKey);
if (!rules) return [];
const _verifiedRegP = getLeagueRegulationPeriods(leagueKey);
const tA = String(teamAId);
const tB = String(teamBId);
const currentSeason = getCurrentSeasonYear(leagueKey);
const lookbackYears = getParam("h2hLookbackSeasons", leagueKey, "ft") ?? 4;
const HARD_MIN_TS = typeof BB_GAME_HISTORY_MIN_TS === "number" ? BB_GAME_HISTORY_MIN_TS : new Date(2022, 0, 1).getTime();
const minSeason = Math.max(currentSeason - lookbackYears, 2022);
const minDateTs = HARD_MIN_TS;
const scheduleJobs = [];
const scheduleJobTypes = [];
const _h2hHealth = {
scheduleFailed: 0,
summaryFailed: 0,
scheduleOk: 0
};
const _h2hAbortedNow = () => !!(window.__abortSignal && window.__abortSignal.aborted);
const _h2hDefinitiveFeedError = e => {
const _m = String(e && e.message || e);
return /\bHTTP 4\d\d\b/i.test(_m) && !/\bHTTP (401|403|408|425|429|5\d\d)\b|Timeout/i.test(_m);
};
const _h2hFlag = arr => {
try {
Object.defineProperty(arr, "bbH2HHealth", {
value: _h2hHealth,
enumerable: false,
configurable: true
});
Object.defineProperty(arr, "bbIncomplete", {
value: _h2hHealth.scheduleFailed > 0 || _h2hHealth.summaryFailed > 0,
enumerable: false,
configurable: true
});
} catch (_eFlag) {}
return arr;
};
const _bbCurST = (getCurrentCompetitionIdentity(leagueKey) || {}).seasonType;
const _bbScanTypes = _bbCurST != null ? [ String(_bbCurST) ] : rules.h2hScheduleTypes.map(String);
for (let season = currentSeason; season >= minSeason; season--) {
for (const stype of _bbScanTypes) {
const key = `${base}:sched:${tA}:${season}:${stype}`;
const _bbPh = window.__bbPrimedH2H && window.__bbPrimedH2H.exp > Date.now() ? window.__bbPrimedH2H.map[key] : null;
const _h2hSchedHit = _bbPh ? Promise.resolve(_bbPh) : bbSchedCacheEntry(key);
const req = _h2hSchedHit ? _h2hSchedHit : (() => {
const p = proxyFetch(`${base}/teams/${teamAId}/schedule?season=${season}&seasontype=${stype}`).catch(err => {
_schedCache.delete(key);
throw err;
});
bbSchedCacheStore(key, p);
return p;
})();
scheduleJobs.push(req.then(v => {
_h2hHealth.scheduleOk++;
return v;
}, err => {
if (!_h2hDefinitiveFeedError(err)) _h2hHealth.scheduleFailed++;
logDebug("fetchH2HCore schedule scan failed", err);
return null;
}));
scheduleJobTypes.push(Number(stype));
}
}
const schedulePayloads = await Promise.all(scheduleJobs);
/* the two teams have to be two teams: one entry that carries both numbers is no meeting */
const _h2hPid = c => String(normalizeId(c?.team?.id ?? c?.team?.uid ?? c?.uid ?? c?.id));
const _h2hPair = list => {
const a = list.filter(c => matchesTeam(c, tA)), b = list.filter(c => matchesTeam(c, tB));
for (const x of a) for (const y of b) if (x !== y && _h2hPid(x) !== _h2hPid(y) && _h2hPid(x) !== tB && _h2hPid(y) !== tA) return [ x, y ];
return null;
};
/* a meeting without a day, before the oldest day, or that has not begun yet, is no history */
const _h2hDateOk = ts => bbStrictFinite(ts) && ts >= minDateTs && ts < Date.now();
const candidateMap = new Map;
schedulePayloads.forEach((r, _pIdx) => {
if (!r) return;
const _jobST = scheduleJobTypes[_pIdx];
const _evLists = [ r?.events, r?.team?.schedule?.events ];
if (_evLists.some(x => x != null && !Array.isArray(x))) _h2hHealth.scheduleFailed++;
const events = _evLists.flatMap(x => Array.isArray(x) ? x : []);
events.forEach(ev => {
const comp = ev?.competitions?.[0];
if (!ev?.id || !comp) return;
const done = !bbEspnNotPlayed(comp?.status) && !!(comp?.status?.type?.completed || comp?.status?.type?.name === "STATUS_FINAL" || comp?.status?.type?.state === "post");
