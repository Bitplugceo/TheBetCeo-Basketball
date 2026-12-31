/* PART of index.html. Inside installBBOmega, piece 3 of 19. */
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
