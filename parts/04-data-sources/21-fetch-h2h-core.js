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
if (!done) return;
const _bbStRaw = bbCoerceSeasonType(ev?.seasonType?.type ?? ev?.season?.type);
const _bbSt = _bbStRaw != null ? _bbStRaw : bbCoerceSeasonType(_jobST);
if (_bbCurST != null && _bbSt != null && _bbSt !== Number(_bbCurST)) return;
const competitors = comp?.competitors || [];
if (competitors.length < 2) return;
if (!_h2hPair(competitors)) return;
const rawDate = ev?.date || comp?.date || "";
const gameTs = rawDate ? Date.parse(rawDate) : NaN;
if (!_h2hDateOk(gameTs)) return;
candidateMap.set(String(ev.id), {
id: String(ev.id),
date: rawDate,
seasonType: Number.isFinite(_bbSt) ? _bbSt : null,
leagueId: ev?.league?.id || ev?.league?.slug || "",
seasonId: ev?.season?.id || ev?.season?.year || "",
tournamentId: ev?.tournament?.id || ev?.tournament?.slug || comp?.tournament?.id || comp?.tournament?.slug || "",
payloadSeasonType: _bbStRaw
});
});
});
if (!candidateMap.size) return _h2hFlag([]);
let refs = [ ...candidateMap.values() ].sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));
let _h2hAsOf = "", _h2hAsOfTs = 0;
try {
_h2hAsOf = typeof resolvePredictionAsOf === "function" && resolvePredictionAsOf(null, null) || "";
if (!_h2hAsOf && typeof getCurrentFixtureMeta === "function") {
const _fmH = getCurrentFixtureMeta();
_h2hAsOf = _fmH && (_fmH.eventDate || _fmH.predictionDate || _fmH.asOf || _fmH.date) || "";
}
_h2hAsOfTs = _h2hAsOf ? Date.parse(_h2hAsOf) || 0 : 0;
if (_h2hAsOf && typeof filterEventsAsOf === "function") {
refs = filterEventsAsOf(refs, _h2hAsOf);
}
} catch (_eAsOfH2H) {
engineDebug("fetchH2HCore as-of filter failed; no meeting is taken", _eAsOfH2H);
if (_h2hAsOf) { _h2hHealth.summaryFailed++; return _h2hFlag([]); }
}
/* a report that came in but can not be used is a missing meeting (three times; then it is passed over) */
const _h2hLost = ref => { if (bbStillMissing("h2h:" + ref.id)) _h2hHealth.summaryFailed++; return null; };
const _h2hUsable = g => g && g.regulationScoreVerified === true && Number.isInteger(g.scoreA) && Number.isInteger(g.scoreB) && g.scoreA > 0 && g.scoreB > 0;
const _h2hRead = async ref => {
try {
const key = `${base}:sum:${ref.id}`;
let data = null;
for (let _attempt = 0; _attempt < 3; _attempt++) {
try {
data = await (_summaryCache.has(key) ? _summaryCache.get(key) : (() => {
const p = proxyFetch(`${base}/summary?event=${ref.id}`).catch(err => {
_summaryCache.delete(key);
throw err;
});
cacheSet(_summaryCache, key, p);
return p;
})());
break;
} catch (_eSum) {
if (_h2hAbortedNow() || _attempt >= 2) {
if (!_h2hDefinitiveFeedError(_eSum)) _h2hHealth.summaryFailed++;
throw _eSum;
}
try {
_summaryCache.delete(key);
} catch (_eDel) {}
await new Promise(r => setTimeout(r, 350 * (_attempt + 1)));
}
}
const hc = data?.header?.competitions?.[0];
if (!hc) return _h2hLost(ref);
const done = !bbEspnNotPlayed(hc?.status) && !!(hc?.status?.type?.completed || hc?.status?.type?.name === "STATUS_FINAL" || hc?.status?.type?.state === "post");
if (!done) return null;
const gameDate = hc?.date || ref.date || "";
const gameTs = gameDate ? Date.parse(gameDate) : NaN;
if (!_h2hDateOk(gameTs) || _h2hAsOfTs > 0 && gameTs >= _h2hAsOfTs) return null;
const competitors = hc?.competitors || [];
const _pair = _h2hPair(competitors);
if (!_pair) return _h2hLost(ref);
const cA = _pair[0], cB = _pair[1];
const lA = Array.isArray(cA?.linescores) ? cA.linescores : [];
const lB = Array.isArray(cB?.linescores) ? cB.linescores : [];
const _rpH2H = _verifiedRegP;
if (_rpH2H !== 2 && _rpH2H !== 4) return null;
const _regValsA = lA.slice(0, _rpH2H).map(readVal);
const _regValsB = lB.slice(0, _rpH2H).map(readVal);
const sA = readVal(cA?.score), sB = readVal(cB?.score);
const _statusPeriodH2H = Number(hc?.status?.period || hc?.status?.periodNumber || 0);
const _statusTextH2H = [ hc?.status?.type?.name, hc?.status?.type?.description, hc?.status?.type?.detail, hc?.status?.displayClock, hc?.status?.type?.shortDetail ].filter(Boolean).join(" ");
const _statusOtH2H = _statusPeriodH2H > _rpH2H || /\b(?:OT|OVERTIME|AFTER EXTRA TIME|AFTER OVERTIME|AOT|AET)\b/i.test(_statusTextH2H);
const _regLinesValidH2H = _regValsA.length === _rpH2H && _regValsB.length === _rpH2H && _regValsA.every(v => Number.isInteger(v) && v >= 0) && _regValsB.every(v => Number.isInteger(v) && v >= 0);
let regA = NaN, regB = NaN, _ftOnlyH2H = false;
if (_regLinesValidH2H) {
regA = _regValsA.reduce((a, v) => a + v, 0);
regB = _regValsB.reduce((a, v) => a + v, 0);
if (!Number.isInteger(sA) || !Number.isInteger(sB) || sA <= 0 || sB <= 0 || regA <= 0 || regB <= 0 || regA > sA || regB > sB) return _h2hLost(ref);
} else {
if (!Number.isInteger(sA) || !Number.isInteger(sB) || sA <= 0 || sB <= 0) return _h2hLost(ref);
if (_statusPeriodH2H !== _rpH2H || _statusOtH2H) return _h2hLost(ref);
regA = sA;
regB = sB;
_ftOnlyH2H = true;
}
const _extraAH2H = _ftOnlyH2H ? false : lA.length > _rpH2H, _extraBH2H = _ftOnlyH2H ? false : lB.length > _rpH2H;
const _otEvidenceH2H = _extraAH2H || _extraBH2H || _statusOtH2H;
if (_extraAH2H !== _extraBH2H) return _h2hLost(ref);
if (_extraAH2H) {
if (lA.length !== lB.length || lA.length <= _rpH2H || !lA.every(p => Number.isInteger(readVal(p)) && readVal(p) >= 0) || !lB.every(p => Number.isInteger(readVal(p)) && readVal(p) >= 0) || lA.reduce((a, p) => a + readVal(p), 0) !== sA || lB.reduce((a, p) => a + readVal(p), 0) !== sB) return _h2hLost(ref);
}
const gapA = sA - regA, gapB = sB - regB;
if (!_otEvidenceH2H && (gapA !== 0 || gapB !== 0) || gapA < 0 || gapB < 0) return _h2hLost(ref);
/* overtime needs a tie before it and a winner after it, by points of the overtime */
if (_otEvidenceH2H && (regA !== regB || sA === sB || gapA + gapB <= 0)) return _h2hLost(ref);
const _wentToOTH2H = _otEvidenceH2H;
const h1A = _rpH2H === 4 ? _regValsA[0] + _regValsA[1] : _regValsA[0];
const h1B = _rpH2H === 4 ? _regValsB[0] + _regValsB[1] : _regValsB[0];
const h2A = _rpH2H === 4 ? _regValsA[2] + _regValsA[3] : _regValsA[1];
const h2B = _rpH2H === 4 ? _regValsB[2] + _regValsB[3] : _regValsB[1];
const _h2hStage = bbCoerceSeasonType(ref.seasonType) ?? bbCoerceSeasonType(data?.header?.season?.type) ?? null;
const _h2hSeason = data?.header?.season || {};
const _h2hPayloadStage = bbCoerceSeasonType(ref.payloadSeasonType) ?? bbCoerceSeasonType(data?.header?.season?.type) ?? null;
const _h2hCompetitionId = _h2hPayloadStage == null ? "" : bbEspnCompetitionIdentity({
league: {
id: ref.leagueId || "",
slug: (typeof getEspnLeagueSlug === "function" ? getEspnLeagueSlug(leagueKey) : "") || leagueKey
},
season: {
id: ref.seasonId || _h2hSeason.id || _h2hSeason.year || "",
year: _h2hSeason.year || ref.seasonId || ""
},
seasonType: _h2hPayloadStage,
tournament: ref.tournamentId ? {
id: ref.tournamentId
} : undefined
}, {
season: {
id: ref.seasonId || _h2hSeason.id || _h2hSeason.year || ""
}
}, leagueKey, {
season: ref.seasonId || _h2hSeason.id || _h2hSeason.year || "",
stype: _h2hPayloadStage
});
const _h2hSelectedIds = bbH2HSelectedCompetitionIds(leagueKey, null, []);
return {
eventId: ref.id,
teamAId: tA,
teamBId: tB,
scoreA: Math.round(regA),
scoreB: Math.round(regB),
regulationScoreVerified: true,
overtime: _wentToOTH2H,
h1A: Math.round(h1A),
h1B: Math.round(h1B),
h2A: bbStrictFinite(h2A) ? Math.round(h2A) : NaN,
h2B: bbStrictFinite(h2B) ? Math.round(h2B) : NaN,
qA: _verifiedRegP === 4 && lA.length >= 4 ? bbQuartersFromArr([ 0, 1, 2, 3 ].map(i => readVal(lA[i])), regA) : null,
qB: _verifiedRegP === 4 && lB.length >= 4 ? bbQuartersFromArr([ 0, 1, 2, 3 ].map(i => readVal(lB[i])), regB) : null,
date: gameDate,
seasonType: _h2hStage,
seasonId: ref.seasonId || _h2hSeason.id || _h2hSeason.year || null,
competitionId: bbH2HCleanId(_h2hCompetitionId),
competition: String(leagueKey || ""),
competitionName: String(leagueKey || ""),
competitionScoped: bbH2HVerifyEventCompetition(_h2hCompetitionId, _h2hSelectedIds).verified
};
} catch (e) {
logDebug("fetchH2HCore summary failed", e);
return null;
}
};
let summaries = await Promise.all(refs.slice(0, 20).map(_h2hRead));
/* older meetings are read in the place of those that fell out, until there are 20 and ten of them belong to this competition, or none is left */
const _h2hOwn = g => _h2hUsable(g) && g.competitionScoped === true;
for (let at = 20; at < refs.length && !_h2hAbortedNow(); ) {
const need = Math.max(20 - summaries.filter(_h2hUsable).length, 10 - summaries.filter(_h2hOwn).length);
if (need <= 0) break;
const next = refs.slice(at, at + need);
at += next.length;
summaries = summaries.concat(await Promise.all(next.map(_h2hRead)));
}
const _h2hAll = summaries.filter(_h2hUsable).sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0)), _h2hKeep = new Set(_h2hAll.filter(_h2hOwn).slice(0, 10));
for (const g of _h2hAll) if (_h2hKeep.size < 20) _h2hKeep.add(g);
return _h2hFlag(_h2hAll.filter(g => _h2hKeep.has(g)));
}
/* END LOCKED INPUT */
function bbNCAANormalizeName(value) {
try {
return String(typeof normalizeTeamName === "function" ? normalizeTeamName(value) : value || "").toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, " ").trim().replace(/\s+/g, " ");
} catch (_e) {
return String(value || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}
}
function renderInjuryBox() {}
const EUROLEAGUE_FEEDS_BASE = "https://feeds.incrowdsports.com/provider/euroleague-feeds/v2";
const _euroleagueSeasonCache = new Map;
function getEuroleagueSeasonCodes(league) {
const now = new Date;
const y = now.getFullYear();
const month = now.getMonth();
const primaryYear = month >= 8 ? y : y - 1;
const meta = typeof getIncrowdEuroCompetition === "function" ? getIncrowdEuroCompetition(league) : {
competition: "E"
};
const prefix = String(meta && meta.competition || "E").toUpperCase();
const oldestSeasonYear = 2021;
const seasons = [];
for (let sy = primaryYear; sy >= oldestSeasonYear; sy--) {
seasons.push(prefix + sy);
}
return {
primary: prefix + primaryYear,
previous: prefix + (primaryYear - 1),
competition: prefix,
seasons: seasons
};
}
