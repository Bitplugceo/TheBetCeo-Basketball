/* PART of index.html. */
function getPeriodAdvancedSeries(ctx, marketKey, contextRoot) {
const mk = String(marketKey || "ft").toLowerCase();
const supported = [ "ft", "h1", "h2", "q1", "q2", "q3", "q4" ];
if (!supported.includes(mk)) return {
ortg: [],
drtg: [],
pace: [],
eventIds: [],
eventKeys: [],
dates: [],
source: "unsupported_period_market",
periodNative: false,
marketKey: mk,
reason: "Unsupported possession period key."
};
const side = ctx || {};
const overall = side.overall || side;
const root = contextRoot || (typeof AppState !== "undefined" && AppState.context && AppState.context.data || {});
const fixture = root.fixtureMeta || root.fixture || root.matchMeta || root.eventMeta || {};
const targetCompetitionId = String(bbPaceAuditCompetitionIdentity(fixture, root.league || root.leagueKey) || fixture.competitionId || fixture.competitionID || fixture.competition_id || root.competitionId || (typeof bbModelCompetitionId === "function" ? bbModelCompetitionId(root) : "") || "").trim();
const sideKey = root.A === ctx ? "A" : root.B === ctx ? "B" : "";
const selectedSideId = side.teamId || side.selectedTeamId || side.providerTeamId || sideKey && root[sideKey] && (root[sideKey].teamId || root[sideKey].selectedTeamId) || sideKey && typeof selectedTeamIds !== "undefined" && selectedTeamIds && selectedTeamIds[sideKey] || "";
const targetTeamId = String(selectedSideId || "").trim();
const targetSeasonId = String(fixture.seasonId || root.seasonId || overall.activeSeasonId || side.activeSeasonId || "").trim();
const rowPools = [ overall.advancedCandidateRows, side.advancedCandidateRows, overall.paceAuditRowsSeason, side.paceAuditRowsSeason, overall.overallGameRowsSeason, overall.overallGameRows5, overall.gameRows5, overall.overallGameRows, overall.gameRows5, side.inputIntegrity && side.inputIntegrity.overallGameRows ];
const byEvent = new Map;
const periodMetricFor = row => {
const audit = row && (row.paceAudit || row);
if (!audit) return null;
return mk === "ft" ? audit.metrics || null : audit.periods && audit.periods[mk] && audit.periods[mk].metrics || null;
};
const sameMetric = (x, y) => [ "ortg", "drtg", "pacePer48", "possessionsTeam", "possessionsOpponent" ].every(k => {
const present = obj => !!obj && obj[k] != null && !(typeof obj[k] === "string" && obj[k].trim() === "") && typeof obj[k] !== "boolean" && Number.isFinite(Number(obj[k]));
const pa = present(x), pb = present(y);
if (!pa || !pb) return true;
return Math.abs(Number(x[k]) - Number(y[k])) <= .001;
});
rowPools.forEach(function(pool) {
if (!Array.isArray(pool)) return;
pool.forEach(function(row) {
if (!row || row.eventId == null || !String(row.eventId).trim()) return;
const key = bbPaceAuditCanonicalEventKey(row);
if (!key) return;
const prior = byEvent.get(key);
if (!prior) {
byEvent.set(key, Object.assign({}, row, {
__bbCanonicalEventKey: key,
__bbPaceIdentityConflict: false
}));
return;
}
const identityConflict = prior.teamId && row.teamId && String(prior.teamId) !== String(row.teamId) || prior.opponentId && row.opponentId && String(prior.opponentId) !== String(row.opponentId) || prior.competitionId && row.competitionId && String(prior.competitionId) !== String(row.competitionId) || prior.seasonId && row.seasonId && String(prior.seasonId) !== String(row.seasonId);
const oldMetric = periodMetricFor(prior), newMetric = periodMetricFor(row);
const metricConflict = !!(oldMetric && newMetric && !sameMetric(oldMetric, newMetric));
const conflict = !!prior.__bbPaceIdentityConflict || identityConflict || metricConflict;
const oldHasMetric = !!oldMetric, newHasMetric = !!newMetric;
const chosenAudit = newHasMetric && !oldHasMetric ? row.paceAudit : oldHasMetric && !newHasMetric ? prior.paceAudit : row.paceAudit || prior.paceAudit || null;
const merged = Object.assign({}, prior, row);
if (oldMetric || newMetric) {
const mergedMetrics = Object.assign({}, oldMetric || {});
Object.keys(newMetric || {}).forEach(metricKey => {
const nv = newMetric[metricKey], ov = mergedMetrics[metricKey];
const np = nv != null && !(typeof nv === "string" && nv.trim() === "") && typeof nv !== "boolean" && Number.isFinite(Number(nv));
const op = ov != null && !(typeof ov === "string" && ov.trim() === "") && typeof ov !== "boolean" && Number.isFinite(Number(ov));
if (np && !op) mergedMetrics[metricKey] = nv;
});
[ "boxScoreFeatures", "consistencyPolicy" ].forEach(k => { if (mergedMetrics[k] == null && newMetric && newMetric[k] != null) mergedMetrics[k] = newMetric[k]; });
merged.paceAudit = Object.assign({}, chosenAudit || {}, mk === "ft" ? {
metrics: mergedMetrics
} : { periods: Object.assign({}, chosenAudit && chosenAudit.periods, { [mk]: Object.assign({}, prior.paceAudit && prior.paceAudit.periods && prior.paceAudit.periods[mk], row.paceAudit && row.paceAudit.periods && row.paceAudit.periods[mk], { metrics: mergedMetrics }) }) });
}
byEvent.set(key, Object.assign({}, merged, {
__bbCanonicalEventKey: key,
__bbPaceIdentityConflict: conflict,
paceAudit: merged.paceAudit || chosenAudit
}));
});
});
const rows = Array.from(byEvent.values());
const league = String(root.league || root.leagueKey || "");
const cutoff = typeof bbResolvePredictionCutoffMs === "function" ? bbResolvePredictionCutoffMs(null, root) : null;
const empty = reason => ({
ortg: [],
drtg: [],
pace: [],
eventIds: [],
eventKeys: [],
dates: [],
source: "unavailable",
competitionId: targetCompetitionId || null,
periodNative: mk !== "ft",
marketKey: mk,
sampleSize: 0,
reason: reason
});
if (!targetCompetitionId) return empty("An exact target competition ID is required; broad league-family history cannot be mixed into matchup efficiency.");
if (!targetTeamId) return empty("An exact selected team identity is required; possession histories cannot be assigned by display name or team-side position alone.");
if (!Number.isFinite(cutoff)) return empty("A verified upcoming-fixture kickoff cutoff is required before using advanced history.");
if (!targetSeasonId) return empty("An exact target season ID is required; cross-season possession histories are not mixed into the current matchup.");
const seen = new Set, accepted = [], featureAccepted = [];
