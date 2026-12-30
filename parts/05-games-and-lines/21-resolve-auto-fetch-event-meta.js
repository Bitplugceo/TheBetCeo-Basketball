/* PART of index.html. */
/* LOCKED INPUT resolveAutoFetchEventMeta: owner order, do not change. */
async function resolveAutoFetchEventMeta(espnBase, teamAId, teamBId, leagueKey) {
try {
const queryDates = [ getLocalDateKey(-1), getLocalDateKey(0), getLocalDateKey(1) ];
const payloadResults = await Promise.allSettled(queryDates.map(dateStr => proxyFetch(bbEspnScoreboardUrl(espnBase, dateStr)).catch(() => null)));
const payloads = payloadResults.filter(r => r.status === "fulfilled" && r.value).map(r => r.value);
let _refKnown = false; /* whether the start of the chosen game is known */
const _refMs = (() => {
try {
const f = typeof getCurrentFixtureMeta === "function" ? getCurrentFixtureMeta() || {} : {};
const v = f.startTime || f.tipoff || f.gameDateTime || f.commenceTime || f.eventDate || f.predictionDate || "";
const ms = Date.parse(v);
_refKnown = Number.isFinite(ms);
return _refKnown ? ms : Date.now();
} catch (_e) {
return Date.now();
}
})();
const candidates = [];
for (const data of payloads) {
for (const ev of data?.events || []) {
const comp = ev?.competitions?.[0];
const competitors = comp?.competitors || [];
if (competitors.length < 2) continue;
const ids = competitors.map(c => String(c?.team?.id || ""));
if (!ids.includes(String(teamAId)) || !ids.includes(String(teamBId))) continue;
const seasonType = bbCoerceSeasonType(ev?.season?.type ?? ev?.seasonType?.type ?? comp?.season?.type ?? data?.leagues?.[0]?.season?.type?.type);
const seasonId = ev?.season?.id ?? ev?.season?.year ?? comp?.season?.id ?? comp?.season?.year ?? null;
const competitionId = typeof bbEspnCompetitionIdentity === "function" ? bbEspnCompetitionIdentity(ev, comp, leagueKey, {
season: seasonId,
stype: seasonType
}) : "";
const homeCompetitor = competitors.find(c => String(c?.homeAway || "").toLowerCase() === "home") || null;
const awayCompetitor = competitors.find(c => String(c?.homeAway || "").toLowerCase() === "away") || null;
const _state = String(comp?.status?.type?.state || ev?.status?.type?.state || "").toLowerCase();
const _stateRank = _state === "pre" ? 0 : _state === "in" ? 1 : _state === "post" ? 2 : 1;
const _startMs = Date.parse(ev.date || "");
candidates.push({
stateRank: _stateRank,
proximity: Number.isFinite(_startMs) ? Math.abs(_startMs - _refMs) : Number.MAX_SAFE_INTEGER,
meta: {
eventId: String(ev.id || ""),
eventDate: ev.date || "",
homeId: homeCompetitor?.team?.id != null ? String(homeCompetitor.team.id) : "",
awayId: awayCompetitor?.team?.id != null ? String(awayCompetitor.team.id) : "",
homeTeam: String(homeCompetitor?.team?.displayName || homeCompetitor?.team?.name || ""),
awayTeam: String(awayCompetitor?.team?.displayName || awayCompetitor?.team?.name || ""),
seasonType: seasonType,
seasonId: seasonId == null ? null : String(seasonId),
tournamentId: ev?.tournament?.id ?? ev?.tournament?.slug ?? ev?.competition?.id ?? ev?.competition?.slug ?? null,
competitionId: competitionId || null,
competitionName: String(ev?.league?.name || ev?.league?.abbreviation || comp?.type?.text || "")
}
});
}
}
if (!candidates.length) return null;
candidates.sort((a, b) => _refKnown ? a.proximity - b.proximity || a.stateRank - b.stateRank : a.stateRank - b.stateRank || a.proximity - b.proximity);
return candidates[0].meta;
} catch (e) {
logDebug("resolveAutoFetchEventMeta failed", e);
}
return null;
}
/* END LOCKED INPUT */
