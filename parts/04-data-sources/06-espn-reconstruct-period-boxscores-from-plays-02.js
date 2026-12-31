/* PART of index.html. */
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
/* LOCKED NOTE #71: chosen by the owner, see LOCKED-NOTES.md. */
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
