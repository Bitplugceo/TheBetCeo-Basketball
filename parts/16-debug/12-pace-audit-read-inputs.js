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
