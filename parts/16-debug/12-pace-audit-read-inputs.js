/* PART of index.html. */
function bbPaceAuditReadStat(sMap, aliases, allowZero, exactOnly) {
if (!sMap || typeof sMap !== "object") return NaN;
const keys = Object.keys(sMap);
const norm = v => String(v == null ? "" : v).toLowerCase().replace(/[^a-z0-9]/g, "");
for (const alias of Array.isArray(aliases) ? aliases : []) {
const want = norm(alias);
let key = keys.find(k => norm(k) === want);
if (key == null && !exactOnly && want.length >= 3) key = keys.find(k => norm(k).indexOf(want) >= 0);
if (key == null) continue;
let raw = sMap[key];
if (raw && typeof raw === "object") raw = raw.displayValue ?? raw.value ?? raw.display ?? null;
if (raw == null || raw === "") continue;
const str = String(raw).trim();
const pair = str.match(/^(-?\d+(?:\.\d+)?)\s*[-/]\s*(-?\d+(?:\.\d+)?)$/);
const n = pair ? Number(pair[2]) : Number(str.replace(/,/g, ""));
if (Number.isFinite(n) && (allowZero ? n >= 0 : n > 0)) return n;
}
return NaN;
}
function bbPaceAuditReadMadeStat(sMap, aliases) {
if (!sMap || typeof sMap !== "object") return NaN;
const keys = Object.keys(sMap);
const norm = v => String(v == null ? "" : v).toLowerCase().replace(/[^a-z0-9]/g, "");
for (const alias of Array.isArray(aliases) ? aliases : []) {
const want = norm(alias);
const key = keys.find(k => norm(k) === want);
if (key == null) continue;
let raw = sMap[key];
if (raw && typeof raw === "object") raw = raw.displayValue ?? raw.value ?? raw.display ?? null;
if (raw == null || raw === "") continue;
const pair = String(raw).trim().match(/^(\d+(?:\.\d+)?)\s*[-/]\s*(\d+(?:\.\d+)?)$/);
const n = pair ? Number(pair[1]) : Number(String(raw).replace(/,/g, ""));
if (Number.isFinite(n) && n >= 0) return n;
}
return NaN;
}
function bbPaceAuditReadPossessionStat(sMap, explicitAliases, pairOnlyAliases, allowZero) {
const direct = bbPaceAuditReadStat(sMap, explicitAliases, allowZero, true);
if (Number.isFinite(direct)) return direct;
if (!sMap || typeof sMap !== "object") return NaN;
const norm = v => String(v == null ? "" : v).toLowerCase().replace(/[^a-z0-9]/g, "");
const keys = Object.keys(sMap);
for (const alias of Array.isArray(pairOnlyAliases) ? pairOnlyAliases : []) {
const key = keys.find(k => norm(k) === norm(alias));
if (key == null) continue;
let raw = sMap[key];
if (raw && typeof raw === "object") raw = raw.displayValue ?? raw.value ?? raw.display ?? null;
const pair = String(raw == null ? "" : raw).trim().match(/^(\d+(?:\.\d+)?)\s*[-/]\s*(\d+(?:\.\d+)?)$/);
if (!pair) continue;
const n = Number(pair[2]);
if (Number.isFinite(n) && (allowZero ? n >= 0 : n > 0)) return n;
}
return NaN;
}
function bbPaceAuditReadInputs(sMap) {
const fields = {
fga: bbPaceAuditReadPossessionStat(sMap, [ "fieldGoalsAttempted", "totalFieldGoalsAttempted", "FGA" ], [ "fieldGoalsMade-fieldGoalsAttempted", "fieldGoals", "FG" ], false),
fta: bbPaceAuditReadPossessionStat(sMap, [ "freeThrowsAttempted", "totalFreeThrowsAttempted", "FTA" ], [ "freeThrowsMade-freeThrowsAttempted", "freeThrows", "FT" ], true),
oreb: bbPaceAuditReadStat(sMap, [ "offensiveRebounds", "totalOffensiveRebounds", "OREB", "offensiveRebound" ], true, true),
tov: bbPaceAuditReadStat(sMap, [ "totalTurnovers", "turnovers", "TO", "TOV" ], true, true)
};
const extras = {
fgm: bbPaceAuditReadMadeStat(sMap, [ "fieldGoalsMade-fieldGoalsAttempted", "fieldGoalsMade", "totalFieldGoalsMade", "FGM", "FG" ]),
tpm: bbPaceAuditReadMadeStat(sMap, [ "threePointFieldGoalsMade-threePointFieldGoalsAttempted", "threePointFieldGoalsMade", "threePointMade", "3PM" ]),
tpa: bbPaceAuditReadStat(sMap, [ "threePointFieldGoalsMade-threePointFieldGoalsAttempted", "threePointFieldGoalsAttempted", "threePointFieldGoalAttempts", "threePointAttempts", "3PA" ], true, true),
ftm: bbPaceAuditReadMadeStat(sMap, [ "freeThrowsMade-freeThrowsAttempted", "freeThrowsMade", "totalFreeThrowsMade", "FTM", "FT" ]),
dreb: bbPaceAuditReadStat(sMap, [ "defensiveRebounds", "DREB", "defensiveRebound" ], true, true),
ast: bbPaceAuditReadStat(sMap, [ "assists", "AST" ], true, true),
stl: bbPaceAuditReadStat(sMap, [ "steals", "STL" ], true, true),
blk: bbPaceAuditReadStat(sMap, [ "blocks", "BLK" ], true, true),
pf: bbPaceAuditReadStat(sMap, [ "personalFouls", "fouls", "PF" ], true, true)
};
const missing = Object.keys(fields).filter(key => !Number.isFinite(fields[key]));
const componentIssues = [];
[ "fga", "fta", "oreb", "tov" ].forEach(key => {
if (Number.isFinite(fields[key]) && !Number.isInteger(fields[key])) componentIssues.push("NON_INTEGER_" + key.toUpperCase());
});
[ "fgm", "tpm", "tpa", "ftm", "dreb", "ast", "stl", "blk", "pf" ].forEach(key => {
if (Number.isFinite(extras[key]) && !Number.isInteger(extras[key])) componentIssues.push("NON_INTEGER_" + key.toUpperCase());
});
if (Number.isFinite(extras.fgm) && Number.isFinite(fields.fga) && extras.fgm > fields.fga) componentIssues.push("FGM_EXCEEDS_FGA");
if (Number.isFinite(extras.tpa) && Number.isFinite(fields.fga) && extras.tpa > fields.fga) componentIssues.push("3PA_EXCEEDS_FGA");
if (Number.isFinite(extras.tpm) && Number.isFinite(extras.tpa) && extras.tpm > extras.tpa) componentIssues.push("3PM_EXCEEDS_3PA");
if (Number.isFinite(extras.tpm) && Number.isFinite(extras.fgm) && extras.tpm > extras.fgm) componentIssues.push("3PM_EXCEEDS_FGM");
if (Number.isFinite(extras.ftm) && Number.isFinite(fields.fta) && extras.ftm > fields.fta) componentIssues.push("FTM_EXCEEDS_FTA");
if (Number.isFinite(fields.oreb) && Number.isFinite(fields.fga)) {
const missedFg = Number.isFinite(extras.fgm) ? fields.fga - extras.fgm : fields.fga;
const missedFt = Number.isFinite(fields.fta) ? Number.isFinite(extras.ftm) ? fields.fta - extras.ftm : fields.fta : 0;
if (fields.oreb > missedFg + missedFt) componentIssues.push("OREB_EXCEEDS_AVAILABLE_MISSES");
}
return {
fields: fields,
extras: extras,
missing: missing,
componentIssues: componentIssues,
complete: missing.length === 0 && componentIssues.length === 0
};
}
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
function bbPaceAuditAcceptStoredPolicy(stored, expected) {
const refused = {
ok: false,
reason: "The saved pace limits are not the ones of this competition and season."
};
if (!stored || stored.tier !== "self_derived_structural" || stored.selfDerived !== true || stored.validated !== false) return refused;
const fresh = bbPaceAuditResolveConsistencyPolicy(expected || {});
if (!fresh.ok) return fresh;
const same = Number(stored.maxRelativeDisagreement) === fresh.maxRelativeDisagreement && Number(stored.minimumPacePer48) === fresh.minimumPacePer48 && Number(stored.maximumPacePer48) === fresh.maximumPacePer48 && String(stored.competitionId || "") === fresh.competitionId && String(stored.seasonId || "") === String(fresh.seasonId || "") && String(stored.periodKey || "") === String(fresh.periodKey || "") && String(stored.formula || "") === fresh.formula && Number(stored.coefficient) === fresh.coefficient;
return same ? fresh : refused;
}
function bbPaceAuditCompetitionIdentity(rowOrRoot, league) {
const row = rowOrRoot || {};
const audit = row.paceAudit && typeof row.paceAudit === "object" ? row.paceAudit : {};
const explicit = String(row.competitionId || row.competitionID || row.competition_id || row.paceCompetitionId || audit.competitionId || audit.paceCompetitionId || "").trim();
if (explicit) return explicit;
const lk = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league || row.league || row.competition || "") : String(league || row.league || row.competition || "").toLowerCase().trim();
const kblCategory = String(row.seasonCategory || row.sc || audit.seasonCategory || audit.sc || "").toUpperCase();
const kblSource = String(row.feedScopeProvider || audit.feedScopeProvider || "");
const kblKey = String(row.feedScopeKey || audit.feedScopeKey || "");
const kblEventId = String(row.eventId || row.id || row.identifier || audit.eventId || "").trim();
const actualKblId = String(row.competitionId || row.competitionID || row.competition_id || audit.competitionId || "").trim();
if (lk === "korea_kbl" && !actualKblId && kblEventId && (row.feedScopeVerified === true || audit.feedScopeVerified === true) && kblSource === "kbl-official-domestic-regular" && kblKey === "kbl:domestic-regular" && [ "R", "P", "PO", "PS" ].includes(kblCategory) && String(row.provider || audit.provider || "").toLowerCase() === "kbl") return "kbl:domestic-regular";
if (typeof bbH2HVerifyIncrowdEuroFeedScope === "function") {
const scope = bbH2HVerifyIncrowdEuroFeedScope(row, lk || league || row.league || row.competition || "");
if (scope && scope.verified === true && scope.key) return "feed:" + String(scope.key);
}
if (lk !== "euroleague" && lk !== "eurocup") return "";
const source = String(row.feedScopeProvider || row.__bbSourceProvider || audit.feedScopeProvider || "");
const key = String(row.feedScopeKey || audit.feedScopeKey || "");
const code = String(row.feedCompetitionCode || row.__bbFeedCompetitionCode || audit.feedCompetitionCode || "").toUpperCase();
const season = String(row.feedSeasonCode || row.__bbSeasonCode || audit.feedSeasonCode || "").toUpperCase();
const expectedCode = typeof getIncrowdEuroCompetition === "function" ? String((getIncrowdEuroCompetition(lk) || {}).competition || "").toUpperCase() : "";
if (expectedCode && code === expectedCode && (row.feedScopeVerified === true || audit.feedScopeVerified === true) && key === "incrowd-euro:" + code && source === "incrowd-euro:" + code && new RegExp("^" + code + "\\d{4}$").test(season)) return "feed:" + key;
return "";
}
function bbPaceAuditCanonicalEventKey(row) {
row = row || {};
const audit = row.paceAudit || row;
const eventId = String(row.eventId || audit.eventId || "");
return eventId ? String(audit.provider || row.provider || "unknown") + "::" + eventId : "";
}
