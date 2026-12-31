/* PART of index.html. Inside installBBAutonomousLearner, piece 7 of 26. */
async function bbInputRepairRun(opts) {
opts = opts || {};
const st = bbIRLoadState();
if (st.phase === "running" && !opts.force) return bbInputRepairStatus();
const runState = {
phase: "running",
cursor: 0,
counts: {
batchesScanned: 0,
batchesRepaired: 0,
marketsRepaired: 0,
mismatches: 0,
insufficientGames: 0,
skipped: 0,
rolesRecovered: 0,
kickoffsRecovered: 0,
complete5: 0,
partial: 0,
periodUnavailable: 0,
ambiguousIdentity: 0
},
version: BB_INPUT_REPAIR_VERSION,
startedAt: new Date().toISOString(),
finishedAt: null,
failedBatchIds: Array.isArray(st.failedBatchIds) ? st.failedBatchIds.slice() : [],
lastError: null
};
const unsaved = new Set(runState.failedBatchIds.map(String));
bbIRPersistState(runState);
window.__bbInputRepairRunning = true;
try {
const auditOnly = opts.auditOnly === true;
const idx = bbIRBuildGameIndex();
const F = typeof loadFacts === "function" ? loadFacts() : null;
const fx = bbIRBuildFactsIndex(F);
const batches = auditOnly ? JSON.parse(JSON.stringify(g_bbAL.batches || [])) : (g_bbAL.batches || []).slice();
const CHUNK = 25;
for (let i = 0; i < batches.length; i += CHUNK) {
const dirty = [];
for (let j = i; j < Math.min(i + CHUNK, batches.length); j++) {
const batch = batches[j];
runState.counts.batchesScanned++;
if (!batch || batch.compact || !Array.isArray(batch.markets)) continue;
let batchDirty = false;
try {
if (bbIRRecoverProvenance(batch, F, runState.counts)) batchDirty = true;
} catch (_provErr) {}
batch.markets.forEach(m => {
try {
const r = bbIRRepairMarket(batch, m, idx, runState.counts, fx);
if (r === "REPAIRED") {
batchDirty = true;
} else if (r !== "REPAIRED" && r !== "ALREADY") runState.counts.skipped++;
} catch (_mErr) {
runState.counts.skipped++;
}
});
if ((batchDirty || unsaved.has(String(batch.id))) && !auditOnly) dirty.push(batch);
}
if (dirty.length) {
{
const save = bbIRSaver(unsaved, runState), bbALSaveBatch = save; /* one failure does not stop the others */
for (const b of dirty) if (await bbALSaveBatch(b)) runState.counts.batchesRepaired++; else runState.counts.saveFailed = (runState.counts.saveFailed || 0) + 1;
}
runState.failedBatchIds = Array.from(unsaved).slice(-2000);
}
runState.cursor = Math.min(i + CHUNK, batches.length);
bbIRPersistState(runState);
await new Promise(resolve => setTimeout(resolve, 0));
}
runState.phase = auditOnly ? "AUDITED" : runState.counts.saveFailed || runState.lastError ? "SAVE_FAILED" : "DONE";
runState.batchesAtDone = batches.length;
runState.newestAtDone = batches.reduce((m, b) => Math.max(m, Number(b && b.capturedAtMs) || 0), 0);
runState.finishedAt = new Date().toISOString();
bbIRPersistState(runState);
window.__bbInputRepairRunning = false;
if (!auditOnly) {
try {
if (typeof window.renderConfigsPanel === "function") window.renderConfigsPanel();
} catch (_e3) {}
}
} catch (broken) {
runState.phase = "SAVE_FAILED";
runState.lastError = String(broken && broken.message || broken);
bbIRPersistState(runState);
} finally {
window.__bbInputRepairRunning = false;
}
return bbInputRepairStatus();
}
window.bbInputRepair = {
run: bbInputRepairRun,
status: bbInputRepairStatus,
reset: () => {
try {
localStorage.removeItem(BB_INPUT_REPAIR_STATE_KEY);
} catch (_e) {}
},
};
