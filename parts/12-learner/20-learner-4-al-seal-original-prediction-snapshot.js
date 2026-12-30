/* PART of index.html. Inside installBBAutonomousLearner, piece 4 of 26. */
setInterval(function() {
try {
if (bbALVaultUser() && (bbALVaultMetaPending || bbALVaultBatchQueue.size || bbALVaultDeleteQueue.length)) bbALVaultFlush();
} catch (_e) {}
}, BB_AL_VAULT_SWEEP_MS);
let bbALVaultRetryTimer = null;
let bbALVaultRetryDelayMs = 0, bbALVaultRetryDueAt = 0;
function bbALVaultScheduleRestore(delayMs) {
const dueAt = Date.now() + Math.max(0, Number(delayMs) || 0);
if (bbALVaultRetryTimer != null) {
if (dueAt >= bbALVaultRetryDueAt) return;
clearTimeout(bbALVaultRetryTimer);
}
bbALVaultRetryDueAt = dueAt;
bbALVaultRetryTimer = setTimeout(function() {
bbALVaultRetryTimer = null;
Promise.resolve(bbALVaultRestore(false)).then(function(ok) {
if (!ok && !document.hidden) {
bbALVaultRetryDelayMs = Math.min(9e5, (bbALVaultRetryDelayMs || 6e4) * 2);
bbALVaultScheduleRestore(bbALVaultRetryDelayMs);
} else if (ok) {
bbALVaultRetryDelayMs = 0;
}
}).catch(function(_e) {});
}, Math.max(0, Number(delayMs) || 0));
}
setInterval(function() {
try {
if (!document.hidden) bbALVaultScheduleRestore(0);
} catch (_e) {}
}, 30 * 60 * 1000);
document.addEventListener("visibilitychange", function() {
try {
if (document.visibilityState === "visible") bbALVaultScheduleRestore(2e3);
} catch (_e) {}
});
let bbALUnread = 0;
function bbALSaveMeta() {
if (bbALUnread) return;
const meta = {
key: "main",
schemaVersion: BB_AL_SCHEMA_VERSION,
mode: g_bbAL.mode,
thresholdMultipliers: g_bbAL.thresholdMultipliers,
models: g_bbAL.models,
changes: (Array.isArray(g_bbAL.changes) ? g_bbAL.changes : []).slice(-BB_AL_MAX_CHANGE_LOG),
canaries: (Array.isArray(g_bbAL.canaries) ? g_bbAL.canaries : []).slice(-200),
lastTrainingAt: g_bbAL.lastTrainingAt,
lastTrainingBatchCount: g_bbAL.lastTrainingBatchCount,
lastTrainingSettledKeys: g_bbAL.lastTrainingSettledKeys,
lastTrainingSummary: g_bbAL.lastTrainingSummary,
lastNotice: g_bbAL.lastNotice,
purgedUnsettled: Number(g_bbAL.purgedUnsettled) || 0,
legacyTrackerImported: g_bbAL.legacyTrackerImported,
legacyShadowImported: g_bbAL.legacyShadowImported,
legacyMigrationStatus: g_bbAL.legacyMigrationStatus,
legacyTrackerScanned: g_bbAL.legacyTrackerScanned,
legacyShadowScanned: g_bbAL.legacyShadowScanned
};
try {
if (window.bbDurable) window.bbDurable.mirrorMeta(meta);
} catch (_dm) {}
if (bbALDB) {
try {
const tx = bbALDB.transaction([ "meta" ], "readwrite");
tx.objectStore("meta").put(meta);
tx.onerror = function() {
g_bbAL.dbStatus = "write warning";
g_bbAL.fallbackWarning = "IndexedDB meta write failed; export a backup.";
};
} catch (e) {
if (e && e.name === "InvalidStateError") bbALDropped(bbALDB);
g_bbAL.fallbackWarning = "Could not persist learner state: " + String(e && e.message || e);
}
} else {
try {
localStorage.setItem("BB_AUTONOMOUS_LEARNER_FALLBACK_META", JSON.stringify(meta));
} catch (_e) {
g_bbAL.fallbackWarning = "Fallback storage is full. Export a backup and clear old site data only after preserving it.";
}
}
try {
bbALVaultQueueMeta(meta);
} catch (_vq) {}
}
function bbALFlushFallbackBatchWrites() {
if (bbALFallbackBatchWriteTimer != null) {
try {
clearTimeout(bbALFallbackBatchWriteTimer);
} catch (_e) {}
bbALFallbackBatchWriteTimer = null;
}
const queued = Array.from(bbALFallbackBatchWriteQueue.values());
const waiters = bbALFallbackBatchWriteResolvers.splice(0);
if (!queued.length) {
waiters.forEach(resolve => resolve(true));
return true;
}
try {
const key = "BB_AUTONOMOUS_LEARNER_FALLBACK_BATCHES";
const before = localStorage.getItem(key) || "[]";
let rows;
try { rows = JSON.parse(before); } catch (_torn) {
try { localStorage.setItem(key + "_CORRUPT", before); } catch (_full) {}
g_bbAL.fallbackWarning = "The spare store of the browser was damaged. The damaged text was put aside, and saving goes on.";
}
if (rows !== undefined && !Array.isArray(rows)) try { localStorage.setItem(key + "_CORRUPT", before); } catch (_full) {}
if (!Array.isArray(rows)) rows = [];
const byId = new Map(rows.map((r, i) => [ r && r.id ? r.id : "no id " + i, r ]));
queued.forEach(b => {
byId.delete(b.id);
byId.set(b.id, b);
});
rows = Array.from(byId.values()).slice(-250);
localStorage.setItem(key, JSON.stringify(rows));
bbALFallbackBatchWriteQueue.clear();
bbALFallbackWriteRetries = 0;
waiters.forEach(resolve => resolve(true));
return true;
} catch (_e) {
g_bbAL.fallbackWarning = "Browser fallback storage is full. Export a backup; fallback storage retains at most 250 runs.";
queued.forEach(b => {
bbALFallbackBatchWriteQueue.delete(b.id);
bbALFallbackBatchWriteQueue.set(b.id, b);
});
waiters.forEach(resolve => resolve(false));
if (bbALFallbackBatchWriteTimer == null) bbALFallbackBatchWriteTimer = setTimeout(bbALFlushFallbackBatchWrites, Math.min(3e4, 1e3 * ++bbALFallbackWriteRetries));
return false;
}
}
function bbALFreezeDeep(value, seen) {
seen = seen || new WeakSet;
if (!value || typeof value !== "object" || seen.has(value)) return value;
seen.add(value);
Object.keys(value).forEach(key => bbALFreezeDeep(value[key], seen));
try {
Object.freeze(value);
} catch (_e) {}
return value;
}
const bbALSnapMemo = new WeakMap, bbALSnapIndexMemo = new WeakMap;
let g_bbSealTurn = null;
function bbALSnapshotHashValid(snapshot) {
if (!snapshot || typeof snapshot !== "object" || !snapshot.snapshotHash) return false;
const _memo = bbALSnapMemo.get(snapshot);
const _mk = snapshot.markets, _mn = Array.isArray(_mk) ? _mk.length : -1;
if (_memo && Object.isFrozen(snapshot) && Object.isFrozen(_mk) && _memo.h === snapshot.snapshotHash && _memo.mk === _mk && _memo.n === _mn) return _memo.ok;
/* Design: a record is asked about several times in one go; within that go its seal is worked out once. */
if (_memo && _memo.turn && _memo.turn === g_bbSealTurn && _memo.h === snapshot.snapshotHash && _memo.mk === _mk && _memo.n === _mn) return _memo.ok;
if (!g_bbSealTurn) {
g_bbSealTurn = {};
setTimeout(function() { g_bbSealTurn = null; }, 0);
}
const copy = Object.assign({}, snapshot);
const expected = String(copy.snapshotHash);
delete copy.snapshotHash;
const _ok = bbALHash(bbALCanonicalJson(copy)) === expected;
bbALSnapMemo.set(snapshot, {
h: snapshot.snapshotHash,
mk: _mk,
n: _mn,
turn: g_bbSealTurn,
ok: _ok
});
return _ok;
}
function bbALFrozenSnapshotMarket(batch, market) {
const snap = batch && batch.originalPredictionSnapshot;
if (!snap || !bbALSnapshotHashValid(snap) || !Array.isArray(snap.markets)) return null;
const id = String(market && market.id || "");
let _ix = bbALSnapIndexMemo.get(snap);
if (!_ix || _ix.mk !== snap.markets || _ix.n !== snap.markets.length) {
_ix = {
mk: snap.markets,
n: snap.markets.length,
byId: new Map,
byKey: new Map
};
snap.markets.forEach(x => {
const xid = String(x && x.id || "");
if (xid && !_ix.byId.has(xid)) _ix.byId.set(xid, x);
const xk = String(x && x.marketKey || "").toLowerCase();
if (!_ix.byKey.has(xk)) _ix.byKey.set(xk, []);
_ix.byKey.get(xk).push(x);
});
bbALSnapIndexMemo.set(snap, _ix);
}
let row = id ? _ix.byId.get(id) || null : null;
if (!row && !id) {
const mk = String(market && market.marketKey || "").toLowerCase();
const same = _ix.byKey.get(mk) || [];
if (same.length === 1) row = same[0];
}
return row || null;
}
function bbALSealOriginalPredictionSnapshot(batch, allowCreate) {
if (!batch || typeof batch !== "object") return;
if (batch.originalPredictionSnapshot) {
batch.originalPredictionIntegrity = bbALSnapshotHashValid(batch.originalPredictionSnapshot) ? "VERIFIED" : "HASH_MISMATCH";
bbALFreezeDeep(batch.originalPredictionSnapshot);
return;
}
if (allowCreate !== true) {
batch.originalPredictionIntegrity = batch.originalPredictionIntegrity || "LEGACY_NO_IMMUTABLE_SNAPSHOT";
return;
}
const num = v => (typeof v === "number" || typeof v === "string" && v.trim() !== "") && Number.isFinite(Number(v)) ? Number(v) : null, chance = v => { const x = num(v); return x != null && x >= 0 && x <= 1 ? x : null; };
const all = Array.isArray(batch.markets) ? batch.markets : [];
if (!all.length || all.some(m => !m || typeof m !== "object")) {
batch.originalPredictionIntegrity = "INVALID_MARKETS";
return;
}
const markets = all.map(m => ({
id: String(m.id || ""),
marketKey: String(m.marketKey || ""),
line: num(m.line),
projection: num(m.projection),
baseProjection: num(m.baseProjection),
forecastErrorProjection: num(m.forecastErrorProjection),
forecastErrorProjectionScope: String(m.forecastErrorProjectionScope || "UNKNOWN"),
marketSettlementScope: String(m.marketSettlementScope || ""),
otAllowanceUsed: num(m.otAllowanceUsed),
edge: num(m.edge),
rawEdge: num(m.rawEdge),
appliedCorrection: num(m.appliedCorrection),
pick: String(m.pick || "NO PLAY"),
decision: String(m.decision || "NO PLAY"),
side: m.side || null,
winProbability: chance(m.winProbability),
winProbabilityRaw: chance(m.winProbabilityRaw),
pushProbability: chance(m.pushProbability),
modelVersion: String(m.modelVersion || batch.modelVersion || ""),
pipelineCompatId: String(m.pipelineCompatId || ""),
configFingerprint: String(m.configFingerprint || ""),
features: bbALSafeClone(m.features || {}, 0, {
nodes: 0,
maxNodes: 900
})
}));
const snapshot = {
schemaVersion: 1,
captureStage: !(Number(batch.eventDateMs) > 0) || !Number.isFinite(Number(batch.capturedAtMs)) || !(Number(batch.capturedAtMs) > 0) ? "CAPTURE_TIME_UNVERIFIED" : Number(batch.capturedAtMs) < Number(batch.eventDateMs) ? "FINAL_PREGAME_FORECAST_BEFORE_SETTLEMENT" : "IN_PLAY_OR_POST_START_CAPTURE_NOT_PREGAME",
forecastTiming: !(Number(batch.eventDateMs) > 0) || !Number.isFinite(Number(batch.capturedAtMs)) || !(Number(batch.capturedAtMs) > 0) ? "UNVERIFIED" : Number(batch.capturedAtMs) < Number(batch.eventDateMs) ? "PREGAME" : "IN_PLAY_OR_POST_START",
batchId: String(batch.id),
eventId: batch.eventId || null,
eventKey: String(batch.eventKey || ""),
eventDateMs: Number(batch.eventDateMs) || null,
capturedAtMs: Number(batch.capturedAtMs) || null,
competitionId: batch.competitionId || null,
competitionName: batch.competitionName || null,
seasonId: typeof bbALBatchSeasonId === "function" ? bbALBatchSeasonId(batch) || null : batch.seasonId || null,
league: String(batch.league || ""),
teamAName: String(batch.teamAName || ""),
teamBName: String(batch.teamBName || ""),
teamAId: String(batch.teamAId || ""),
teamBId: String(batch.teamBId || ""),
roleA: String(batch.roleA || "unknown"),
modelVersion: String(batch.modelVersion || ""),
markets: markets
};
snapshot.snapshotHash = bbALHash(bbALCanonicalJson(snapshot));
batch.originalPredictionSnapshot = snapshot;
batch.originalPredictionIntegrity = "VERIFIED";
bbALFreezeDeep(snapshot);
}
/* Design: a phone closes the connection to its storage now and then (often after the app was in the background). It is opened again at once, and what was saved or deleted in between is done then;
   before, nothing of the learner reached this storage until the next start. */
const bbALLost = new Set(), bbALGone = new Set((function () { try { const a = JSON.parse(localStorage.getItem("BB_AL_GONE_V1") || "[]"); return Array.isArray(a) ? a.map(String) : []; } catch (_e) { return []; } })()); let bbALReopenTimer = null;
function bbALGoneSave() { try { if (bbALGone.size) localStorage.setItem("BB_AL_GONE_V1", JSON.stringify(Array.from(bbALGone))); else localStorage.removeItem("BB_AL_GONE_V1"); } catch (_e) {} }
function bbALDropped(db, wait) { if (db && bbALDB !== db) return; bbALDB = null; g_bbAL.dbStatus = "closed"; if (bbALReopenTimer == null) bbALReopenTimer = setTimeout(function () { bbALReopenTimer = null; bbALReopen(); }, wait || 700); }
function bbALReopen() {
  if (bbALDB || !window.indexedDB) return;
  let req; try { req = indexedDB.open(BB_AL_DB_NAME, BB_AL_DB_VERSION); } catch (_e) { bbALDropped(null, 30000); return; }
  req.onupgradeneeded = function (ev) { bbALStores(ev.target.result); };
  req.onerror = req.onblocked = function () { bbALDropped(null, 30000); };
  req.onsuccess = function () {
    const db = req.result, torn = !db.objectStoreNames.contains("batches") || !db.objectStoreNames.contains("meta"); if (bbALDB || torn) { try { db.close(); } catch (_e) {} if (!bbALDB) { BB_AL_DB_VERSION = Number(db.version || 1) + 1; g_bbAL.fallbackWarning = "The learner's store on this phone has no list of predictions; it is being made anew."; bbALDropped(null, 1000); } return; }
    bbALDB = db; db.onclose = function () { bbALDropped(db); }; db.onversionchange = function () { try { db.close(); } catch (_e) {} bbALDropped(db, 5000); };
    g_bbAL.dbStatus = "IndexedDB persistent"; const gone = Array.from(bbALGone);
    if (gone.length) try { const t = db.transaction(["batches"], "readwrite"), s = t.objectStore("batches"); gone.forEach(function (id) { s.delete(id); }); t.oncomplete = function () { gone.forEach(function (id) { bbALGone.delete(id); }); bbALGoneSave(); }; t.onerror = t.onabort = function () { if (bbALDB === db) { try { db.close(); } catch (_e) {} bbALDropped(db, 30000); } }; } catch (_e) { gone.forEach(function (id) { bbALGone.add(id); }); bbALDropped(db); return; }
    const lost = new Set(bbALLost); bbALLost.clear(); g_bbAL.batches.forEach(function (b) { if (b && lost.has(b.id)) bbALPutBatch(b); }); bbALSaveMeta();
  };
}
