/* PART of index.html. Inside fetchScheduleCore, piece 6 of 6. */
competitionName: g.competitionName || null,
competitionClass: bbCompetitionClass(g),
date: g.date || null,
completed: g.completed === true,
provider: g.provider || "espn",
teamId: g.teamId || null,
opponentId: g.opponentId || null
})),
competitionTags5: overallGameRows.slice(0, 20).map(g => ({
eventId: g.eventId,
seasonType: g.seasonType ?? null,
competitionId: g.competitionId || null,
competitionName: g.competitionName || null,
competitionClass: bbCompetitionClass(g),
date: g.date || null,
completed: g.completed === true,
provider: g.provider || "espn",
teamId: g.teamId || null,
opponentId: g.opponentId || null
})),
scoredDates: scoredDates5.slice(0, 20),
ftScoredDates: scoredDates5.slice(0, 20),
allowedDates: allowedDates5.slice(0, 20),
ftAllowedDates: allowedDates5.slice(0, 20),
h1Scored: h1Scored5.slice(0, 20),
h1Allowed: h1Allowed5.slice(0, 20),
h1Scored5: h1Scored5.slice(0, 20),
h1Allowed5: h1Allowed5.slice(0, 20),
h1ScoredDates: h1Scored5Dates.slice(0, 20),
h1AllowedDates: h1Allowed5Dates.slice(0, 20),
h1ScoredDates5: h1Scored5Dates.slice(0, 20),
h1AllowedDates5: h1Allowed5Dates.slice(0, 20),
h1GameRows5: overallGameRows.filter(r => Number.isInteger(r.h1) && Number.isInteger(r.oh1)).slice(0, 20),
lastGameDate: summaries[0]?.date || null,
sos: null
} : null;
}
/* END LOCKED INPUT */
