/* PART of index.html. Inside installBBAutonomousLearner, piece 8 of 26. */
async function bbALPurgeUnsettleableRecords() {
const EVIDS = [ "401929290", "73713634", "401875312", "74131988", "73495564", "401875325", "73495562", "73713636", "72703348" ];
const doomed = [];
let dropped = 0;
(Array.isArray(g_bbAL.batches) ? g_bbAL.batches : []).forEach(b => {
if (!b || !Array.isArray(b.markets) || !b.markets.length) return;
if (EVIDS.indexOf(String(b.eventId || "")) < 0) return;
if (b.markets.some(m => m && m.result)) return;
doomed.push(String(b.id || ""));
dropped += b.markets.length;
});
let deleted = 0;
const delIds = doomed.filter(Boolean);
if (delIds.length) {
try { deleted = await bbALDeleteBatches(delIds) || 0; } catch (_dE) { deleted = 0; }
}
const failed = delIds.length !== doomed.length || delIds.length > 0 && !deleted;
if (deleted || dropped) {
if (!failed) g_bbAL.lastNotice = "Unsettleable purge: permanently deleted " + deleted + " saved prediction run(s) (" + dropped + " market record(s)) for events that exist in no verified result source. Operator-requested; no graded or settled data was touched.";
bbALInvalidateCaches(true);
bbALSaveMeta();
bbALNotify();
try { if (typeof engineDebug === "function") engineDebug("BBAL: unsettleable purge", {
requested: EVIDS.length,
batches: deleted,
rows: dropped
}); } catch (_lE) {}
}
return {
failed: failed,
requested: EVIDS.length,
batches: deleted,
rows: dropped
};
}
window.bbALPurgeUnsettleableRecords = bbALPurgeUnsettleableRecords;
(function() {
try {
const KEY = "BB_AL_UNSETTLEABLE_PURGE_DONE_V1";
let tries = 0;
const attempt = function() {
try {
tries++;
if (localStorage.getItem(KEY) === "1") return;
if ((typeof bbALVaultUser !== "function" || !bbALVaultUser()) && tries < 6) {
setTimeout(attempt, 5 * 60 * 1000);
return;
}
Promise.resolve(bbALPurgeUnsettleableRecords()).then(function(r) {
if (r && r.failed) throw new Error("not all deleted");
try {
localStorage.setItem(KEY, "1");
} catch (_sE) {}
}).catch(function() {
setTimeout(attempt, 15 * 60 * 1000);
});
} catch (_e) {}
};
setTimeout(attempt, 2 * 60 * 1000);
} catch (_e) {}
})();
