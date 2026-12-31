/* PART of index.html. */
function derivedMapToObject(map, empiricalPrior = 50) {
const out = Object.create(null);
[ ...map.entries() ].sort((a, b) => {
const A = a[1];
const B = b[1];
if ((B.settled || 0) !== (A.settled || 0)) return (B.settled || 0) - (A.settled || 0);
if ((B.wins || 0) !== (A.wins || 0)) return (B.wins || 0) - (A.wins || 0);
if ((A.losses || 0) !== (B.losses || 0)) return (A.losses || 0) - (B.losses || 0);
return String(a[0]).localeCompare(String(b[0]));
}).forEach(([key, bucket]) => {
out[key] = finalizeDerivedBucket({
...bucket,
_eventOutcomeMap: bucket._eventOutcomeMap
}, empiricalPrior);
});
return out;
}
function buildFallbackProfileKey(pick) {
return [ pick.league || "unknown", pick.marketKey || "other", pick.side || "unknown", pick.edgeBucket || "unknown", pick.lineBucket || "unknown", pick.sampleTier || "unknown", pick.projectionOnly ? "projection_only" : "normal_projection", pick.volatilityBucket || "unknown", pick.injuryBucket || "unknown" ].join("|");
}
function buildFallbackEnvironmentKey(pick) {
const blowoutGap = pick.gameBlowoutGap;
const isBlowout = bbStrictFinite(blowoutGap) && typeof computeEffectivePointThreshold === "function" && computeEffectivePointThreshold(pick.league, pick.marketKey || "ft", 0, {
blowoutGap: blowoutGap
}).blowoutMult > 1;
return [ pick.hasH2H ? "h2h" : "no_h2h", pick.gamePaceGapRisk ? "pace_gap" : "pace_ok", pick.gameDefensiveFloorFlag ? "def_floor" : "def_ok", !bbStrictFinite(blowoutGap) ? "gap_unknown" : isBlowout ? "blowout" : "balanced", pick.gameVolatilityBlock ? "vol_block" : "vol_ok" ].join("|");
}
function buildTrackerDerivedStateFromPicks(inputPicks = []) {
return _bbRdBuildTrackerDerivedStateFromPicks(inputPicks);
}
function _bbRdBuildTrackerDerivedStateFromPicks(inputPicks = []) {
/* Design: a void bet was given back, it is no settled pick */
const all = Array.isArray(inputPicks) ? inputPicks.filter(p => !TableView.isVoid(p)).map(p => ensureTrackedPickKeys(p)) : [];
const priorPicks = all.filter(p => [ "win", "loss" ].includes(bbTrackerPickOutcome(p)));
const priorWins = priorPicks.filter(p => bbTrackerPickOutcome(p) === "win").length;
const empiricalPrior = priorPicks.length >= 30 ? Math.min(60, Math.max(40, priorWins / priorPicks.length * 100)) : 50;
const profileMap = new Map;
const environmentMap = new Map;
const marketSideMap = new Map;
const teamMap = new Map;
const matchupMap = new Map;
all.forEach(pick => {
const profileKey = pick.memoryProfileKey || buildFallbackProfileKey(pick);
const environmentKey = pick.environmentKey || buildFallbackEnvironmentKey(pick);
const marketSideKey = [ pick.league || "unknown", pick.marketKey || "other", pick.side || "unknown" ].join("|");
upsertDerivedBucket(profileMap, profileKey, profileKey, pick);
upsertDerivedBucket(environmentMap, environmentKey, environmentKey, pick);
upsertDerivedBucket(marketSideMap, marketSideKey, marketSideKey, pick);
const marketKey = String(pick.marketKey || "");
if ([ "ft", "h1" ].includes(marketKey)) {
if (pick.homeTeamKey) {
const homeBucketKey = `${pick.league || "unknown"}:${pick.homeTeamKey}`;
upsertDerivedBucket(teamMap, homeBucketKey, pick.homeTeam || pick.homeTeamKey, pick);
}
if (pick.awayTeamKey && pick.awayTeamKey !== pick.homeTeamKey) {
const awayBucketKey = `${pick.league || "unknown"}:${pick.awayTeamKey}`;
upsertDerivedBucket(teamMap, awayBucketKey, pick.awayTeam || pick.awayTeamKey, pick);
}
} else if (marketKey === "team_a" || marketKey === "h1_team_a") {
if (pick.homeTeamKey) {
const homeBucketKey = `${pick.league || "unknown"}:${pick.homeTeamKey}`;
upsertDerivedBucket(teamMap, homeBucketKey, pick.homeTeam || pick.homeTeamKey, pick);
}
} else if (marketKey === "team_b" || marketKey === "h1_team_b") {
if (pick.awayTeamKey) {
const awayBucketKey = `${pick.league || "unknown"}:${pick.awayTeamKey}`;
upsertDerivedBucket(teamMap, awayBucketKey, pick.awayTeam || pick.awayTeamKey, pick);
}
}
if (pick.matchupKey) {
const matchupBucketKey = `${pick.league || "unknown"}:${pick.matchupKey}`;
upsertDerivedBucket(matchupMap, matchupBucketKey, `${pick.homeTeam && pick.homeTeam !== "—" && pick.homeTeam !== "NaN" ? pick.homeTeam : "NaN"} vs ${pick.awayTeam && pick.awayTeam !== "—" && pick.awayTeam !== "NaN" ? pick.awayTeam : "NaN"}`, pick);
}
});
const profiles = derivedMapToObject(profileMap, empiricalPrior);
const environments = derivedMapToObject(environmentMap, empiricalPrior);
const marketSides = derivedMapToObject(marketSideMap, empiricalPrior);
const teams = derivedMapToObject(teamMap, empiricalPrior);
const matchups = derivedMapToObject(matchupMap, empiricalPrior);
return {
totalPicks: all.length,
settledPicks: all.filter(p => !!bbTrackerPickOutcome(p)).length,
profiles: profiles,
environments: environments,
marketSides: marketSides,
teams: teams,
matchups: matchups,
signalBoards: {
profiles: collectDerivedSignals(profiles, 12),
environments: collectDerivedSignals(environments, 12),
marketSides: collectDerivedSignals(marketSides, 12),
teams: collectDerivedSignals(teams, 12),
matchups: collectDerivedSignals(matchups, 12)
},
computedAt: (new Date).toISOString()
};
}
function buildTrackerDerivedState() {
return buildTrackerDerivedStateFromPicks(getLearningTrackedPicks());
}
