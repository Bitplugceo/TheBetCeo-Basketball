/* PART of index.html. Inside fetchScheduleCore, piece 1 of 6. */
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
