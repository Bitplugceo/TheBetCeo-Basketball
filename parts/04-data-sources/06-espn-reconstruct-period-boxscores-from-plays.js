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
if (eventTeam !== teamId && eventTeam !== opponentId) {
result.reason = "A possession-stat play has no exact target/opponent ESPN team ID.";
return result;
}
const eventId = String(play.id || play.sequenceNumber || "");
if (!eventId) {
result.reason = "A possession-stat or scoring play lacks a stable event identifier; duplicate prevention cannot be guaranteed.";
return result;
}
if (ids.has(eventId)) {
result.reason = "Duplicate ESPN play identifier encountered; period totals cannot be trusted.";
return result;
}
ids.add(eventId);
if (isScoringPlay) {
const scoreValue = Number(play.scoreValue);
if (!Number.isInteger(scoreValue) || scoreValue < 1 || scoreValue > 3) {
result.reason = "An ESPN scoring play lacks a valid 1/2/3-point value; period scoring cannot be reconciled.";
return result;
}
/* LOCKED NOTE #85: chosen by the owner, see LOCKED-NOTES.md. */
/* the points fit the kind of the play: a free throw is worth 1 (in the G League one throw can stand for 2 or 3), a basket from the field 2 or 3, and nothing else scores */
const worth = isFreeThrow ? /^(?:nba_gl|usa_nba_g_league)/.test(String(o.league || "").toLowerCase()) ? [ 1, 2, 3 ] : [ 1 ] : isFieldGoalAttempt ? [ 2, 3 ] : [];
if (!worth.includes(scoreValue)) {
result.reason = "An ESPN scoring play has points that do not fit its kind; the play feed cannot be trusted.";
return result;
}
scoringTotals[period][eventTeam] += scoreValue;
scoringEventsSeen++;
}
const c = counters[period][eventTeam];
if (isFreeThrow) c.fta++; else if (isOffensiveRebound) c.oreb++; else if (isTurnover) c.tov++; else if (isFieldGoalAttempt) c.fga++;
if (categoryCount) result.statEvents++;
}
result.playsSeen = plays.length;
if (!result.statEvents) {
result.reason = "No possession-stat events could be classified from the ESPN play feed.";
return result;
}
if (!scoringEventsSeen) {
result.reason = "The ESPN play feed has no explicitly identified scoring events; score-period integrity cannot be established.";
return result;
}
const scoringMismatches = [];
for (let period = 1; period <= regPeriods; period++) {
if (scoringTotals[period][teamId] !== lm[period - 1]) scoringMismatches.push("team.period" + period + ":plays=" + scoringTotals[period][teamId] + ",linescore=" + lm[period - 1]);
if (scoringTotals[period][opponentId] !== lo[period - 1]) scoringMismatches.push("opponent.period" + period + ":plays=" + scoringTotals[period][opponentId] + ",linescore=" + lo[period - 1]);
}
if (scoringMismatches.length) {
result.reason = "ESPN scoring-play points do not exactly reconcile to official period linescores: " + scoringMismatches.join("; ");
return result;
}
const totals = {
team: {
fga: 0,
fta: 0,
oreb: 0,
tov: 0
},
opponent: {
fga: 0,
fta: 0,
oreb: 0,
tov: 0
}
};
for (let period = 1; period <= regPeriods; period++) {
[ "fga", "fta", "oreb", "tov" ].forEach(k => {
totals.team[k] += counters[period][teamId][k];
totals.opponent[k] += counters[period][opponentId][k];
});
}
const official = {
team: mineStats.fields,
opponent: oppStats.fields
};
const keys = [ "fga", "fta", "oreb", "tov" ];
const mismatches = [];
[ "team", "opponent" ].forEach(side => keys.forEach(k => {
if (totals[side][k] !== official[side][k]) mismatches.push(side + "." + k + ":play_by_play=" + totals[side][k] + ",boxscore=" + official[side][k]);
}));
result.reconciliation = {
totals: totals,
official: {
team: {
fga: official.team.fga,
fta: official.team.fta,
oreb: official.team.oreb,
tov: official.team.tov
},
opponent: {
fga: official.opponent.fga,
fta: official.opponent.fta,
oreb: official.opponent.oreb,
tov: official.opponent.tov
}
},
mismatches: mismatches,
scoringTotals: scoringTotals,
officialPeriodScores: {
team: lm.slice(0, regPeriods),
opponent: lo.slice(0, regPeriods)
},
scoringMismatches: scoringMismatches
};
if (mismatches.length) {
result.reason = "ESPN play-by-play possession event totals do not exactly match official full-game boxscore: " + mismatches.join("; ");
return result;
}
const periodMap = {};
const makeSide = c => ({
fieldGoalsAttempted: c.fga,
freeThrowsAttempted: c.fta,
offensiveRebounds: c.oreb,
turnovers: c.tov
});
const addCounters = (a, b) => ({
fga: a.fga + b.fga,
fta: a.fta + b.fta,
oreb: a.oreb + b.oreb,
tov: a.tov + b.tov
});
const makeItem = (teamCounts, oppCounts, pointsFor, pointsAgainst, key) => ({
team: makeSide(teamCounts),
opponent: makeSide(oppCounts),
pointsFor: pointsFor,
pointsAgainst: pointsAgainst,
durationMinutes: typeof bbPaceAuditPeriodDurationMinutes === "function" ? bbPaceAuditPeriodDurationMinutes(o.league, key) : NaN,
source: "espn_summary_plays_reconciled_to_full_game_boxscore",
eventCount: [ teamCounts, oppCounts ].reduce((n, c) => n + c.fga + c.fta + c.oreb + c.tov, 0) /* the events of this part of the game */
});
if (regPeriods === 4) {
for (let p = 1; p <= 4; p++) {
const key = "q" + p, team = counters[p][teamId], opp = counters[p][opponentId];
periodMap[key] = makeItem(team, opp, lm[p - 1], lo[p - 1], key);
}
const h1Team = addCounters(counters[1][teamId], counters[2][teamId]);
const h1Opp = addCounters(counters[1][opponentId], counters[2][opponentId]);
const h2Team = addCounters(counters[3][teamId], counters[4][teamId]);
const h2Opp = addCounters(counters[3][opponentId], counters[4][opponentId]);
periodMap.h1 = makeItem(h1Team, h1Opp, lm[0] + lm[1], lo[0] + lo[1], "h1");
periodMap.h2 = makeItem(h2Team, h2Opp, lm[2] + lm[3], lo[2] + lo[3], "h2");
} else {
for (let p = 1; p <= 2; p++) {
const key = "h" + p;
periodMap[key] = makeItem(counters[p][teamId], counters[p][opponentId], lm[p - 1], lo[p - 1], key);
}
}
result.ok = true;
result.reason = "All regulation possession-stat event counts exactly reconcile to official team boxscore totals, and scoring plays reconcile to every regulation period linescore.";
result.periodBoxscores = periodMap;
result.eventIdentity = {
teamId: teamId,
opponentId: opponentId,
regulationPeriods: regPeriods,
overtimeExcluded: true
};
return result;
}
/* END LOCKED INPUT */
