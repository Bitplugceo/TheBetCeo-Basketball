/* PART of index.html. */
const selected = accepted.slice(0, (typeof BB_LIVE_FORM_WINDOW === "number" ? BB_LIVE_FORM_WINDOW : 5));
featureAccepted.sort((a, b) => bbParseEventTimeMs(b.date) - bbParseEventTimeMs(a.date));
const selectedFeatures = featureAccepted.slice(0, BB_LIVE_FORM_WINDOW);
const sources = Array.from(new Set(selected.map(x => x.provider)));
const featureSources = Array.from(new Set(selectedFeatures.map(x => x.provider)));
const featureKeys = [ "efg", "twoPointPct", "ts", "tovPct", "orebPct", "drebPct", "freeThrowRate", "fieldGoalPct", "threePointPct", "freeThrowPct", "threePointAttemptRate" ];
return {
ortg: selected.map(x => x.ortg),
drtg: selected.map(x => x.drtg),
pace: selected.map(x => x.pace),
features: {
A: Object.fromEntries(featureKeys.map(k => [ k, selectedFeatures.map(x => x.featuresA[k]) ])),
B: Object.fromEntries(featureKeys.map(k => [ k, selectedFeatures.map(x => x.featuresB[k]) ]))
},
featureEventIds: selectedFeatures.map(x => x.eventId),
featureDates: selectedFeatures.map(x => x.date),
featureSource: featureSources.join("+") || "unavailable",
featureSampleSize: selectedFeatures.length,
eventIds: selected.map(x => x.eventId),
eventKeys: selected.map(x => x.eventKey),
dates: selected.map(x => x.date),
source: sources.join("+") || "unavailable",
paceRange: selected.length ? {
minimumPacePer48: Math.max(...selected.map(x => x.minimumPacePer48)),
maximumPacePer48: Math.min(...selected.map(x => x.maximumPacePer48))
} : null,
competitionId: targetCompetitionId,
teamId: targetTeamId,
seasonId: targetSeasonId || null,
seasonScopeStatus: targetSeasonId ? "EXACT_TARGET_SEASON_ONLY" : "TARGET_SEASON_UNAVAILABLE_NOT_SEASON_SCOPED",
periodNative: mk !== "ft",
marketKey: mk,
sampleSize: selected.length,
horizons: {
last5: Math.min(5, selected.length)
},
rejected: rej,
reason: selected.length >= 5 ? "Independently validated, pregame, competition-matched possession observations; newest Last-5 window retained." : "Fewer than five validated observations (" + selected.length + " of " + rows.length + " games kept" + (Object.keys(rej).length ? "; left out: " + Object.keys(rej).map(k => k + " " + rej[k]).join(", ") : "") + "); score-input fallback retained. No older pace history is substituted."
};
}
