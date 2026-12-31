/* PART of index.html. */
function filterSeriesForCurrentCompetition(series, contextRoot = null) {
if (!Array.isArray(series)) return [];
const tags = Array.isArray(series.__bbCompetitionTags) ? series.__bbCompetitionTags : null;
const current = getCurrentCompetitionIdentity((contextRoot || {}).league || (contextRoot || {}).leagueKey || "", contextRoot);
if (series.__bbManualSource === true) {
const out = series.filter(v => bbStrictFinite(v) && Number(v) >= 0).slice(0, BB_LIVE_FORM_WINDOW).map(Number);
out.__bbManualSource = true;
return out;
}
if (!tags || tags.length !== series.length || !current || !current.competitionId) {
const out = [];
out.__bbCompetitionUnverified = true;
out.__bbCompetitionTagsUnavailable = !tags || tags.length !== series.length;
out.__bbCompetitionRequired = current && current.competitionId ? current.competitionId : null;
out.__bbCompetitionRejectedCount = series.length;
return out;
}
const same = [];
for (let i = 0; i < series.length; i++) {
const t = tags[i];
if (!t) continue;
const tagId = t.competitionId ?? t.competitionID ?? t.competition_id ?? t.tournamentId ?? t.uniqueTournamentId ?? null;
if (tagId == null || String(tagId).trim() !== String(current.competitionId).trim()) continue;
const tagType = bbCoerceSeasonType(t.seasonType);
if (current.seasonType != null && tagType != null && tagType !== Number(current.seasonType)) continue;
const v = series[i];
if (!bbStrictFinite(v) || Number(v) < 0) continue;
same.push({
value: Number(v),
tag: t,
index: i
});
if (same.length >= (typeof BB_LIVE_FORM_WINDOW === "number" ? BB_LIVE_FORM_WINDOW : 5)) break;
}
const out = same.map(x => x.value);
out.__bbSameCompetitionCount = same.length;
out.__bbCompetitionRequired = String(current.competitionId);
out.__bbCompetitionRejectedCount = Math.max(0, series.length - same.length);
const dates = Array.isArray(series.__bbDates) ? same.map(x => series.__bbDates[x.index]) : null;
if (dates) out.__bbDates = dates;
out.__bbCompetitionTags = same.map(x => x.tag);
return out;
}
