/* PART of index.html. */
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
