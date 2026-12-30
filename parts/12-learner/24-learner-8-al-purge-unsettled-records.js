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
async function bbALPurgeUnrepairableRecords() {
if (window.__bbShadowRun === true) return { deleted: 0, skipped: "shadow" };
const ids = bbALUnrepairableIds(g_bbAL.batches);
const rows = (g_bbAL.batches || []).filter(b => b && ids.includes(String(b.id))).reduce((n, b) => n + b.markets.length, 0);
let deleted = 0;
if (ids.length) { try { deleted = await bbALDeleteBatches(ids) || 0; } catch (_dE) { deleted = 0; } }
const res = { deleted: deleted, rows: rows, at: new Date().toISOString() };
if (deleted) {
g_bbAL.lastNotice = "Removed " + deleted + " record(s) (" + rows + " market rows) that can never be used: no game date and no game id, captured after tip-off, or the same team on both sides.";
try { bbALInvalidateCaches(true); bbALSaveMeta(); bbALNotify(); } catch (_n) {}
try { if (typeof AFDB !== "undefined" && AFDB && typeof AFDB.log === "function") AFDB.log("INFO", "LEARNER", "unrepairable records permanently deleted", res); } catch (_l) {}
}
return res;
}
window.bbALPurgeUnrepairableRecords = bbALPurgeUnrepairableRecords;
window.bbALUnrepairableIds = bbALUnrepairableIds;
if (window.__bbShadowRun !== true) {
setTimeout(function() { Promise.resolve(bbALPurgeUnrepairableRecords()).catch(function() {}); }, 180000);
setInterval(function() { Promise.resolve(bbALPurgeUnrepairableRecords()).catch(function() {}); }, 24 * 3600000);
}
(function() {
try {
const KEY = "BB_AL_UNSETTLED_PURGE_DONE_V2";
let tries = 0;
const attempt = function() {
try {
tries++;
if (localStorage.getItem(KEY) === "1") return;
if ((typeof bbALVaultUser !== "function" || !bbALVaultUser()) && tries < 6) {
setTimeout(attempt, 5 * 60 * 1000);
return;
}
Promise.resolve(function() {
try {
if (typeof window.bbALSettleFromQxStore === "function") window.bbALSettleFromQxStore();
} catch (_qe) {}
return bbALPurgeUnsettledRecords(7 * 24 * 36e5);
}()).then(function(r) {
if (r && r.failed) throw new Error("not all deleted");
try {
localStorage.setItem(KEY, "1");
} catch (_sE) {}
}).catch(function() {
setTimeout(attempt, 15 * 60 * 1000);
});
} catch (_e) {}
};
setTimeout(attempt, 10 * 60 * 1000);
} catch (_e) {}
})();
function bbALEstimateBatchBytes(batch) {
if (!batch || typeof batch !== "object") return 1024;
try { const j = JSON.stringify(batch); if (j) return Math.max(1024, Math.ceil(j.length * 1.7)); } catch (_eSize) {}
let units = 1800;
const addText = (v, scale) => {
if (typeof v === "string") units += Math.min(v.length, 12e3) * (scale || 1);
};
[ batch.id, batch.eventId, batch.eventKey, batch.league, batch.teamAName, batch.teamBName, batch.homeTeam, batch.awayTeam, batch.capturedAt, batch.eventDate ].forEach(v => addText(v, 1));
const source = batch.sourceSnapshots || {};
Object.keys(source).slice(0, 40).forEach(k => {
units += 80;
const v = source[k];
if (Array.isArray(v)) {
units += Math.min(v.length, 160) * 100;
v.slice(0, 160).forEach(r => {
if (r && typeof r === "object") {
addText(r.label, 1);
addText(r.value, 1);
}
});
} else if (v && typeof v === "object") units += Math.min(Object.keys(v).length, 220) * 60; else addText(v, 1);
});
(Array.isArray(batch.markets) ? batch.markets : []).forEach(m => {
units += 1e3;
if (!m || typeof m !== "object") return;
[ m.marketKey, m.marketName, m.pick, m.originalPick, m.reason, m.settlementNote, m.modelVersion ].forEach(v => addText(v, 1));
const f = m.features;
if (f && typeof f === "object") {
const keys = Object.keys(f).slice(0, 160);
units += keys.length * 70;
keys.forEach(k => {
const v = f[k];
if (typeof v === "string") addText(v, 1); else if (Array.isArray(v)) units += Math.min(v.length, 60) * 12; else if (v && typeof v === "object") units += Math.min(Object.keys(v).length, 120) * 18;
});
}
});
return Math.max(1024, Math.ceil(units * 1.7));
}
function bbALRefreshSizeEstimate() {
if (!bbALSizeEstimateDirty) return;
try {
const next = new Map;
let total = 0;
g_bbAL.batches.forEach(b => {
if (!b || !b.id) return;
const estimate = Math.max(1024, bbALEstimateBatchBytes(b));
b.__bbALApproxBytes = estimate;
next.set(b.id, estimate);
total += estimate;
});
bbALApproxBytesById = next;
g_bbAL.storageBytesEstimate = total;
bbALSizeEstimateDirty = false;
} catch (_e) {
g_bbAL.storageBytesEstimate = 0;
}
}
function bbALUpdateBatchSizeEstimate(batch) {
/* Design: the size of all records is measured when the page that shows it is opened, not at every save. */
if (bbALSizeEstimateDirty || !batch || !batch.id) return;
const oldBytes = Number(bbALApproxBytesById.get(batch.id)) || 0;
const nextBytes = bbALEstimateBatchBytes(batch);
batch.__bbALApproxBytes = nextBytes;
bbALApproxBytesById.set(batch.id, nextBytes);
g_bbAL.storageBytesEstimate = Math.max(0, Number(g_bbAL.storageBytesEstimate) - oldBytes + nextBytes);
}
function bbALNotify() {
window.__bbLegacyLedgerRevision = (Number(window.__bbLegacyLedgerRevision) || 0) + 1;
bbALInvalidateCaches(false);
if (typeof renderConfigsPanel === "function" && typeof isTrackerConfigsView === "function" && isTrackerConfigsView()) {
try {
renderConfigsPanel();
} catch (_e) {}
}
}
