/* PART of index.html. */
function bbPrefillSecondHalfInputs(league, contextData) {
const root = contextData || typeof AppState !== "undefined" && AppState.context && AppState.context.data || {};
if (typeof bbClearSecondHalfInputSeries === "function") bbClearSecondHalfInputSeries();
const fixture = root.fixtureMeta || root.fixture || root.matchMeta || root.eventMeta || {};
const write = side => {
const pack = root[side]?.overall || {}, teamId = String(root[side]?.teamId || (typeof selectedTeamIds !== "undefined" && selectedTeamIds ? selectedTeamIds[side] : "") || "").trim();
const compId = String(root[side]?.teamCompetitionId || fixture.competitionId || root.competitionId || "").trim() || bbP3ResolveCompetitionId(root, side);
const seasonId = String(fixture.seasonId || root.seasonId || pack.activeSeasonId || "").trim();
const rows = Array.isArray(pack.h2GameRows5) && pack.h2GameRows5.length ? pack.h2GameRows5 : pack.overallGameRows5 || [];
const cut = [ typeof bbResolvePredictionCutoffMs === "function" ? bbResolvePredictionCutoffMs(null, root) : NaN, bbParseEventTimeMs(fixture.eventDate || fixture.startTimestamp || fixture.startTime || root.eventDate || root.predictionDate), Date.now() ].filter(Number.isFinite).reduce((a, b) => Math.min(a, b)), once = new Set, when = r => bbParseEventTimeMs(r.date || r.timeMs);
const selected = rows.filter(r => bbH2RowFits(r, teamId, compId, seasonId, league)).filter(r => {
const id = String(r.eventId || r.id || "").trim();
if (!id || once.has(id) || !(when(r) < cut)) return false;
once.add(id);
return true;
}).sort((a, b) => when(b) - when(a)).slice(0, BB_H2_MODEL_SAMPLE_SIZE);
const p = side.toLowerCase();
if (typeof bbWriteH2InputSeries === "function") {
bbWriteH2InputSeries(p + "2HScored", selected.map(r => r.h2));
bbWriteH2InputSeries(p + "2HAllowed", selected.map(r => r.oh2));
if (typeof g_fetchMeta !== "undefined" && g_fetchMeta && g_fetchMeta[side]) g_fetchMeta[side].h2 = { source: selected.length ? "espn" : "manual" };
} else {
const a = document.getElementById(p + "2HScored"), b = document.getElementById(p + "2HAllowed");
if (a) a.value = selected.map(r => r.h2).join(",");
if (b) b.value = selected.map(r => r.oh2).join(",");
}
try {
if (typeof bbH2PersistModelHistory === "function") bbH2PersistModelHistory(root, side, selected.map(r => ({
id: r.eventId,
time: bbParseEventTimeMs(r.date),
scored: r.h2,
allowed: r.oh2,
modelScored: r.h2,
modelAllowed: r.oh2,
provider: r.provider,
competitionId: r.competitionId || "",
seasonId: r.seasonId || "",
teamId: r.teamId || teamId,
opponentId: r.opponentId || "",
completed: r.completed === true,
regulationScoreVerified: r.regulationScoreVerified === true,
periodsVerified: r.periodsVerified === true,
isHome: r.isHome === true
})));
} catch (_e) {}
return selected.length;
};
const a = write("A"), b = write("B");
return {
ok: a >= 5 && b >= 5,
sampleA: a,
sampleB: b,
source: "the same games as the full-time boxes, regulation time only",
sameEventSample: true
};
}
function bbCombineCorrelatedTotalVolatilityRatio(aRatio, bRatio, rho = BB_TEAM_SCORING_CORRELATION) {
const a = Number(aRatio), b = Number(bRatio), r = Number(rho);
if (!Number.isFinite(a) || !Number.isFinite(b) || !Number.isFinite(r) || a < 0 || b < 0 || r < -1 || r > 1) return NaN;
return Math.sqrt(Math.max(0, a * a + b * b + 2 * r * a * b));
}
