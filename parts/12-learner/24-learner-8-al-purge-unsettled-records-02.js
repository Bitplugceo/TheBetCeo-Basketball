/* PART of index.html. Inside installBBAutonomousLearner, piece 8 of 26. */
async function bbALPurgeUnsettledRecords(graceMs) {
const grace = bbStrictFinite(graceMs) && Number(graceMs) >= 0 ? Number(graceMs) : 0;
const now = Date.now();
const delIds = [];
const editedBatches = [];
let dropped = 0, edited = 0, keptWaiting = 0;
(Array.isArray(g_bbAL.batches) ? g_bbAL.batches : []).forEach(b => {
if (!b || !Array.isArray(b.markets) || !b.markets.length) return;
const evMs = Number(b.eventDateMs || 0);
/* Design: without a kickoff a record can never be matched to a result, so an open one is removed at once */
if (!bbStrictFinite(evMs) || evMs <= 0) {
if (b.markets.some(m => m && m.result)) return;
dropped += b.markets.length;
delIds.push(String(b.id || ""));
return;
}
if (evMs > now - grace) {
if (b.markets.some(m => m && !m.result && !m.settlementNote)) keptWaiting++;
return;
}
if (b.markets.every(m => m && m.result)) return;
const keep = [];
b.markets.forEach(m => {
if (m && !m.result) {
dropped++;
return;
}
keep.push(m);
});
if (!keep.length) {
delIds.push(String(b.id || ""));
return;
}
b.markets = keep;
try {
bbALRecomputeBatch(b);
} catch (_rc) {}
editedBatches.push(b);
});
let deleted = 0;
if (delIds.length) {
try { deleted = await bbALDeleteBatches(delIds.filter(Boolean)) || 0; } catch (_dE) { deleted = 0; }
}
let unsaved = false;
for (const b of editedBatches) try { if (await bbALSaveBatch(b) === false) unsaved = true; else edited++; } catch (_sE) { unsaved = true; }
const failed = unsaved || delIds.some(id => !id) || delIds.length > 0 && !deleted;
if (deleted || dropped || edited) {
if (!failed) g_bbAL.purgedUnsettled = (Number(g_bbAL.purgedUnsettled) || 0) + dropped;
if (!failed) g_bbAL.lastNotice = "Unsettled purge: removed " + dropped + " ungraded record(s) and " + deleted + " run(s) with nothing left to grade for games already played. NO PLAY records were included; no graded or settled data was touched.";
bbALInvalidateCaches(true);
bbALSaveMeta();
bbALNotify();
try { if (typeof engineDebug === "function") engineDebug("BBAL: unsettled purge", {
graceMs: grace,
batches: deleted,
edited: edited,
rows: dropped,
keptWaiting: keptWaiting
}); } catch (_lE) {}
}
return {
failed: failed,
batches: deleted,
edited: edited,
rows: dropped,
keptWaiting: keptWaiting
};
}
window.bbALPurgeUnsettledRecords = bbALPurgeUnsettledRecords;
function bbALUnrepairableIds(batches) {
const E = window.BBEvidence;
if (!E || typeof E.classifyRecord !== "function") return [];
const out = [];
(Array.isArray(batches) ? batches : []).forEach(b => {
if (!b || !b.id || !Array.isArray(b.markets) || !b.markets.length) return;
const permanent = ["captured_at_or_after_start", "team_a_equals_team_b"];
const all = b.markets.every(m => { try { if (!m) return false; const c = E.classifyRecord(b, m); return c.status === "UNREPAIRABLE" || c.status === "QUARANTINED" && (c.reasons || []).some(r => permanent.indexOf(r) >= 0); } catch (_c) { return false; } });
if (all) out.push(String(b.id));
});
return out;
}
