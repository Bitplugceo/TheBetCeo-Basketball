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
function buildTrackerVersionStates() {
const byVersion = new Map;
getAllTrackedPicksForReport().forEach(pick => {
const version = normalizeModelVersion(pick?.modelVersion);
if (!byVersion.has(version)) byVersion.set(version, []);
byVersion.get(version).push(pick);
});
const out = Object.create(null);
byVersion.forEach((rows, version) => {
out[version] = buildTrackerDerivedStateFromPicks(rows);
});
return out;
}
let g_lastDerivedUpdatedAt = null;
function rebuildTrackerDerivedState() {
const rows = (AppState.tracker.state?.activePicks || []).concat(AppState.tracker.state?.archivedPicks || []);
const currentUpdatedAt = (AppState.tracker.state?.updatedAt || "") + "|" + rows.length + "|" + bbTrackerHash53(rows.map(p => p ? (p.pickId || p.id || "") + ":" + (p.resultStatus || "") + ":" + (p.settledAt || "") + ":" + (p.updatedAt || "") : "").join());
if (g_lastDerivedUpdatedAt === currentUpdatedAt && AppState.tracker.derived) {
return AppState.tracker.derived;
}
AppState.tracker.derived = buildTrackerDerivedState();
g_lastDerivedUpdatedAt = currentUpdatedAt;
return AppState.tracker.derived;
}
let g_trackerHydratePromise = null;
let g_trackerHydrateGen = 0;
let g_trackerServerArchiveStripped = false;
let g_trackerFollowupTimer = null;
let g_trackerSaveTimer = null;
let g_deletedSigLock = new Set;
const BB_PERMA_DELETED_PICK_IDS = new Set([ "d62caba2-1113-4925-8ae2-14b46a29008e", "89605dbf-785a-4485-8ea1-26c71f151962", "674343d8-1d98-4519-b0bf-6b22c275a62f", "c75cf6e4-973c-4b28-a1fc-cee17aee142f", "86b46a0b-2a5f-4919-b093-b5706117b374", "9bbc3187-e757-4f44-a255-7118ee9edaca", "3de9058b-9114-4753-ae4a-0cc07fad43ca", "9bc64054-eaf9-426f-869b-6a91df3fd0d3", "c2a6c631-7bf1-437a-89cb-d04fadb8fbcb", "e3076e5c-8a34-4215-afa6-68370854134f", "eae9de9c-3ad1-4ce8-9341-e426dff851b2", "4f1b2f4e-2239-4e5a-8326-f6509d681f62", "282d6a56-ed5b-4667-abfc-1cc8c100a1e1", "946f67e5-33fe-4db6-9159-ebe745b469fe", "665c8cd4-79d6-40b6-bd6d-687759d94a11", "a34bdd44-9198-4155-8a8d-6ffa65ebbb8a", "fb6664fe-ae55-4530-91bc-5456fced13d3", "e7dc330f-1ae6-4033-bde0-6f8c7251c854", "7f55bef1-53ad-4310-a170-50cb3d3611c9", "17d4eb37-a949-4c9e-9664-8578631d91f2", "259114e2-2883-4316-98cf-3802d705a7ac", "0d9491d8-d167-4a0f-98e0-a1a4ed60efab", "4f612f1b-ab7c-4bab-bec3-af1682c2f341", "7430f39d-46ce-437e-831c-60cfe738a21d", "e52bf34c-7719-40f1-806e-3b220fc2f4a3", "dca62ad9-69bb-4e6b-a924-7945186a9add", "e9702fe4-70ae-446a-a2c4-3afcbf4fd74e", "49268084-146c-4c7c-b390-d2ad12c113fd", "8b48a378-fcbb-46a7-b26c-6226f0552569", "339f2cb6-e5e4-4700-8b3a-d5c187acbc92", "9fdb38b7-dcf4-485e-b2c2-545dc9b076e1", "92d206bf-c543-496e-aa08-81480bc81688", "4cce0421-7938-4bb1-872c-e039ef44d845", "529de8c6-eeb2-454e-a994-b5d86f99397a", "b70ebe00-4e1f-4e98-8017-3e7ae98f1b82", "e4688637-45cc-42b5-98c7-283a5c75703a", "c9a8f3be-dae2-40fa-841b-36312efc81c2", "7ceef5c0-b277-4ff4-a248-423fe1ea5b91", "769a1d17-1bf1-41db-832e-74314e350e7d", "23b455a0-0ee9-4853-aea3-e1f69287f278", "83ff935b-1343-461b-bbdf-cc491ff94931", "9fc7e46e-7ae2-4d96-9f8d-70d3ac7bdea2", "a589967a-b967-4db0-ba11-df8659db5e1f", "506a1a61-5671-4fe3-9865-288651393192", "4a8fd4fd-44cb-476e-8429-c90e73d08022", "4a216c4c-29c4-42f6-b5d8-3d73e26348a0", "e380e565-9c06-498a-9db8-1eadd375e918", "47771603-d57f-4eab-8371-a7328223676c", "8c2af8e0-72d7-4b9d-b71a-8f2f36a42250", "5375e3a4-7cd9-4f95-9bd3-dc408e6d6172", "1f1833b7-bc2b-4cc4-b022-00ce9661ceb0", "f0ab3258-57ca-47a5-8549-d6e91a1d23e8", "690591a1-7441-4931-96ba-2b01415f6fcc", "50062836-950c-4ddc-a0e3-60af83dd1e61", "77c21b0d-89b3-409d-add4-b8d1966a3e03", "e3a5085c-e2ec-46e8-8b4f-1c17b90f52d4", "0737570a-58ac-4b04-a0ce-4af971f19305", "c90771b3-357e-4953-ad82-9e8f86fa5e05", "ba690efc-d435-4097-beee-d48402fabd8a", "de4c21d1-230d-4bc8-8a07-c5cd65479247", "b5ce5a5b-f2bc-4e10-8c8e-c20d267fe9f8", "dc856f45-0373-4da1-a432-ac0e5fcf3808", "79ef20af-8e61-44ce-80a1-007498f6282a", "repro|ft|OVER|163.5|actual170" ]);
function bbIsPermaDeletedPick(p) {
return !!(p && p.pickId && BB_PERMA_DELETED_PICK_IDS.has(String(p.pickId)));
}
let g_trackerIgnoreBackdropUntil = 0;
let g_trackerDeleteConfirmResolver = null;
let g_trackerDeleteInFlight = false;
let _lastBackgroundSync = 0;
const BACKGROUND_SYNC_THROTTLE_MS = 6e4;
let g_refreshTrackedPicksInFlight = false;
let g_trackerSaveVersion = 0;
let g_trackerPersistedVersion = 0;
let g_manualSettleInFlight = false;
let g_trackerLocalSaveChain = Promise.resolve();
let g_trackerFlushChain = Promise.resolve();
let g_trackerModalView = "picks";
const TRACKER_DEBUG_LIMIT = 40;
let g_trackerDebugLog = [];
const g_settlementDebugLog = new Map;
class BBLiveStatusMap extends Map {
get(k) {
return super.get(String(k));
}
set(k, v) {
const r = super.set(String(k), v);
try {
if (typeof _liveTickTimer !== "undefined" && !_liveTickTimer && typeof startLiveClockTicker === "function" && document.getElementById("trackerModal") && document.getElementById("trackerModal").classList.contains("open")) startLiveClockTicker();
} catch (_tickStartErr) {}
return r;
}
has(k) {
return super.has(String(k));
}
delete(k) {
return super.delete(String(k));
}
}
let g_liveGameStatus = new BBLiveStatusMap;
function bbLiveScoreValue(v) {
if (v == null || typeof v === "boolean" || String(v).trim() === "") return null;
var n = Number(v);
return Number.isInteger(n) && n >= 0 ? n : null;
}
