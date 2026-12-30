/* PART of index.html. */
/* LOCKED INPUT fetchNbaSummerGameRefsViaScoreboard: owner order, do not change. */
async function fetchNbaSummerGameRefsViaScoreboard(base, teamId) {
const tId = String(teamId);
const _thisYear = (new Date).getFullYear();
const _scanYear = async year => {
const startDate = new Date(year, 6, 1);
const endDate = new Date(year, 6, 31);
const dateKeys = [];
for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
dateKeys.push(getDateKeyLocal(d));
}
const _summerBatchSize = 5;
const payloads = [];
for (let _sbi = 0; _sbi < dateKeys.length; _sbi += _summerBatchSize) {
const _summerBatchKeys = dateKeys.slice(_sbi, _sbi + _summerBatchSize);
const _summerBatchJobs = _summerBatchKeys.map(dateKey => {
const key = `${base}:sbscan:${dateKey}`;
const _sbHit = bbSchedCacheEntry(key);
return _sbHit ? _sbHit : (() => {
const p = proxyFetch(`${base}/scoreboard?dates=${dateKey}&limit=200`).catch(err => {
_schedCache.delete(key);
return null;
});
bbSchedCacheStore(key, p);
return p;
})();
});
const _summerBatchPayloads = await Promise.allSettled(_summerBatchJobs);
payloads.push(..._summerBatchPayloads);
}
const refs = [];
payloads.forEach(result => {
if (result.status !== "fulfilled" || !result.value) return;
const events = result.value?.events || [];
for (const ev of events) {
if (!ev?.id) continue;
const comp = ev?.competitions?.[0];
if (!comp) continue;
const done = !bbEspnNotPlayed(comp?.status) && !!(comp?.status?.type?.completed || comp?.status?.type?.name === "STATUS_FINAL" || comp?.status?.type?.state === "post");
if (!done || (comp?.competitors || []).length < 2) continue;
const competitors = comp.competitors;
const mine = competitors.find(x => matchesTeam(x, tId));
const opp = mine ? competitors.find(x => x !== mine) : null;
if (!mine || !opp) continue;
if (!bbEspnEventMatchesLeague(ev, comp, (typeof getEspnLeagueSlug === "function" ? getEspnLeagueSlug("nba_summer") : "") || "")) continue;
const ps = s => {
const raw = s && typeof s === "object" ? s.value ?? s.displayValue : s;
return bbStrictFinite(raw) && Number.isInteger(Number(raw)) ? Number(raw) : NaN;
};
refs.push({
completed: true,
id: String(ev.id),
date: ev.date || "",
rawS: ps(mine?.score),
rawA: ps(opp?.score),
oppId: String(opp?.team?.id || "")
});
}
});
return refs;
};
const allRefs = await _scanYear(_thisYear);
if (new Set(allRefs.map(r => r.id)).size < 5) {
try {
const _seenIds = new Set(allRefs.map(r => r.id));
(await _scanYear(_thisYear - 1)).forEach(r => {
if (!_seenIds.has(r.id)) {
_seenIds.add(r.id);
allRefs.push(r);
}
});
} catch (_eSumPrev) {}
}
return allRefs;
}
/* END LOCKED INPUT */
const BB_GAME_HISTORY_MIN_TS = new Date(2022, 0, 1).getTime();
