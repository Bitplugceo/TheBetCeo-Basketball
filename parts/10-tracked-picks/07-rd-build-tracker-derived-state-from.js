/* PART of index.html. */
function finalizeDerivedBucket(bucket, empiricalPrior = 50) {
let wins = Number(bucket.wins || 0);
let losses = Number(bucket.losses || 0);
if (bucket._eventOutcomeMap instanceof Map && bucket._eventOutcomeMap.size) {
wins = 0;
losses = 0;
let eventPushes = 0, eventSettled = 0;
bucket._eventOutcomeMap.forEach(observation => {
const eventDecisive = Number(observation.wins || 0) + Number(observation.losses || 0);
if (eventDecisive > 0) {
wins += Number(observation.wins || 0) / eventDecisive;
losses += Number(observation.losses || 0) / eventDecisive;
eventSettled++;
} else if (Number(observation.pushes || 0) > 0) {
eventPushes++;
eventSettled++;
}
});
bucket.wins = wins;
bucket.losses = losses;
bucket.pushes = eventPushes;
bucket.settled = eventSettled;
delete bucket._eventOutcomeMap;
}
const decisive = wins + losses;
const rawWinRate = decisive ? Number((wins / decisive * 100).toFixed(2)) : null;
const _empiricalPrior = bbStrictFinite(empiricalPrior) ? Math.min(60, Math.max(40, Number(empiricalPrior))) : 50;
const stabilizedWinRate = getStabilizedBucketWinRate(wins, losses, 12, _empiricalPrior);
const reliabilityScore = getBucketReliabilityScore(decisive);
const reliabilityTier = getBucketReliabilityTier(reliabilityScore);
const signalStrength = getBucketSignalStrength(wins, decisive);
const signalDirection = getBucketSignalDirection(signalStrength);
const isActionable = getBucketActionability(decisive, signalStrength);
bucket.decisive = decisive;
bucket.netWins = wins - losses;
bucket.rawWinRate = rawWinRate;
bucket.stabilizedWinRate = stabilizedWinRate;
bucket.reliabilityScore = reliabilityScore;
bucket.reliabilityTier = reliabilityTier;
bucket.signalStrength = signalStrength;
bucket.signalDirection = signalDirection;
bucket.isActionable = isActionable;
bucket.winRate = rawWinRate;
return bucket;
}
function collectDerivedSignals(bucketObject = {}, topN = 12) {
return Object.entries(bucketObject).map(([key, bucket]) => ({
key: key,
...bucket
})).filter(item => item.isActionable).sort((a, b) => {
const aSignal = Math.abs(Number(a.signalStrength || 0));
const bSignal = Math.abs(Number(b.signalStrength || 0));
if (bSignal !== aSignal) return bSignal - aSignal;
if ((b.decisive || 0) !== (a.decisive || 0)) return (b.decisive || 0) - (a.decisive || 0);
return String(a.key).localeCompare(String(b.key));
}).slice(0, topN);
}
function applyResultToDerivedBucket(bucket, pick) {
const status = (typeof TableView !== "undefined" && TableView.isVoid(pick)) ? "void" : bbTrackerPickOutcome(pick) || String(pick?.resultStatus || "pending").toLowerCase();
bucket.picks++;
if (!(bucket._eventOutcomeMap instanceof Map)) Object.defineProperty(bucket, "_eventOutcomeMap", {
value: new Map,
writable: true,
configurable: true,
enumerable: false
});
const idOf = [ [ "e", pick?.eventId ], [ "e", pick?.snapshot?.fixtureMeta?.eventId ], [ "e", pick?.fixtureMeta?.eventId ], [ "f", pick?.fixtureId ], [ "g", pick?.gameId ], [ "s", pick?.sportyEventId ] ].map(([ from, v ]) => { const id = v == null ? "" : String(v).trim(); return id && (/^sr:match:/.test(id) ? "sr|" + id : from + "|" + id); }).find(Boolean);
const eventId = idOf ? normalizeLeagueKey(pick?.league || "") + "|" + idOf : "";
const home = String(pick?.homeTeam || pick?.teamA || pick?.snapshot?.fixtureMeta?.homeTeam || "").trim().toLowerCase();
const away = String(pick?.awayTeam || pick?.teamB || pick?.snapshot?.fixtureMeta?.awayTeam || "").trim().toLowerCase();
const eventDate = String(pick?.eventDate || pick?.snapshot?.fixtureMeta?.eventDate || pick?.fixtureMeta?.eventDate || "").trim();
const fallbackFixtureKey = home && away ? [ normalizeLeagueKey(pick?.league || ""), [ home, away ].sort().join("~"), eventDate ].join("|") : "";
const uniquePick = pick?.pickId || pick?.id || (typeof makeTrackedSignature === "function" ? makeTrackedSignature(pick) : "");
const eventKey = eventId || fallbackFixtureKey || "__independent_pick__" + String(uniquePick || bucket.picks);
const observation = bucket._eventOutcomeMap.get(eventKey) || {
picks: 0,
pending: 0,
wins: 0,
losses: 0,
pushes: 0
};
observation.picks++;
if (status === "pending") observation.pending++; else if (status === "win") observation.wins++; else if (status === "loss") observation.losses++; else if (status === "push") observation.pushes++;
bucket._eventOutcomeMap.set(eventKey, observation);
if (status === "pending") {
bucket.pending++;
return;
}
if (status === "void") return;
bucket.settled++;
if (status === "win") bucket.wins++; else if (status === "loss") bucket.losses++; else if (status === "push") bucket.pushes++;
}
function upsertDerivedBucket(map, key, label, pick) {
if (!key) return;
if (!map.has(key)) {
map.set(key, makeDerivedBucket(label || key));
}
applyResultToDerivedBucket(map.get(key), pick);
}
