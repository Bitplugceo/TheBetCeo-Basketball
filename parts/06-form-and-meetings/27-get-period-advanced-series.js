/* PART of index.html. */
/* Design: The full game and both halves are worked out by the shared formula file (BBEvidence), the same one the learner
   uses to replay them. These two functions hand it its inputs: "bbFormulaInputs" the averages, the league average and the
   points for home court and rest; "bbH2HWeightInputs" what decides the weight of the games against each other. */
function bbFormulaInputs(averages, leagueTeamAverage, maxTotalMove, pointsA, pointsB) {
const num = (v, none) => bbStrictFinite(v) ? Number(v) : none;
return { v: (Array.isArray(averages) ? averages : []).map(v => num(v, NaN)), b: num(leagueTeamAverage, NaN), c: num(maxTotalMove, NaN), x: [ num(pointsA, 0), num(pointsB, 0) ], h: null, y: null, i: null };
}
function bbTeamPoints(inputs) {
return window.BBEvidence.teamPoints(window.BBEvidence.soundInputs(inputs)) || { a: NaN, b: NaN, w: 0 };
}
function bbH2HWeightInputs(lenA, lenB, context = {}) {
const nA = bbStrictFinite(lenA) ? Math.max(0, Number(lenA)) : 0;
const nB = bbStrictFinite(lenB) ? Math.max(0, Number(lenB)) : 0;
const n = Math.min(nA, nB);
const league = String(context.league || "");
const minValid = Number(BB_PROTECTED_EDGE_POLICY?.h2h?.minValid ?? 3);
if (n < minValid || context?.enabled === false) return null;
const marketKey = String(context.marketKey || "ft").toLowerCase();
const param = (key, fallback, min, max) => {
let value = fallback;
try {
const candidate = Number(getParam(key, league, marketKey) ?? fallback);
if (Number.isFinite(candidate)) value = candidate;
} catch (_paramErr) {}
return Math.max(min, Math.min(max, value));
};
const volLimit = typeof getMarketVolLimit === "function" ? Number(getMarketVolLimit(league, marketKey)) : NaN;
if (!Number.isFinite(volLimit) || volLimit <= 0) return null;
const volRatio = bbStrictFinite(context.volRatio) ? Math.max(1, Number(context.volRatio)) : 1;
const volatilityPenalty = 1 + Math.max(0, volRatio - 1) * param("h2hVolRiskSlope", .4, 0, 2);
const injuryA = bbStrictFinite(context.injMultA) ? Math.max(0, Math.min(1, Number(context.injMultA))) : 1;
const injuryB = bbStrictFinite(context.injMultB) ? Math.max(0, Math.min(1, Number(context.injMultB))) : 1;
const injuryGapPenalty = 1 + Math.abs(injuryA - injuryB) * param("h2hInjuryRiskSlope", 1.5, 0, 5);
const nbaFtVolLimit = Number(getMarketVolLimit("nba", "ft"));
const blowoutLimit = Number.isFinite(nbaFtVolLimit) && nbaFtVolLimit > 0 ? param("h2hBlowoutGapThreshold", 15, 0, 1e3) * (volLimit / nbaFtVolLimit) : NaN;
const factorRaw = bbStrictFinite(context.h2hFactor) ? Number(context.h2hFactor) : Number(getParam("h2hFactor", league, marketKey) ?? 1);
const factor = clampNumber(factorRaw, Number(TUNABLE_PARAM_REGISTRY.h2hFactor.min), Number(TUNABLE_PARAM_REGISTRY.h2hFactor.max));
const baseScale = bbStrictFinite(context.baseScale) ? Math.max(0, Math.min(1, Number(context.baseScale))) : 1;
const tier = String(context.sampleTier || "").toLowerCase();
let tierFactor = 1;
try {
if (tier === "insufficient") tierFactor = Number(getParam("h2hTierInsufficientPenalty", league, marketKey) ?? .55);
} catch (_tierErr) {
tierFactor = tier === "insufficient" ? .55 : 1;
}
if (!Number.isFinite(tierFactor) || tierFactor < 0) tierFactor = 1;
const temporalFactor = bbStrictFinite(context.temporalFactor) ? Math.max(0, Math.min(1, Number(context.temporalFactor))) : 1;
const contextContinuityFactor = bbStrictFinite(context.contextContinuityFactor) ? Math.max(0, Math.min(1, Number(context.contextContinuityFactor))) : 1;
const capRaw = typeof window !== "undefined" && window.bbOmega && typeof window.bbOmega.coreWeight === "function" ? window.bbOmega.coreWeight("h2h", Number(getParam("h2hMaxWeight", league, marketKey) ?? FIXED_BLEND.h2hWeight), league, marketKey) : Number(getParam("h2hMaxWeight", league, marketKey) ?? FIXED_BLEND.h2hWeight);
const maxWeight = Number.isFinite(capRaw) ? Math.max(0, Math.min(1, capRaw)) : Math.max(0, Math.min(1, FIXED_BLEND.h2hWeight));
const share = bbH2HRampShare(n, league, marketKey) / (volatilityPenalty * injuryGapPenalty) * factor * baseScale * tierFactor * (temporalFactor > 0 ? 1 : 0) * contextContinuityFactor;
return [ maxWeight, share, volLimit, param("h2hDivergenceThreshold", .12, 0, 1), param("h2hDivergenceSlope", 2.5, 0, 10), blowoutLimit, param("h2hBlowoutRisk", .2, 0, 1) ];
}
function getH2HWeight(lenA, lenB, context = {}) {
const inputs = bbH2HWeightInputs(lenA, lenB, context), size = v => bbStrictFinite(v) ? Math.max(0, Number(v)) : 0;
return inputs ? window.BBEvidence.h2hWeight([ NaN, NaN ].concat(inputs), size(context.divergence), size(context.blowoutGap)) : 0;
}
function getCombinedOffDefVolatilityRatio(scoredSeries, allowedSeries, leagueVolLimit) {
const cleanS = Array.isArray(scoredSeries) ? scoredSeries.filter(v => bbStrictFinite(v)).map(Number) : [];
const cleanA = Array.isArray(allowedSeries) ? allowedSeries.filter(v => bbStrictFinite(v)).map(Number) : [];
if (cleanS.length < 3 || cleanA.length < 3) return NaN;
const limit = Number(leagueVolLimit);
if (!Number.isFinite(limit) || limit <= 0) return NaN;
const sdS = stdDev(cleanS);
const sdA = stdDev(cleanA);
if (!Number.isFinite(sdS) || !Number.isFinite(sdA)) return NaN;
return Math.sqrt(.5 * sdS * sdS + .5 * sdA * sdA) / limit;
}
function getSampleTier(...arrays) {
if (!arrays.length) return "insufficient";
const counts = arrays.map(a => Array.isArray(a) ? a.slice(0, 20).reduce((n, v) => n + (bbStrictFinite(v) ? 1 : 0), 0) : 0);
const minCount = Math.min(...counts);
const minValid = Math.max(1, Math.min(5, Number(BB_PROTECTED_EDGE_POLICY?.recentForm?.minValid) || 5));
return minCount < minValid ? "insufficient" : "full";
}
function finiteCount(arr) {
return Array.isArray(arr) ? arr.reduce((n, v) => n + (bbStrictFinite(v) ? 1 : 0), 0) : 0;
}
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
const rej = {};
const no = k => { rej[k] = (rej[k] || 0) + 1; };
rows.forEach(function(r) {
if (!r) return;
if (r.__bbPaceIdentityConflict) return no("identityConflict");
if (!r.paceAudit) return no("noBoxScore");
if (r.completed !== true || r.paceAudit.completed !== true) return no("notCompleted");
if (r.paceAudit.overtimeVerified !== true) return no("otUnverified");
const rowCompetitionId = String(bbPaceAuditCompetitionIdentity(r, league) || "").trim();
if (rowCompetitionId !== targetCompetitionId) return no("otherCompetition");
if (String(r.teamId || "").trim() !== targetTeamId) return no("otherTeam");
const rowSeasonId = String(r.seasonId || r.paceAudit.seasonId || "").trim();
if (targetSeasonId && rowSeasonId !== targetSeasonId) return no(rowSeasonId ? "otherSeason" : "noSeasonId");
const eventId = String(r.eventId || r.paceAudit.eventId || "");
const eventKey = String(r.__bbCanonicalEventKey || bbPaceAuditCanonicalEventKey(r));
if (!eventId || !eventKey || !r.teamId || !r.opponentId || String(r.teamId) === String(r.opponentId)) return no("noIdentity");
if (typeof bbLedgerRowHasVerifiedCompetition === "function" && !bbLedgerRowHasVerifiedCompetition(r, league)) return no("competitionUnverified");
const date = r.date || r.paceAudit.date;
if (!date || !bbEventStrictlyBeforeCutoff(date, cutoff)) return no("afterCutoff");
const audit = r.paceAudit;
let m = null, policy = {
ok: false
};
if (mk === "ft") {
if (audit.status !== "available") return no("box:" + String(audit.status || "none").slice(0, 24));
if (audit.overtime === true) return no("overtimeGame");
m = audit.metrics || {};
policy = bbPaceAuditAcceptStoredPolicy(audit.consistencyPolicy || m.consistencyPolicy, {
competitionId: bbPaceAuditCompetitionIdentity(r, league),
seasonId: r.seasonId || audit.seasonId,
regulationMinutes: audit.regulationMinutes || (typeof getLeagueRegulationMinutes === "function" ? getLeagueRegulationMinutes(league) : NaN)
});
} else {
const p = audit.periods && audit.periods[mk];
if (!p || p.status !== "available" || !p.metrics) return no("noPeriodBox");
m = p.metrics;
policy = bbPaceAuditAcceptStoredPolicy(m.consistencyPolicy, {
competitionId: bbPaceAuditCompetitionIdentity(r, league),
seasonId: r.seasonId || audit.seasonId,
periodKey: mk,
regulationMinutes: audit.regulationMinutes || (typeof getLeagueRegulationMinutes === "function" ? getLeagueRegulationMinutes(league) : NaN)
});
}
if (!policy.ok) return no("policy:" + String(policy.reason || policy.code || "rejected").slice(0, 30));
if (seen.has(eventKey)) return no("duplicate");
if (!bbStrictFinite(m.ortg) || !bbStrictFinite(m.drtg) || !bbStrictFinite(m.pacePer48)) return no("noRatings");
const ortg = Number(m.ortg), drtg = Number(m.drtg), pace = Number(m.pacePer48);
if (!(Number.isFinite(ortg) && ortg > 0 && Number.isFinite(drtg) && drtg > 0 && Number.isFinite(pace) && pace > 0)) return no("badRatings");
seen.add(eventKey);
accepted.push({
eventId: eventId,
eventKey: eventKey,
date: String(date),
ortg: ortg,
drtg: drtg,
pace: pace,
minimumPacePer48: policy.minimumPacePer48,
maximumPacePer48: policy.maximumPacePer48,
provider: String(audit.provider || r.provider || "unknown")
});
if (mk === "ft") {
const bf = (audit.metrics || {}).boxScoreFeatures || {}, fA = bf.team || {}, fB = bf.opponent || {};
const featureA = {
efg: fA.efg,
twoPointPct: fA.twoPointPct,
ts: fA.ts,
tovPct: fA.tovPct,
orebPct: fA.orebPct,
freeThrowRate: fA.freeThrowRate,
fieldGoalPct: fA.fieldGoalPct,
threePointPct: fA.threePointPct,
freeThrowPct: fA.freeThrowPct,
threePointAttemptRate: fA.threePointAttemptRate,
drebPct: fA.drebPct
};
const featureB = {
efg: fB.efg,
twoPointPct: fB.twoPointPct,
ts: fB.ts,
tovPct: fB.tovPct,
orebPct: fB.orebPct,
freeThrowRate: fB.freeThrowRate,
fieldGoalPct: fB.fieldGoalPct,
threePointPct: fB.threePointPct,
freeThrowPct: fB.freeThrowPct,
threePointAttemptRate: fB.threePointAttemptRate,
drebPct: fB.drebPct
};
if (Object.values(featureA).some(Number.isFinite) || Object.values(featureB).some(Number.isFinite)) featureAccepted.push({
eventId: eventId,
eventKey: eventKey,
date: String(date),
provider: String(audit.provider || r.provider || "unknown"),
featuresA: featureA,
featuresB: featureB
});
}
});
accepted.sort((a, b) => bbParseEventTimeMs(b.date) - bbParseEventTimeMs(a.date));
const selected = accepted.slice(0, (typeof BB_LIVE_FORM_WINDOW === "number" ? BB_LIVE_FORM_WINDOW : 10));
featureAccepted.sort((a, b) => bbParseEventTimeMs(b.date) - bbParseEventTimeMs(a.date));
const selectedFeatures = featureAccepted.slice(0, BB_LIVE_FORM_WINDOW);
const sources = Array.from(new Set(selected.map(x => x.provider)));
const featureSources = Array.from(new Set(selectedFeatures.map(x => x.provider)));
const featureKeys = [ "efg", "twoPointPct", "ts", "tovPct", "orebPct", "drebPct", "freeThrowRate", "fieldGoalPct", "threePointPct", "freeThrowPct", "threePointAttemptRate" ];
return {
ortg: selected.map(x => x.ortg),
drtg: selected.map(x => x.drtg),
pace: selected.map(x => x.pace),
features: {
A: Object.fromEntries(featureKeys.map(k => [ k, selectedFeatures.map(x => x.featuresA[k]) ])),
B: Object.fromEntries(featureKeys.map(k => [ k, selectedFeatures.map(x => x.featuresB[k]) ]))
},
featureEventIds: selectedFeatures.map(x => x.eventId),
featureDates: selectedFeatures.map(x => x.date),
featureSource: featureSources.join("+") || "unavailable",
featureSampleSize: selectedFeatures.length,
eventIds: selected.map(x => x.eventId),
eventKeys: selected.map(x => x.eventKey),
dates: selected.map(x => x.date),
source: sources.join("+") || "unavailable",
paceRange: selected.length ? {
minimumPacePer48: Math.max(...selected.map(x => x.minimumPacePer48)),
maximumPacePer48: Math.min(...selected.map(x => x.maximumPacePer48))
} : null,
competitionId: targetCompetitionId,
teamId: targetTeamId,
seasonId: targetSeasonId || null,
seasonScopeStatus: targetSeasonId ? "EXACT_TARGET_SEASON_ONLY" : "TARGET_SEASON_UNAVAILABLE_NOT_SEASON_SCOPED",
periodNative: mk !== "ft",
marketKey: mk,
sampleSize: selected.length,
horizons: {
last5: Math.min(5, selected.length)
},
rejected: rej,
reason: selected.length >= 5 ? "Independently validated, pregame, competition-matched possession observations; newest Last-10 window retained." : "Fewer than five validated observations (" + selected.length + " of " + rows.length + " games kept" + (Object.keys(rej).length ? "; left out: " + Object.keys(rej).map(k => k + " " + rej[k]).join(", ") : "") + "); score-input fallback retained. No older pace history is substituted."
};
}
