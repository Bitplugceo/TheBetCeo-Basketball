/* PART of index.html. */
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
