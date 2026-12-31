/* PART of index.html. Inside installBBAutonomousLearner, piece 15 of 26. */
function bbALForecastErrorProfile(league, marketKey, competitionId, seasonId, teamAName, teamBName, priorSd, asOfMs, modelVersion) {
const mk = String(marketKey || "").toLowerCase();
const lk = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league || "unknown") : String(league || "unknown").trim().toLowerCase();
const comp = String(competitionId || "").trim(), season = String(seasonId || "").trim(), version = String(modelVersion || "").trim();
const cutoff = bbALDateMs(asOfMs), fallbackSd = Number(priorSd);
const baseSd = Number.isFinite(fallbackSd) && fallbackSd > 0 ? fallbackSd : 12;
const empty = {
usable: false,
sd: baseSd,
n: 0,
marketN: 0,
leagueN: 0,
competitionN: 0,
teamN: 0,
matchupN: 0,
bias: null,
mae: null,
rmse: null,
scope: "no-safe-as-of-or-model-version",
source: "league-scaled conservative prior",
marketKey: mk,
league: lk,
competitionId: comp || null,
seasonId: season || null,
modelVersion: version || null,
cutoffMs: cutoff
};
if (cutoff == null || !version || !comp || !season) return empty;
const cacheKey = [ lk, mk, comp, season, bbALNormalizeName(teamAName), bbALNormalizeName(teamBName), baseSd, cutoff, version ].join("|");
if (bbALForecastErrorProfileCache.has(cacheKey)) return bbALForecastErrorProfileCache.get(cacheKey);
const rows = bbALForecastErrorRows(mk, cutoff, version);
const leagueRows = rows.filter(r => (typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(r.league || "unknown") : String(r.league || "unknown").trim().toLowerCase()) === lk);
const competitionRows = leagueRows.filter(r => String(r.competitionId) === comp && String(r.seasonId) === season);
const marketStats = bbALForecastErrorStats(rows), leagueStats = bbALForecastErrorStats(leagueRows), competitionStats = bbALForecastErrorStats(competitionRows);
const blendSd = (prior, sample, priorN) => {
if (!sample || !Number.isFinite(Number(sample.sd)) || Number(sample.sd) <= 0 || !(sample.n > 0)) return prior;
const w = sample.n / (sample.n + Math.max(1, Number(priorN) || BB_AL_FORECAST_ERROR_PRIOR_STRENGTH));
return Math.sqrt(Math.max(1e-9, (1 - w) * prior * prior + w * Number(sample.sd) * Number(sample.sd)));
};
let sd = baseSd, scope = "league-scaled conservative prior", selectedStats = null;
if (marketStats.n >= BB_AL_FORECAST_ERROR_MIN_SCOPE_N) {
scope = "market";
selectedStats = marketStats;
}
if (leagueStats.n >= BB_AL_FORECAST_ERROR_MIN_SCOPE_N) {
scope = "league";
selectedStats = leagueStats;
}
if (competitionStats.n >= BB_AL_FORECAST_ERROR_MIN_SCOPE_N) {
scope = "exact-competition";
selectedStats = competitionStats;
}
let teamStats = null, matchupStats = null, teamHistoryRows = [];
const targetA = bbALNormalizeName(teamAName), targetB = bbALNormalizeName(teamBName);
const tm = mk.match(/^(?:(h1|q1)_)?team_([ab])$/);
if (tm && comp) {
const family = (tm[1] ? tm[1] + "_" : "") + "team_";
const candidates = [ "a", "b" ].flatMap(side => bbALForecastErrorRows(family + side, cutoff, version));
const wantedTeam = tm[2] === "b" ? targetB : targetA;
const seenTeamEvents = new Map;
candidates.forEach(r => {
if (String(r.competitionId) !== comp || String(r.seasonId) !== season || (typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(r.league || "unknown") : String(r.league || "unknown").trim().toLowerCase()) !== lk) return;
const rowSide = /team_b$/.test(r.marketKey) ? "b" : "a";
const rowTeam = bbALNormalizeName(rowSide === "b" ? r.batch.teamBName : r.batch.teamAName);
if (!wantedTeam || rowTeam !== wantedTeam) return;
const key = r.competitionId + "|" + r.eventId;
const prev = seenTeamEvents.get(key);
if (!prev || r.capturedAtMs > prev.capturedAtMs) seenTeamEvents.set(key, r);
});
teamHistoryRows = Array.from(seenTeamEvents.values());
teamStats = bbALForecastErrorStats(teamHistoryRows);
if (teamStats.n >= BB_AL_FORECAST_ERROR_MIN_SCOPE_N) {
scope = "exact-competition+team";
selectedStats = teamStats;
}
if (targetA && targetB) {
const pairKey = bbALPairKey({
marketKey: mk,
competitionId: comp,
teamAName: teamAName,
teamBName: teamBName
});
const pairRows = teamHistoryRows.filter(r => bbALPairKey({
marketKey: mk,
competitionId: r.competitionId,
teamAName: r.batch.teamAName,
teamBName: r.batch.teamBName
}) === pairKey);
matchupStats = bbALForecastErrorStats(pairRows);
}
} else if (targetA && targetB && competitionRows.length) {
const pairKey = bbALPairKey({
marketKey: mk,
competitionId: comp,
teamAName: teamAName,
teamBName: teamBName
});
