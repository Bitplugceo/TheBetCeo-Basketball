/* PART of index.html. Inside installBBAutonomousLearner, piece 19 of 26. */
async function bbALImportFile(input) {
const file = input && input.files && input.files[0];
if (!file) return {
ok: false,
error: "No backup file selected."
};
const stats = {
added: 0,
merged: 0,
markets: 0,
results: 0,
bad: 0
}, intern = new Map;
let reg = null, learner = null, seen = 0, durableCommit = null, durableRowsCommitted = 0;
try {
await bbALInit();
const working = g_bbAL.batches.map(bbALCloneForImport), byId = new Map(working.map(b => [ b && b.id, b ])), changed = new Map;
await bbALStreamBatches(file, h => {
if (!h || h.format !== "BB_AUTONOMOUS_LEARNER_BACKUP") throw new Error("This is not a valid BB learner backup.");
reg = h.tunableRegistry || null;
learner = h.learner || null;
}, async txt => {
let o = null;
try {
o = JSON.parse(txt);
} catch (_e) {
stats.bad++;
return;
}
if (!o || typeof o !== "object" || !o.id || !Array.isArray(o.markets)) {
stats.bad++;
return;
}
await bbALMergeIncomingForAtomicImport(o, byId, intern, reg, stats, changed);
if (++seen % 25 === 0) {
g_bbAL.lastNotice = "Importing… " + seen + " runs read";
await bbALYieldToBrowser();
}
});
const changedRows = Array.from(changed.values());
changedRows.forEach(b => bbALSealOriginalPredictionSnapshot(b, false));
const commit = await bbALPersistImportAtomically(changedRows);
if (!commit.ok) throw new Error("The atomic import commit did not complete.");
durableCommit = commit;
durableRowsCommitted = changedRows.length;
const liveById = new Map(g_bbAL.batches.map(b => [ b && b.id, b ])), again = [];
changed.forEach((row, id) => {
const live = liveById.get(id);
if (live && Array.isArray(live.markets)) {
const byMarket = new Map(row.markets.map(m => [ m && m.id, m ]));
live.markets.forEach(m => {
if (!m || !m.id) return;
const copy = byMarket.get(m.id);
if (!copy) row.markets.push(m); else if (m.result && !copy.result) Object.assign(copy, m);
if ((!copy || m.result) && !again.includes(row)) again.push(row);
});
bbALRecomputeBatch(row);
}
liveById.set(id, row);
});
g_bbAL.batches = Array.from(liveById.values());
for (const row of again) if (!await bbALSaveBatch(row)) stats.postCommitWarnings = (stats.postCommitWarnings || 0) + 1;
try {
if (learner) bbALApplyLearner(learner);
} catch (_learnerApplyError) {
stats.postCommitWarnings = (stats.postCommitWarnings || 0) + 1;
}
