/* PART of index.html. Inside installBBOmega, piece 3 of 19. */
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
