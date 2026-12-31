/* PART of index.html. */
/* LOCKED INPUT bbEspnReconstructPeriodBoxscoresFromPlays: owner order, do not change. */
function bbEspnReconstructPeriodBoxscoresFromPlays(payload, options) {
const o = options || {};
const result = {
ok: false,
source: "espn_summary_plays",
reason: "Play-by-play period components are unavailable.",
playsSeen: 0,
statEvents: 0,
periodBoxscores: null,
reconciliation: null
};
const plays = payload && Array.isArray(payload.plays) ? payload.plays : null;
const teamId = String(o.teamId == null ? "" : o.teamId);
const opponentId = String(o.opponentId == null ? "" : o.opponentId);
const regPeriods = Number(o.regulationPeriods);
const regulationMinutes = Number(o.regulationMinutes);
const mineStats = bbPaceAuditReadInputs(o.teamStats);
const oppStats = bbPaceAuditReadInputs(o.opponentStats);
const lm = Array.isArray(o.teamLineScores) ? o.teamLineScores.map(Number) : [];
const lo = Array.isArray(o.opponentLineScores) ? o.opponentLineScores.map(Number) : [];
if (!plays || !plays.length) {
result.reason = "ESPN summary has no play-by-play array.";
return result;
}
if (!teamId || !opponentId || teamId === opponentId) {
result.reason = "Target and opponent ESPN team identities are incomplete or conflicting.";
return result;
}
if (![ 2, 4 ].includes(regPeriods) || !Number.isFinite(regulationMinutes) || regulationMinutes <= 0) {
result.reason = "Competition regulation period structure or duration is not verified.";
return result;
}
if (o.overtime === true) {
result.reason = "Overtime game: aggregate final boxscore totals cannot validate regulation-only play components.";
return result;
}
if (!mineStats.complete || !oppStats.complete || mineStats.componentIssues.length || oppStats.componentIssues.length) {
result.reason = "Official full-game team boxscore lacks valid FGA/FTA/OREB/TOV totals for reconciliation.";
return result;
}
if (lm.length < regPeriods || lo.length < regPeriods || !lm.slice(0, regPeriods).every(v => Number.isInteger(v) && v >= 0) || !lo.slice(0, regPeriods).every(v => Number.isInteger(v) && v >= 0) || lm.slice(0, regPeriods).reduce((a, b) => a + b, 0) !== Number(o.pointsFor) || lo.slice(0, regPeriods).reduce((a, b) => a + b, 0) !== Number(o.pointsAgainst)) {
result.reason = "Official regulation linescores do not reconcile to the regulation score pair.";
return result;
}
const ids = new Set;
const counters = {};
const scoringTotals = {};
let scoringEventsSeen = 0;
for (let period = 1; period <= regPeriods; period++) {
counters[period] = {
[teamId]: {
fga: 0,
fta: 0,
oreb: 0,
tov: 0
},
[opponentId]: {
fga: 0,
fta: 0,
oreb: 0,
tov: 0
}
};
scoringTotals[period] = {
[teamId]: 0,
[opponentId]: 0
};
}
const norm = v => String(v == null ? "" : v).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
for (const play of plays) {
if (!play || typeof play !== "object" || play.valid === false) continue;
const text = String(play.text || play.shortText || play.shortAlternativeText || "");
const typeText = String((typeof play.type === "string" ? play.type : play.type && (play.type.text || play.type.name)) || play.typeText || "");
const combined = norm(typeText + " " + text);
const isFreeThrow = /\bfree throw\b/.test(combined);
const isOffensiveRebound = /\boffensive rebound\b/.test(combined) || norm(typeText) === "offensive rebound";
const isTurnover = /\bturnover\b/.test(combined) || /\bshot clock violation\b/.test(combined);
const explicitShootingFlag = play.shootingPlay === true;
const textShot = /\b(?:makes?|misses?|made|missed|blocked)\b.*\b(?:[23]\s*[- ]?pt|two point|three point|jump shot|jumper|layup|dunk|hook shot|tip in|fadeaway|field goal|shot)\b/i.test(text);
const isFieldGoalAttempt = !isFreeThrow && (explicitShootingFlag || textShot || /\bfield goal attempt\b/.test(combined));
const categoryCount = Number(isFreeThrow) + Number(isOffensiveRebound) + Number(isTurnover) + Number(isFieldGoalAttempt);
const isScoringPlay = play.scoringPlay === true;
if (!categoryCount && !isScoringPlay) continue;
if (categoryCount > 1) {
result.reason = "One ESPN play matched multiple possession-stat event classes; feed requires review.";
return result;
}
const rawPeriod = play.period && typeof play.period === "object" ? play.period.number ?? play.period.value : play.periodNumber ?? play.period;
const period = Number(rawPeriod);
if (!Number.isInteger(period) || period < 1 || period > regPeriods) {
result.reason = "A possession-stat play has no valid regulation period identity (or appears in overtime).";
return result;
}
let eventTeam = play.team && typeof play.team === "object" ? play.team.id ?? play.team.teamId : play.teamId ?? null;
if (eventTeam == null && play.team && typeof play.team === "object" && play.team.$ref) {
const m = String(play.team.$ref).match(/\/teams\/(\d+)(?:\?|$)/i);
if (m) eventTeam = m[1];
}
eventTeam = eventTeam == null ? "" : String(eventTeam);
