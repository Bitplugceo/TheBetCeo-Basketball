/* PART of index.html. */
/* LOCKED INPUT bbEuroLeagueStatsMap: owner order, do not change. */
function bbEuroLeagueStatsMap(side) {
/* total goes first; what it does not have comes from the next one, and an empty value never covers a good one */
const norm = v => String(v || "").toLowerCase().replace(/[^a-z0-9]/g, "");
const sources = side ? [ side.total, side.teamStats, side.stats, side.team ].filter(x => x && typeof x === "object" && Object.keys(x).length) : [];
const flat = {};
if (!sources.length) Object.assign(flat, bbEuroFlattenStats(side || {}));
for (const src of [ ...sources ].reverse()) for (const [ k, v ] of Object.entries(bbEuroFlattenStats(src))) {
const same = Object.keys(flat).filter(x => norm(x) === norm(k));
if (same.length && !Number.isFinite(bbEuroStatNumber(v))) continue;
same.forEach(x => delete flat[x]);
flat[k] = v;
}
const get = aliases => {
const keys = Object.keys(flat);
for (const a of aliases) {
const target = norm(a);
for (const key of keys) {
if (norm(key) !== target) continue;
const n = bbEuroStatNumber(flat[key]);
if (Number.isFinite(n)) return n;
}
}
return NaN;
};
const twoM = get([ "fieldGoalsMade2", "twoPointsMade", "twoPointFieldGoalsMade", "2PM", "2P Made" ]);
const twoA = get([ "fieldGoalsAttempted2", "twoPointsAttempted", "twoPointFieldGoalsAttempted", "2PA", "2P Attempted" ]);
const threeM = get([ "fieldGoalsMade3", "threePointersMade", "threePointFieldGoalsMade", "3PM", "3P Made" ]);
const threeA = get([ "fieldGoalsAttempted3", "threePointersAttempted", "threePointFieldGoalsAttempted", "3PA", "3P Attempted" ]);
const directFgm = get([ "fieldGoalsMadeTotal", "fieldGoalsMade", "fgm", "FGM" ]);
const directFga = get([ "fieldGoalsAttemptedTotal", "fieldGoalsAttempted", "fga", "FGA" ]);
const fgm = Number.isFinite(directFgm) ? directFgm : Number.isFinite(twoM) && Number.isFinite(threeM) ? twoM + threeM : NaN;
const fga = Number.isFinite(directFga) ? directFga : Number.isFinite(twoA) && Number.isFinite(threeA) ? twoA + threeA : NaN;
const ftm = get([ "freeThrowsMade", "freeThrowMade", "ftm", "FTM" ]);
const fta = get([ "freeThrowsAttempted", "freeThrowAttempted", "fta", "FTA" ]);
const oreb = get([ "offensiveRebounds", "offensiveRebound", "reboundsOffensive", "oreb", "OR" ]);
const dreb = get([ "defensiveRebounds", "defensiveRebound", "reboundsDefensive", "dreb", "DR" ]);
const tov = get([ "turnovers", "turnover", "totalTurnovers", "tov", "TO" ]);
const out = Object.assign({}, flat);
if (fgm > fga) ; else if (Number.isFinite(fgm) && Number.isFinite(fga)) out["fieldGoalsMade-fieldGoalsAttempted"] = fgm + "-" + fga; else {
if (Number.isFinite(fgm)) out.fieldGoalsMade = fgm;
if (Number.isFinite(fga)) out.fieldGoalsAttempted = fga;
}
if (threeM > threeA) ; else if (Number.isFinite(threeM) && Number.isFinite(threeA)) out["threePointFieldGoalsMade-threePointFieldGoalsAttempted"] = threeM + "-" + threeA; else {
if (Number.isFinite(threeM)) out.threePointFieldGoalsMade = threeM;
if (Number.isFinite(threeA)) out.threePointFieldGoalsAttempted = threeA;
}
if (ftm > fta) ; else if (Number.isFinite(ftm) && Number.isFinite(fta)) out["freeThrowsMade-freeThrowsAttempted"] = ftm + "-" + fta; else {
if (Number.isFinite(ftm)) out.freeThrowsMade = ftm;
if (Number.isFinite(fta)) out.freeThrowsAttempted = fta;
}
if (Number.isFinite(oreb)) out.offensiveRebounds = oreb;
if (Number.isFinite(dreb)) out.defensiveRebounds = dreb;
if (Number.isFinite(tov)) out.totalTurnovers = tov;
return out;
}
/* END LOCKED INPUT */
/* LOCKED INPUT bbEuroSideCode: owner order, do not change. */
function bbEuroSideCode(side) {
if (!side || typeof side !== "object") return "";
const nodes = typeof _euroSideIdentityNodes === "function" ? _euroSideIdentityNodes(side) : [ side ];
const raw = nodes.map(node => node && [ node.code, node.teamCode, node.clubCode, node.tlaCode, node.abbreviation, node.shortCode ].find(v => (typeof v === "string" || typeof v === "number") && String(v).trim() !== "")).find(v => v != null);
return raw == null ? "" : String(raw).trim().toUpperCase();
}
/* END LOCKED INPUT */
/* LOCKED INPUT bbEuroSideName: owner order, do not change. */
function bbEuroSideName(side) {
if (!side || typeof side !== "object") return "";
const nodes = typeof _euroSideIdentityNodes === "function" ? _euroSideIdentityNodes(side) : [ side ];
const fields = [ "name", "fullName", "displayName", "clubName", "clubPermanentName", "clubPermanentAlias", "editorialName", "shortName", "abbreviatedName", "sponsor" ];
for (const field of fields) for (const node of nodes) if (node && node[field] != null && String(node[field]).trim()) return String(node[field]).trim();
return "";
}
/* END LOCKED INPUT */
