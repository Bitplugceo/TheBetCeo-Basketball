/* PART of index.html. Inside installBBAutonomousLearner, piece 3 of 26. */
let differs = false;
[ "result", "actualValue", "actualMargin", "settledAt", "settleSource", "settleSourceKey", "settlementNote", "forecastErrorFinalVerified" ].forEach(k => {
if (vm[k] == null || JSON.stringify(vm[k]) === JSON.stringify(lm[k])) return;
if (k !== "settledAt") differs = true;
lm[k] = vm[k];
});
if (differs) { touched = true; mergedRows++; }
return;
}
lm.result = vm.result;
if (vm.settledAt) lm.settledAt = vm.settledAt;
if (vm.actualValue != null) lm.actualValue = vm.actualValue;
if (vm.actualMargin != null) lm.actualMargin = vm.actualMargin;
if (vm.settleSource) lm.settleSource = vm.settleSource;
if (vm.settleSourceKey) lm.settleSourceKey = vm.settleSourceKey;
if (vm.settlementNote && !lm.settlementNote) lm.settlementNote = vm.settlementNote;
if (vm.forecastErrorFinalVerified) {
lm.forecastErrorFinalVerified = true;
if (vm.forecastErrorFinalSource) lm.forecastErrorFinalSource = vm.forecastErrorFinalSource;
}
touched = true;
mergedRows++;
});
const vmIds = new Set(row.markets.map(vm => String(vm && vm.id || ""))), hasReal = Array.from(vmIds).some(Boolean);
let removed = 0;
const keptMarkets = [];
lb.markets.forEach(lm => {
const lmId = String(lm && lm.id || "");
if (hasReal && lmId && !vmIds.has(lmId) && lm && !lm.result && !lm.settlementNote && !lm.settledAt) {
removed++;
mergedRemoved++;
touched = true;
return;
}
keptMarkets.push(lm);
});
if (removed) lb.markets = keptMarkets;
if (touched) {
try {
bbALRecomputeBatch(lb);
} catch (_rc) {}
bbALSaveBatch(lb);
mergedBatches++;
}
});
}
try {
Object.keys(mergeChecks).forEach(id => { if (nowMs - Number(mergeChecks[id]) >= BB_AL_VAULT_MERGE_COOLDOWN_MS) delete mergeChecks[id]; });
localStorage.setItem(BB_AL_VAULT_MERGE_CHECKS_KEY, JSON.stringify(mergeChecks));
Object.keys(againChecks).forEach(id => { if (nowMs - Number(againChecks[id]) >= 864e5) delete againChecks[id]; });
localStorage.setItem("BB_AL_VAULT_AGAIN_V1", JSON.stringify(againChecks));
} catch (_mcS) {}
const pushed = bbALVaultIdSetLoad(BB_AL_VAULT_PUSHED_KEY, BB_AL_VAULT_ID_SET_CAP);
const extra = [];
let pushErr = "";
localIds.forEach(id => {
if (vaultIds.includes(id) || tombs.has(id) || pushed.has(id)) return;
extra.push(id);
});
if (extra.length) {
byId = new Map((Array.isArray(g_bbAL.batches) ? g_bbAL.batches : []).map(b => [ b && b.id, b ]));
const pushParts = bbALVaultPartitions(extra.map(id => byId.get(id)).filter(b => b && !b.compact));
for (let i = 0; i < pushParts.length; i++) {
try {
await bbALVaultFetch("batches", {
method: "POST",
body: JSON.stringify({
rows: pushParts[i]
})
});
pushParts[i].forEach(b => pushed.add(String(b.id)));
g_bbAL.vault.lastPushAt = bbALNowIso();
} catch (e) {
pushParts[i].forEach(b => bbALVaultBatchQueue.add(b.id));
g_bbAL.vault.lastError = pushErr = String(e && e.message || e);
}
}
bbALVaultIdSetSave(BB_AL_VAULT_PUSHED_KEY, pushed, BB_AL_VAULT_ID_SET_CAP);
}
try { await bbALCompactPass(vaultIds); } catch (_cp) {}
const unsaved = (await Promise.all(puts)).filter(x => x === false).length;
if (unsaved) { restored = Math.max(0, restored - unsaved); partialErr = partialErr || unsaved + " records could not be saved on this phone"; }
g_bbAL.vault.lastTryAt = bbALNowIso();
g_bbAL.vault.lastRestoredCount = restored;
g_bbAL.vault.lastMissedCount = missing.filter(id => !localIds.has(id) && !tombs.has(String(id)) && !(g_bbAL.readyIds && g_bbAL.readyIds.has(String(id)))).length;
/* a part that failed and came with a later try is no fault any more */
if (g_bbAL.vault.lastMissedCount) partialErr = partialErr || fileErr || g_bbAL.vault.lastMissedCount + " records are still missing";
if (!partialErr) g_bbAL.vault.lastRestoreAt = g_bbAL.vault.lastTryAt; else ok = false;
g_bbAL.vault.lastMergedBatches = mergedBatches;
g_bbAL.vault.lastMergedRows = mergedRows;
g_bbAL.vault.lastRemovedRows = mergedRemoved;
if (!pushErr) g_bbAL.vault.lastError = "";
if (partialErr) g_bbAL.vault.lastError = partialErr;
g_bbAL.vault.status = partialErr ? "partial" + (restored ? " \u00b7 restored " + restored : "") : restored || mergedBatches ? "restored " + restored + " \u00b7 merged " + mergedBatches : "synced";
try {
bbIRServerEnable(false);
} catch (_eSrv) {}
if (restored || mergedBatches) {
bbALInvalidateCaches(true);
bbALMarkSizeEstimateDirty();
