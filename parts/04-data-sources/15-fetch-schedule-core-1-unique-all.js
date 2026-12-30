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
const comp = ev?.competitions?.[0];
if (!comp) continue;
const done = !bbEspnNotPlayed(comp?.status) && !!(comp?.status?.type?.completed || comp?.status?.type?.name === "STATUS_FINAL" || comp?.status?.type?.state === "post");
_diag.eventsSeen++;
if (!bbEspnNotPlayed(comp?.status)) {
const _them = (comp.competitors || []).find(x => !matchesTeam(x, tId));
bbKnowGame(leagueKey, tId, { id: ev.id, t: Date.parse(ev.date || ""), done: done, oppId: String(_them?.team?.id || ""), opp: _them?.team?.displayName || _them?.team?.name || "", other: !bbEspnEventMatchesLeague(ev, comp, (typeof getEspnLeagueSlug === "function" ? getEspnLeagueSlug(leagueKey) : "") || "") });
}
if (!done) _diag.notFinal++;
if (!done || (comp?.competitors || []).length < 2) continue;
const competitors = comp.competitors;
const mine = competitors.find(x => matchesTeam(x, tId));
const opp = mine ? competitors.find(x => x !== mine) : null;
if (!mine || !opp) continue;
const ps = s => {
const raw = s && typeof s === "object" ? s.value ?? s.displayValue : s;
return bbStrictFinite(raw) && Number.isInteger(Number(raw)) ? Number(raw) : NaN;
};
const _wantSlug = (typeof getEspnLeagueSlug === "function" ? getEspnLeagueSlug(leagueKey) : "") || "";
if (!bbEspnEventMatchesLeague(ev, comp, _wantSlug)) {
_diag.otherLeague = (_diag.otherLeague || 0) + 1;
continue;
}
const _exactCompetitionId = bbEspnCompetitionIdentity(ev, comp, leagueKey, _schedMeta[_schedIdx] || {});
if (!_exactCompetitionId) {
_diag.unverifiedCompetition = (_diag.unverifiedCompetition || 0) + 1;
continue;
}
gameRefs.push({
completed: true,
id: String(ev.id),
date: ev.date || "",
rawS: ps(mine?.score),
rawA: ps(opp?.score),
competitionId: _exactCompetitionId,
statusPeriod: Number(comp?.status?.period || comp?.status?.periodNumber || 0),
statusText: [ comp?.status?.type?.name, comp?.status?.type?.description, comp?.status?.type?.detail, comp?.status?.displayClock, comp?.status?.type?.shortDetail, ev?.name, ev?.shortName ].filter(Boolean).join(" "),
oppId: String(opp?.team?.id || ""),
seasonType: bbStrictFinite(ev?.seasonType?.type ?? ev?.season?.type ?? comp?.season?.type) ? Number(ev?.seasonType?.type ?? ev?.season?.type ?? comp?.season?.type) : bbStrictFinite(_schedMeta[_schedIdx]?.stype) ? Number(_schedMeta[_schedIdx].stype) : null,
seasonId: String(ev?.season?.id ?? ev?.season?.year ?? comp?.season?.id ?? comp?.season?.year ?? _schedMeta[_schedIdx]?.season ?? ""),
competitionName: String(ev?.league?.name || ev?.league?.abbreviation || comp?.type?.text || "")
});
}
});
}
if (!gameRefs.length) return null;
const seen = new Set;
const uniqueAll = gameRefs.filter(g => {
if (seen.has(g.id)) return false;
seen.add(g.id);
return true;
}).filter(g => typeof isGameOnOrAfter2022 === "function" ? isGameOnOrAfter2022(g.date) : true).sort((a, b) => {
const da = a.date ? new Date(a.date).getTime() : 0;
const db = b.date ? new Date(b.date).getTime() : 0;
return db - da;
});
let unique = uniqueAll;
try {
let _schedAsOf = typeof resolvePredictionAsOf === "function" && resolvePredictionAsOf(null, null) || "";
if (!_schedAsOf && typeof getCurrentFixtureMeta === "function") {
const _fm = getCurrentFixtureMeta();
_schedAsOf = _fm && (_fm.eventDate || _fm.predictionDate || _fm.asOf || _fm.date) || "";
}
if (_schedAsOf && typeof filterEventsAsOf === "function") {
const cut = filterEventsAsOf(uniqueAll, _schedAsOf);
unique = cut;
}
} catch (_eAsOfSched) {
unique = uniqueAll;
}
const _bbSeasonScope = [ "ncaa", "ncaaw" ].indexOf(String(typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(leagueKey) : leagueKey)) >= 0 ? bbCoerceSeasonType(window.__bbResolvedSeasonType) : null;
const _bbSeasonPool = bbSelectNcaaSeasonPool(unique, leagueKey, _bbSeasonScope);
const _scoped = _bbSeasonPool.events;
const chosen = _scoped;
if (chosen.length < 1) return null;
const scored5 = [];
const allowed5 = [];
const scoredDates5 = [];
const h1Scored5 = [];
const h1Allowed5 = [];
const qScored5 = [ [], [], [], [] ];
const qAllowed5 = [ [], [], [], [] ];
let qSummaryErrors = 0;
const h1Allowed5Dates = [];
const allowedDates5 = [];
const overallGameRows = [];
const onCourtGames = [];
const _SUMMARY_POOL_CAP = 500;
const _summaryPool = chosen.slice(0, Math.min(chosen.length, _SUMMARY_POOL_CAP));
