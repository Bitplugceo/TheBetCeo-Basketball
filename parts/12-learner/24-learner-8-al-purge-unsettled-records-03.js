/* PART of index.html. Inside installBBAutonomousLearner, piece 8 of 26. */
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
