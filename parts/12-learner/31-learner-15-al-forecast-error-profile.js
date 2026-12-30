/* PART of index.html. Inside installBBAutonomousLearner, piece 15 of 26. */
function bbALForecastFeatureValue(features, key) {
const f = features && typeof features === "object" ? features : {};
const fv = f.featureValues && typeof f.featureValues === "object" ? f.featureValues : {};
const d = f.diagnostics && typeof f.diagnostics === "object" ? f.diagnostics : {};
const advanced = d.advancedStats && typeof d.advancedStats === "object" ? d.advancedStats : {};
const pickNumeric = values => {
for (const v of values) {
const n = bbALNum(v);
if (n != null) return n;
}
return null;
};
if (key === "pace") return pickNumeric([ f.pace, fv.pace, d.pace, d.pacePer48, d.expectedPace, d.recentPacePer48 ]);
if (key === "net") {
const direct = pickNumeric([ f.net, fv.net, d.net, d.netRating ]);
if (direct != null) return direct;
const a = pickNumeric([ d.netA, advanced.netA ]), b = pickNumeric([ d.netB, advanced.netB ]);
return a != null && b != null ? (a + b) / 2 : null;
}
if (key === "ortg") {
const direct = pickNumeric([ f.ortg, f.offensiveRating, fv.ortg, fv.offensiveRating, d.ortg, d.offensiveRating, advanced.ortg ]);
if (direct != null) return direct;
const a = pickNumeric([ d.ortgA, d.teamAOrtg, advanced.ortgA ]), b = pickNumeric([ d.ortgB, d.teamBOrtg, advanced.ortgB ]);
return a != null && b != null ? (a + b) / 2 : null;
}
if (key === "drtg") {
const direct = pickNumeric([ f.drtg, f.defensiveRating, fv.drtg, fv.defensiveRating, d.drtg, d.defensiveRating, advanced.drtg ]);
if (direct != null) return direct;
const a = pickNumeric([ d.drtgA, d.teamADrtg, advanced.drtgA ]), b = pickNumeric([ d.drtgB, d.teamBDrtg, advanced.drtgB ]);
return a != null && b != null ? (a + b) / 2 : null;
}
return null;
}
function bbALForecastFeatureCorrelation(rows, key) {
const pairs = (Array.isArray(rows) ? rows : []).map(r => ({
x: bbALForecastFeatureValue(r && r.features, key),
y: bbALNum(r && r.error)
})).filter(p => p.x != null && p.y != null);
const n = pairs.length;
if (n < 8) return {
n: n,
correlation: null,
status: "INSUFFICIENT_VERIFIED_FEATURE_ROWS"
};
const mx = pairs.reduce((a, p) => a + p.x, 0) / n, my = pairs.reduce((a, p) => a + p.y, 0) / n;
let cov = 0, vx = 0, vy = 0;
pairs.forEach(p => {
const dx = p.x - mx, dy = p.y - my;
cov += dx * dy;
vx += dx * dx;
vy += dy * dy;
});
if (!(vx > 0 && vy > 0)) return {
n: n,
correlation: null,
status: "ZERO_VARIANCE"
};
return {
n: n,
correlation: cov / Math.sqrt(vx * vy),
status: "DESCRIPTIVE_ONLY_NOT_CAUSAL"
};
}
function bbALForecastErrorStats(rows) {
const validRows = (Array.isArray(rows) ? rows : []).filter(r => bbALNum(r && r.error) != null);
const errors = validRows.map(r => bbALNum(r.error));
const n = errors.length;
if (!n) return {
n: 0,
bias: null,
mae: null,
rmse: null,
sd: null,
featureDependence: {
pace: {
n: 0,
correlation: null,
status: "NO_ROWS"
},
net: {
n: 0,
correlation: null,
status: "NO_ROWS"
},
ortg: {
n: 0,
correlation: null,
status: "NO_ROWS"
},
drtg: {
n: 0,
correlation: null,
status: "NO_ROWS"
}
}
};
const bias = errors.reduce((a, b) => a + b, 0) / n;
const mae = errors.reduce((a, b) => a + Math.abs(b), 0) / n;
const rmse = Math.sqrt(errors.reduce((a, b) => a + b * b, 0) / n);
const sd = n >= 2 ? Math.sqrt(errors.reduce((a, b) => a + (b - bias) * (b - bias), 0) / (n - 1)) : null;
const featureDependence = {
pace: bbALForecastFeatureCorrelation(validRows, "pace"),
net: bbALForecastFeatureCorrelation(validRows, "net"),
ortg: bbALForecastFeatureCorrelation(validRows, "ortg"),
drtg: bbALForecastFeatureCorrelation(validRows, "drtg")
};
return {
n: n,
bias: bias,
mae: mae,
rmse: rmse,
sd: sd,
featureDependence: featureDependence
};
}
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
const pairRows = competitionRows.filter(r => bbALPairKey({
marketKey: mk,
competitionId: r.competitionId,
teamAName: r.batch.teamAName,
teamBName: r.batch.teamBName
}) === pairKey);
matchupStats = bbALForecastErrorStats(pairRows);
}
if (matchupStats && matchupStats.n >= BB_AL_FORECAST_ERROR_MIN_MATCHUP_N) {
scope = "exact-matchup";
selectedStats = matchupStats;
}
if (selectedStats) sd = blendSd(baseSd, selectedStats, BB_AL_FORECAST_ERROR_PRIOR_STRENGTH);
const usable = !!(selectedStats && selectedStats.n >= 5 && Number.isFinite(Number(selectedStats.sd)) && Number(selectedStats.sd) > 0 && Number.isFinite(sd) && sd > 0);
const result = {
usable: usable,
sd: Number.isFinite(sd) && sd > 0 ? sd : baseSd,
n: selectedStats ? selectedStats.n : 0,
marketN: marketStats.n,
leagueN: leagueStats.n,
competitionN: competitionStats.n,
teamN: teamStats ? teamStats.n : 0,
matchupN: matchupStats ? matchupStats.n : 0,
bias: selectedStats ? Number(selectedStats.bias) * (selectedStats.n / (selectedStats.n + BB_AL_FORECAST_ERROR_PRIOR_STRENGTH)) : null,
mae: selectedStats ? selectedStats.mae : null,
rmse: selectedStats ? selectedStats.rmse : null,
featureDependence: selectedStats && selectedStats.featureDependence ? selectedStats.featureDependence : {
pace: bbALForecastFeatureCorrelation(competitionRows, "pace"),
net: bbALForecastFeatureCorrelation(competitionRows, "net"),
ortg: bbALForecastFeatureCorrelation(competitionRows, "ortg"),
drtg: bbALForecastFeatureCorrelation(competitionRows, "drtg")
},
scope: usable ? scope : "insufficient-ledger-data",
source: usable ? "verified pregame final all-market forecast errors" : "league-scaled conservative prior",
marketKey: mk,
league: lk,
competitionId: comp || null,
seasonId: season || null,
modelVersion: version,
cutoffMs: cutoff
};
bbALForecastErrorProfileCache.set(cacheKey, result);
return result;
}
/* Design: A record without a price counts like any other; market lines are what matters. */
function bbALGateAllowedForThreshold(m) {
return !!m && (m.gateClass === "PLAY" || m.gateClass === "THRESHOLD_BLOCK") && m.side && bbALNum(m.edge) != null && bbALNum(m.baseThreshold) != null && [ "WIN", "LOSS", "PUSH" ].includes(String(m.result || "").toUpperCase());
}
function bbALGetThresholdEvents(bucket) {
if (bbALThresholdEventsCache.has(bucket)) return bbALThresholdEventsCache.get(bucket);
const rows = bbALLatestByEventMarket(bbALAllMarketRows(), (b, m) => {
if (!bbALRecordPregameEligible(b, m) || !bbALGateAllowedForThreshold(m)) return false;
return bbALBucket(m.marketKey) === bucket;
});
const by = new Map;
rows.forEach(r => {
const k = r.batch.eventKey || r.batch.eventId || r.batch.id;
if (!k) return;
if (!by.has(k)) by.set(k, {
key: k,
eventDateMs: r.batch.eventDateMs,
records: []
});
by.get(k).records.push(r);
});
const result = Array.from(by.values()).sort((a, b) => a.eventDateMs - b.eventDateMs);
bbALThresholdEventsCache.set(bucket, result);
return result;
}
