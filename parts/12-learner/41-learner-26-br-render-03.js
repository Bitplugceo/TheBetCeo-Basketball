/* PART of index.html. Inside installBBAutonomousLearner, piece 26 of 26. */
function bbBrTick() {
try {
if (!g_bbAL.batches.length || bbBrBusy) return;
if (typeof window.bbBgOk === "function" && !window.bbBgOk()) return;
if (window.bbHeavy.busy() && window.bbHeavy.owner() !== "brain") return;
const __rev = Number(window.__bbLegacyLedgerRevision) || 0, __now = Date.now();
if (!bbBr.run.running && __rev === bbBrLastRev && __now - bbBrLastFpAt < 3e5) return;
bbBrLastRev = __rev;
bbBrLastFpAt = __now;
const sig = bboHash(JSON.stringify(bbBrRows().map(({ batch: b, market: m }) => [ b.eventKey, b.eventDateMs, b.capturedAtMs, b.teamAName, b.teamBName, b.league, b.competitionId, m.marketKey, m.side, m.decision, m.result, m.actualValue, m.line, m.edge, m.baseThreshold, m.confidence, m.configFingerprint, m.modelVersion, m.appliedCorrection ]))) + "|" + bbBrEngineFp().fp;
if (bbBr.run.running || sig !== bbBr.sigFull) {
bbBr.sigFull = sig;
bbBrRun(false);
}
} catch (_e) {}
}
setTimeout(function() {
bbALInit().then(function() {
setTimeout(function() {
try {
bbBrRepairLegacyActuals();
} catch (_e) {}
bbBrTick();
}, 3500);
setInterval(bbBrTick, 6e4);
});
}, 0);
bbALInit().then(() => {
if (bbALPendingWrites.length) {
const pending = bbALPendingWrites.splice(0);
pending.forEach(b => bbALPutBatch(b));
}
if (g_bbAL.batches.length) {
bbALScheduleTraining();
}
bbALScheduleLegacyMigration();
});
})();
