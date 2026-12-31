/* PART of index.html. Inside installBBOmega, piece 3 of 19. */
async function recoverHistoricalLedger() {
if (histRecoveryBusy) return histRecoveryPromise;
histRecoveryBusy = true;
histRecoveryPromise = async function() {
let cp = await histCpLoad();
if (!cp || cp.v !== 3) cp = {
v: 3,
processedMap: {},
events: {},
eligibleBatchIds: {},
marginBlockedIds: {},
excludedIds: {},
sourceRecords: 0,
processed: 0,
eligibleBatches: 0,
verifiedEvents: 0,
recoveredGames: 0,
marginBlockedRecords: 0,
excluded: 0,
exclusionReasons: {},
status: "starting",
startedAt: nowMs(),
lastProcessedAt: 0
};
if (!cp.events || typeof cp.events !== "object") cp.events = {};
if (!cp.processedMap || typeof cp.processedMap !== "object") cp.processedMap = {};
if (!cp.eligibleBatchIds || typeof cp.eligibleBatchIds !== "object") cp.eligibleBatchIds = {};
if (!cp.marginBlockedIds || typeof cp.marginBlockedIds !== "object") cp.marginBlockedIds = {};
if (!cp.excludedIds || typeof cp.excludedIds !== "object") cp.excludedIds = {};
const processed = new Map(Object.entries(cp.processedMap));
const st = AL(), batches = st && Array.isArray(st.batches) ? st.batches : [];
cp.sourceRecords = batches.length;
cp.status = "running";
cp.lastError = null;
let store = null;
const touchedFacts = new Set, ownFacts = new Set, removedFacts = new Set;
const writeOwnFacts = async () => {
const fresh = histStoreRead();
ownFacts.forEach(id => { if (store.games[id]) fresh.games[id] = store.games[id]; });
removedFacts.forEach(id => { delete fresh.games[id]; });
Object.keys(store.teams).forEach(id => { if (id.indexOf("learner:") === 0) fresh.teams[id] = store.teams[id]; });
fresh.factDiagnostics = store.factDiagnostics;
store = fresh;
return histStoreWrite(store);
};
const exclude = (reason, batchId) => {
const k = String(batchId || "unknown") + "|" + String(reason);
if (cp.excludedIds[k]) return;
cp.excludedIds[k] = 1;
cp.excluded = (Number(cp.excluded) || 0) + 1;
cp.exclusionReasons[reason] = (Number(cp.exclusionReasons[reason]) || 0) + 1;
};
const pending = batches.filter(b => b && processed.get(histBatchId(b)) !== histBatchKey(b));
cp.pendingBeforeRun = pending.length;
if (!pending.length) {
cp.processed = batches.filter(x => x && processed.get(histBatchId(x)) === histBatchKey(x)).length;
cp.pending = Math.max(0, batches.length - cp.processed);
cp.sourceRecords = batches.length;
cp.lastProcessedAt = nowMs();
if (cp.pending === 0) { cp.status = "complete"; if (!cp.completedAt) cp.completedAt = cp.lastProcessedAt; } else cp.status = "running";
if (!await histCpSave(cp)) cp.checkpointSaveFailed = (cp.checkpointSaveFailed || 0) + 1;
window.__bbOmegaHistoricalRecoveryState = histRecoverySummary(cp);
return cp;
}
if (pending.length) store = histStoreRead();
let chunkNo = 0;
for (let start = 0; start < pending.length; start += HIST_RECOVERY_CHUNK) {
const part = pending.slice(start, start + HIST_RECOVERY_CHUNK), changedEvents = new Set;
for (const b of part) {
const batchId = histBatchId(b), bid = histBatchKey(b);
if (processed.get(batchId) === bid) continue;
const kickoff = Number(b.eventDateMs), captured = Number(b.capturedAtMs), eventId = String(b.eventId || "");
if (b.eventIdVerified !== true || b.eventIdentityVerified !== true || b.eventDateVerified !== true || !eventId || /^manual-/i.test(eventId)) {
exclude("EVENT_IDENTITY_UNVERIFIED", batchId);
processed.set(batchId, bid);
continue;
}
if (!Number.isFinite(kickoff) || kickoff <= 0 || !Number.isFinite(captured) || captured <= 0) {
exclude("EVENT_DATE_MISSING", batchId);
processed.set(batchId, bid);
continue;
}
if (captured >= kickoff) {
exclude("POST_KICKOFF_CAPTURE", batchId);
processed.set(batchId, bid);
continue;
}
if (b.homeAwayReversedWarning) {
exclude("HOME_AWAY_IDENTITY_WARNING", batchId);
processed.set(batchId, bid);
continue;
}
const teamA = String(b.teamAName || "").trim(), teamB = String(b.teamBName || "").trim(), nA = histNorm(teamA), nB = histNorm(teamB);
if (!teamA || !teamB || !nA || !nB || nA === nB) {
exclude("TEAM_NAMES_UNRESOLVED", batchId);
processed.set(batchId, bid);
continue;
}
const league = factLeague(b.league || "unknown"), comp = histCompetition(b);
const competitionKey = comp.id != null ? "id:" + String(comp.id) : comp.name ? "name:" + factLeague(comp.name) : "league:" + league;
