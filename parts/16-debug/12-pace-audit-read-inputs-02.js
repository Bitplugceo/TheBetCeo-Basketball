/* PART of index.html. */
function bbBuildPaceAuditFeatureSide(base, extra, opponentExtra, points, opponentBase) {
base = base || {};
extra = extra || {};
opponentExtra = opponentExtra || {};
opponentBase = opponentBase || {};
const ratio = (n, d) => Number.isFinite(Number(n)) && Number.isFinite(Number(d)) && Number(d) > 0 ? Number((Number(n) / Number(d)).toFixed(5)) : null;
const fga = Number.isFinite(base.fga) ? base.fga : null;
const fta = Number.isFinite(base.fta) ? base.fta : null;
const oreb = Number.isFinite(base.oreb) ? base.oreb : null;
const tov = Number.isFinite(base.tov) ? base.tov : null;
const fgm = Number.isFinite(extra.fgm) ? extra.fgm : null;
const tpm = Number.isFinite(extra.tpm) ? extra.tpm : null;
const tpa = Number.isFinite(extra.tpa) ? extra.tpa : null;
const ftm = Number.isFinite(extra.ftm) ? extra.ftm : null;
const dreb = Number.isFinite(extra.dreb) ? extra.dreb : null;
const oppDreb = Number.isFinite(opponentExtra.dreb) ? opponentExtra.dreb : null;
const tsa = Number.isFinite(fga) && Number.isFinite(fta) ? fga + BB_FT_POSSESSION_COEFFICIENT * fta : null;
const tovDen = Number.isFinite(fga) && Number.isFinite(fta) && Number.isFinite(tov) ? fga + BB_FT_POSSESSION_COEFFICIENT * fta + tov : null;
const orebDen = Number.isFinite(oreb) && Number.isFinite(oppDreb) ? oreb + oppDreb : null;
const available = [];
const out = {
fgm: fgm,
fga: fga,
tpm: tpm,
tpa: tpa,
ftm: ftm,
fta: fta,
oreb: oreb,
dreb: dreb,
drebPct: Number.isFinite(dreb) && dreb >= 0 && Number.isFinite(Number(opponentBase.oreb)) && Number(opponentBase.oreb) >= 0 && dreb + Number(opponentBase.oreb) > 0 ? ratio(dreb, dreb + Number(opponentBase.oreb)) : null,
assists: Number.isFinite(extra.ast) ? extra.ast : null,
steals: Number.isFinite(extra.stl) ? extra.stl : null,
blocks: Number.isFinite(extra.blk) ? extra.blk : null,
personalFouls: Number.isFinite(extra.pf) ? extra.pf : null,
turnovers: tov,
efg: Number.isFinite(fgm) && Number.isFinite(tpm) ? ratio(fgm + .5 * tpm, fga) : null,
twoPointPct: Number.isFinite(fgm) && Number.isFinite(tpm) && Number.isFinite(fga) && Number.isFinite(tpa) ? ratio(fgm - tpm, fga - tpa) : null,
ts: Number.isFinite(points) && Number.isFinite(tsa) ? ratio(points, 2 * tsa) : null,
tovPct: Number.isFinite(tovDen) ? ratio(tov, tovDen) : null,
orebPct: Number.isFinite(orebDen) ? ratio(oreb, orebDen) : null,
freeThrowRate: Number.isFinite(fta) ? ratio(fta, fga) : null,
fieldGoalPct: Number.isFinite(fgm) ? ratio(fgm, fga) : null,
threePointPct: Number.isFinite(tpm) ? ratio(tpm, tpa) : null,
freeThrowPct: Number.isFinite(ftm) ? ratio(ftm, fta) : null,
threePointAttemptRate: Number.isFinite(tpa) ? ratio(tpa, fga) : null
};
[ "efg", "twoPointPct", "ts", "tovPct", "orebPct", "drebPct", "freeThrowRate", "fieldGoalPct", "threePointPct", "freeThrowPct", "threePointAttemptRate" ].forEach(k => {
if (Number.isFinite(out[k]) && (out[k] < 0 || out[k] > (k === "freeThrowRate" ? Infinity : k === "efg" || k === "ts" ? 1.5 : 1))) out[k] = null;
if (Number.isFinite(out[k])) available.push(k);
});
out.availableFeatures = available;
out.featureCount = available.length;
return out;
}
function bbPaceAuditRelativeDisagreement(a, b) {
const x = Number(a), y = Number(b);
if (!(Number.isFinite(x) && x > 0 && Number.isFinite(y) && y > 0)) return NaN;
return Math.abs(x - y) / ((x + y) / 2);
}
const BB_PACE_SELF_DERIVED_MAX_REL_DISAGREEMENT = .1;
const BB_PACE_SELF_DERIVED_MIN_PACE48 = 40;
const BB_PACE_SELF_DERIVED_MAX_PACE48 = 120;
/* Design: one fixed set of limits for every competition; there is no list of approvals to fill. */
function bbPaceAuditResolveConsistencyPolicy(expected) {
expected = expected || {};
const competitionId = String(expected.competitionId || "").trim(), minutes = Number(expected.regulationMinutes);
if (!(minutes === 40 || minutes === 48)) return {
ok: false,
reason: "The game does not last 40 or 48 minutes, so there are no pace limits for it."
};
if (!competitionId) return {
ok: false,
reason: "The competition of this game is not known, so its pace limits can not be set."
};
const seasonId = String(expected.seasonId || "").trim();
const periodKey = String(expected.periodKey || "").trim();
return {
ok: true,
validated: false,
selfDerived: true,
tier: "self_derived_structural",
maxRelativeDisagreement: BB_PACE_SELF_DERIVED_MAX_REL_DISAGREEMENT,
minimumPacePer48: BB_PACE_SELF_DERIVED_MIN_PACE48,
maximumPacePer48: BB_PACE_SELF_DERIVED_MAX_PACE48,
competitionId: competitionId,
seasonId: seasonId || null,
periodKey: periodKey || null,
scope: seasonId ? "competition_season" : "competition",
formula: "FGA - ORB + TOV + 0.44 * FTA",
coefficient: BB_FT_POSSESSION_COEFFICIENT,
basis: "structural_bounds_with_documented_rationale",
referenceGameCount: 0,
minimumReferenceGameCount: 0
};
}
