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
const eventKey = [ league, competitionKey, eventId ].join("|");
let ev = cp.events[eventKey];
if (!ev) {
ev = cp.events[eventKey] = {
eventId: eventId,
league: league,
eventDateMs: kickoff,
teamA: teamA,
teamB: teamB,
teamAKey: nA,
teamBKey: nB,
roleA: b.roleA || "",
homeTeam: b.homeTeam || "",
awayTeam: b.awayTeam || "",
fixtureMeta: histFixtureMeta(b),
competition: comp,
markets: {},
sourceBatchIds: [],
captures: 0,
conflict: false
};
}
const reversed = histNorm(ev.teamA) === nB && histNorm(ev.teamB) === nA;
if (Math.floor(Number(ev.eventDateMs) / 6e4) !== Math.floor(kickoff / 6e4) || !reversed && (histNorm(ev.teamA) !== nA || histNorm(ev.teamB) !== nB)) {
ev.conflict = true;
changedEvents.add(eventKey);
exclude("EVENT_IDENTITY_CONFLICT", batchId);
processed.set(batchId, bid);
continue;
}
const swapRole = r => r === "home" ? "away" : r === "away" ? "home" : "";
const roleFromBatch = reversed ? swapRole(b.roleA) : b.roleA;
if (ev.roleA && roleFromBatch && ev.roleA !== roleFromBatch) { ev.roleA = ""; ev.roleConflict = true; } else if (!ev.roleA && !ev.roleConflict) ev.roleA = roleFromBatch || "";
ev.captures++;
if (kickoff > ev.eventDateMs) ev.eventDateMs = kickoff;
if (!histListsOk(ev.finalPeriods) || histListsOk(b.finalPeriods) && [ [ "team_a", b.finalPeriods.a ], [ "team_b", b.finalPeriods.b ] ].every(([ mk, list ]) => { const m = (Array.isArray(b.markets) ? b.markets : []).find(m => m && String(m.marketKey || "").toLowerCase() === mk && bbStrictFinite(m.actualValue)); return !m || list.reduce((s, v) => s + v, 0) === Number(m.actualValue); }))
if (b.finalPeriods) ev.finalPeriods = reversed ? { a: b.finalPeriods.b, b: b.finalPeriods.a } : b.finalPeriods;
if (ev.sourceBatchIds.indexOf(batchId) < 0) ev.sourceBatchIds.push(batchId);
const swapMarket = mk => reversed ? mk.replace(/team_([ab])$/, (_t, x) => "team_" + (x === "a" ? "b" : "a")) : mk;
const mRows = Array.isArray(b.markets) ? b.markets : [];
mRows.forEach(m => {
if (!m) return;
const originalMk = String(m.marketKey || "").toLowerCase();
if (String(m.gateClass || "").toUpperCase() === "MARGIN_BLOCK") {
const mid = batchId + "|" + originalMk;
if (!cp.marginBlockedIds[mid]) {
cp.marginBlockedIds[mid] = 1;
cp.marginBlockedRecords = (Number(cp.marginBlockedRecords) || 0) + 1;
}
}
if (/manually settled/i.test(String(m.settlementNote || "")) || m.manualSettlement === true || m.settlementSource === "manual") {
exclude("MANUAL_SETTLEMENT_NOT_AUTO_VERIFIED", batchId + "|" + originalMk);
return;
}
if (m.actualValue == null || !m.settledAt || !Number.isFinite(Date.parse(m.settledAt))) return;
const mk = swapMarket(originalMk);
if (!/^(team_a|team_b|ft|winner|h1_team_a|h1_team_b|q1_team_[ab])$/.test(mk)) return;
let value = bbStrictFinite(m.actualValue) ? Number(m.actualValue) : NaN;
if (!Number.isFinite(value) || (mk === "winner" ? Math.abs(value) > 200 || Math.abs(value - Math.round(value)) > 1e-6 : value < 0 || value > 400)) return;
if (reversed && mk === "winner") value = -value;
const stamp = Date.parse(m.settledAt), prior = ev.markets[mk];
if (!prior || stamp > Number(prior.stamp || 0)) ev.markets[mk] = {
value: value,
stamp: stamp,
settledAt: m.settledAt,
sourceBatchId: bid
}; else if (stamp === Number(prior.stamp || 0) && Math.abs(Number(prior.value) - value) > .01) ev.conflict = true;
});
changedEvents.add(eventKey);
if (!cp.eligibleBatchIds[batchId]) {
cp.eligibleBatchIds[batchId] = 1;
cp.eligibleBatches = (Number(cp.eligibleBatches) || 0) + 1;
}
processed.set(batchId, bid);
}
changedEvents.forEach(eventKey => {
const ev = cp.events[eventKey];
if (!ev || ev.conflict) {
exclude("SETTLEMENT_OR_IDENTITY_CONFLICT", eventKey);
delete store.games["learner:" + cyrb53(eventKey)];
removedFacts.add("learner:" + cyrb53(eventKey));
return;
}
const built = histEventRow(ev);
if (!built.row) {
ev.lastRecoveryReason = built.reason;
delete store.games["learner:" + cyrb53(eventKey)];
ownFacts.delete("learner:" + cyrb53(eventKey));
removedFacts.add("learner:" + cyrb53(eventKey));
return;
}
const row = built.row, gameId = "learner:" + cyrb53(eventKey);
row.id = gameId;
const normA = "learner:" + histNorm(ev.teamA).replace(/[^a-z0-9]+/g, "_");
const normB = "learner:" + histNorm(ev.teamB).replace(/[^a-z0-9]+/g, "_");
store.teams[normA] = ev.teamA;
store.teams[normB] = ev.teamB;
row.h = row.homeKnown ? ev.roleA === "home" ? normA : normB : normA;
row.a = row.homeKnown ? ev.roleA === "home" ? normB : normA : normB;
store.games[gameId] = row;
touchedFacts.add(gameId);
ownFacts.add(gameId);
removedFacts.delete(gameId);
ev.lastRecoveryReason = null;
});
chunkNo++;
if (chunkNo % 10 === 0) {
cp.processedMap = Object.fromEntries(processed);
cp.processed = batches.filter(x => x && processed.get(histBatchId(x)) === histBatchKey(x)).length;
cp.pending = Math.max(0, batches.length - cp.processed);
cp.verifiedEvents = Object.keys(cp.events).length;
cp.recoveredGames = Object.keys(store.games).filter(id => id.indexOf("learner:") === 0 && store.games[id] && store.games[id].sourceProvenance === "verified-pregame-ledger").length;
cp.lastProcessedAt = nowMs();
cp.status = "running";
store.factDiagnostics = {
recoveryVersion: 3,
ledgerBatches: cp.sourceRecords,
ledgerEligibleBatches: cp.eligibleBatches || 0,
ledgerEvents: cp.verifiedEvents || 0,
ledgerGamesAdded: cp.recoveredGames || 0,
marginBlockedRecords: cp.marginBlockedRecords || 0,
rejectedUnverifiedIdentity: cp.exclusionReasons.EVENT_IDENTITY_UNVERIFIED || 0,
rejectedPostKick: cp.exclusionReasons.POST_KICKOFF_CAPTURE || 0,
excluded: cp.excluded || 0,
exclusionReasons: cp.exclusionReasons || {},
recoveryProcessed: cp.processed,
recoveryTotal: cp.sourceRecords,
recoveryPending: Math.max(0, cp.sourceRecords - cp.processed),
recoveryPercent: cp.sourceRecords ? Math.min(99, Math.floor(100 * cp.processed / cp.sourceRecords)) : 0,
recoveryStatus: "RUNNING",
recoveryAt: cp.lastProcessedAt,
backfillPersistence: "saved with the team results"
};
const persist = touchedFacts.size || removedFacts.size ? await writeOwnFacts() : "no new team-result rows in this batch";
store.factDiagnostics.backfillPersistence = persist;
if (/in-memory only/.test(String(persist))) throw new Error("The recovered games could not be saved; they are tried again.");
touchedFacts.clear();
if (!await histCpSave(cp)) {
cp.checkpointSaveFailed = (cp.checkpointSaveFailed || 0) + 1;
store.factDiagnostics.checkpointSaveFailed = cp.checkpointSaveFailed;
}
window.__bbOmegaHistoricalRecoveryState = histRecoverySummary(cp);
FB = null;
try {
refreshUi(true);
} catch (_e) {}
}
await new Promise(r => setTimeout(r, 30));
}
if (pending.length && store) {
cp.processedMap = Object.fromEntries(processed);
cp.sourceRecords = batches.length;
cp.processed = batches.filter(x => x && processed.get(histBatchId(x)) === histBatchKey(x)).length;
cp.pending = Math.max(0, batches.length - cp.processed);
cp.verifiedEvents = Object.keys(cp.events).length;
cp.recoveredGames = Object.keys(store.games).filter(id => id.indexOf("learner:") === 0 && store.games[id] && store.games[id].sourceProvenance === "verified-pregame-ledger").length;
cp.status = cp.pending === 0 ? "complete" : "partial";
cp.completedAt = cp.pending === 0 ? nowMs() : null;
store.factDiagnostics = Object.assign({}, store.factDiagnostics || {}, {
recoveryStatus: cp.status.toUpperCase(),
recoveryProcessed: cp.processed,
recoveryTotal: cp.sourceRecords,
recoveryPending: cp.pending,
recoveryPercent: cp.sourceRecords ? Math.min(100, Math.floor(100 * cp.processed / cp.sourceRecords)) : 0,
recoveryCompletedAt: cp.completedAt || null,
ledgerEvents: cp.verifiedEvents || 0,
ledgerGamesAdded: cp.recoveredGames || 0,
marginBlockedRecords: cp.marginBlockedRecords || 0,
excluded: cp.excluded || 0,
exclusionReasons: cp.exclusionReasons || {}
});
const persist = await writeOwnFacts();
store.factDiagnostics.backfillPersistence = persist;
if (/in-memory only/.test(String(persist))) throw new Error("The recovered games could not be saved; they are tried again.");
if (!await histCpSave(cp)) {
cp.checkpointSaveFailed = (cp.checkpointSaveFailed || 0) + 1;
store.factDiagnostics.checkpointSaveFailed = cp.checkpointSaveFailed;
}
}
window.__bbOmegaHistoricalRecoveryState = histRecoverySummary(cp);
if (pending.length) {
FB = null;
try {
loadFacts(true);
} catch (_e) {}
}
return cp;
}().catch(async e => {
const cp = await histCpLoad() || {};
cp.pendingBeforeRun = 0;
cp.status = "error";
cp.lastError = String(e && e.message || e).slice(0, 240);
cp.lastErrorAt = nowMs();
if (!await histCpSave(cp)) {
cp.checkpointSaveFailed = (cp.checkpointSaveFailed || 0) + 1;
}
window.__bbOmegaHistoricalRecoveryState = histRecoverySummary(cp);
return cp;
}).finally(() => {
histRecoveryBusy = false;
histRecoveryPromise = null;
});
return histRecoveryPromise;
}
