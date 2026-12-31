/* PART of index.html. */
function bbRecentSecondHalfSeries(teamKey, league, cutoffMs, limit = BB_H2_MODEL_SAMPLE_SIZE, contextData, forSide = "") {
const root = contextData || typeof AppState !== "undefined" && AppState.context && AppState.context.data || {};
const side = forSide || [ "A", "B" ].find(s => String(root[s]?.teamId || "") === String(teamKey)) || [ "A", "B" ].find(s => String(root[s]?.overall?.teamId || "") === String(teamKey));
if (!side || !Number.isFinite(cutoffMs)) return [];
const fixture = root.fixtureMeta || root.fixture || root.matchMeta || root.eventMeta || {}, overall = root[side]?.overall || {};
const competitionId = String(root[side]?.teamCompetitionId || fixture.competitionId || root.competitionId || "").trim() || bbP3ResolveCompetitionId(root, side);
const seasonId = String(fixture.seasonId || root.seasonId || overall.activeSeasonId || "").trim();
if (!competitionId) return [];
const rows = Array.isArray(overall.h2GameRows5) && overall.h2GameRows5.length ? overall.h2GameRows5 : overall.overallGameRows5 || [];
const take = bbH2Take(limit), seen = new Set, out = [];
rows.forEach(r => {
if (!bbH2RowFits(r, String(teamKey), competitionId, seasonId, league)) return;
const id = String(r.eventId || "").trim(), time = bbParseEventTimeMs(r.date || r.timeMs);
if (!id || seen.has(id) || !Number.isFinite(time) || time >= cutoffMs) return;
seen.add(id);
out.push({
id: id,
time: time,
scored: r.h2,
allowed: r.oh2,
modelScored: r.h2,
modelAllowed: r.oh2,
isHome: r.isHome === true,
provider: r.provider,
competitionId: competitionId,
seasonId: seasonId,
teamId: String(r.teamId),
opponentId: String(r.opponentId || ""),
completed: true,
regulationScoreVerified: true,
opponentAdjusted: false
});
});
out.sort((a, b) => b.time - a.time);
return out.slice(0, take);
}
