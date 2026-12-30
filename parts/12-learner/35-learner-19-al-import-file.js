/* PART of index.html. Inside installBBAutonomousLearner, piece 19 of 26. */
function bbALExport() {
try {
if (window.bbDurable && window.bbDurable.backupNow) {
window.bbDurable.backupNow();
return;
}
} catch (_e) {}
alert("Export is unavailable right now — reload the app and try again.");
}
try {
[ "BB_CLOUD_TOKEN", "BB_CLOUD_URL", "BB_CLOUD_DIRTY", "BB_CLOUD_FULL", "BB_CLOUD_RESTORED", "BB_CLOUD_CFG" ].forEach(k => localStorage.removeItem(k));
sessionStorage.removeItem("BB_CLOUD_TOKEN");
} catch (_tokClear) {}
const bbALTunH = new WeakMap;
function bbALTunHash(arr) {
let h = bbALTunH.get(arr);
if (!h) {
const j = JSON.stringify(arr);
h = bbALHash(j) + "-" + j.length;
bbALTunH.set(arr, h);
}
return h;
}
function bbALInternTunables(b, intern, reg) {
const cs = b && b.configSnapshot;
if (!cs) return;
if (!Array.isArray(cs.tunables) && cs.tunablesHash && reg && reg[cs.tunablesHash]) cs.tunables = reg[cs.tunablesHash];
if (!Array.isArray(cs.tunables) || !cs.tunables.length) return;
const h = bbALTunHash(cs.tunables);
cs.tunablesHash = h;
const prev = intern.get(h);
if (prev) cs.tunables = prev; else intern.set(h, cs.tunables);
}
async function bbALStreamBatches(file, onHead, onBatch, CH) {
const dec = new TextDecoder("utf-8"), size = file.size;
CH = CH || 4 * 1048576;
let pos = 0, pre = "", phase = 0, depth = 0, inStr = false, esc = false, partial = "", done = false, tail = "";
while (pos < size && !done) {
const buf = await file.slice(pos, Math.min(size, pos + CH)).arrayBuffer();
pos += buf.byteLength;
let t = dec.decode(buf, {
stream: pos < size
});
if (phase === 0) {
pre += t;
const m = /"batches"\s*:\s*\[/.exec(pre);
if (!m) {
if (pre.length > 8e7) throw new Error("Backup header not found.");
continue;
}
let head = {};
try {
head = JSON.parse(pre.slice(0, m.index).replace(/,\s*$/, "") + "}");
} catch (_e) {}
onHead(head);
t = pre.slice(m.index + m[0].length);
pre = "";
phase = 1;
}
let s = partial ? 0 : -1;
for (let i = 0; i < t.length; i++) {
const c = t.charCodeAt(i);
if (inStr) {
if (esc) esc = false; else if (c === 92) esc = true; else if (c === 34) inStr = false;
continue;
}
if (c === 34 && depth > 0) {
inStr = true;
continue;
}
if (depth === 0 && c !== 123 && c !== 93 && c !== 44 && c > 32) throw new Error("The learner backup holds something that is not a prediction.");
if (c === 123 || c === 91) {
if (depth === 0 && c === 123) s = i;
depth++;
continue;
}
if (c === 125 || c === 93) {
if (depth === 0) {
if (c === 93) {
done = true;
tail = t.slice(i + 1);
break;
}
continue;
}
depth--;
if (depth === 0 && c === 125) {
const obj = partial + t.slice(s < 0 ? 0 : s, i + 1);
partial = "";
s = -1;
await onBatch(obj);
}
}
}
if (!done && s >= 0) partial += t.slice(s);
}
if (done) {
while (pos < size) {
const buf = await file.slice(pos, Math.min(size, pos + CH)).arrayBuffer();
pos += buf.byteLength;
tail += dec.decode(buf, { stream: pos < size });
}
if (!/^\s*\}\s*$/.test(tail)) throw new Error("Learner backup is truncated or incomplete.");
}
if (!done || depth !== 0 || inStr || partial !== "") throw new Error("Learner backup is truncated or incomplete.");
}
function bbALApplyLearner(l) {
if (!l || typeof l !== "object") return;
g_bbAL.thresholdMultipliers = Object.assign({}, g_bbAL.thresholdMultipliers, l.thresholdMultipliers || {});
g_bbAL.models = Object.assign({}, g_bbAL.models, l.models || {});
const have = new Set(g_bbAL.changes.map(c => c && c.id));
if (Array.isArray(l.changes)) g_bbAL.changes = g_bbAL.changes.concat(l.changes.filter(c => c && !have.has(c.id))).slice(-BB_AL_MAX_CHANGE_LOG);
if (Array.isArray(l.canaries) && l.canaries.length) g_bbAL.canaries = l.canaries.slice(-200);
}
async function bbALAwaitPersistenceSettled() {
try {
if (bbALWriteChain) await bbALWriteChain;
} catch (_persistenceSettleError) {
throw new Error("A learner write failed; persistence did not settle: " + String(_persistenceSettleError && _persistenceSettleError.message || _persistenceSettleError));
}
if (bbALPutQueue.length || bbALPutScheduled) throw new Error("Learner writes are still queued; persistence did not settle.");
if (bbALFallbackBatchWriteQueue.size || bbALFallbackBatchWriteTimer != null) {
const _fallbackOk = bbALFlushFallbackBatchWrites();
if (_fallbackOk !== true) throw new Error("Pending fallback learner writes could not be committed; persistence did not settle.");
}
}
async function bbALAfterMerge(stats, label) {
await bbALAwaitPersistenceSettled();
bbALInvalidateCaches(true);
bbALMarkSizeEstimateDirty();
const msg = label + ": " + stats.added + " new runs, " + stats.merged + " runs updated, " + stats.markets + " markets added, " + stats.results + " results filled in" + (stats.bad ? ", " + stats.bad + " unreadable" : "") + ".";
g_bbAL.lastNotice = msg;
bbALSaveMeta();
bbALNotify();
try {
if (window.bbOmega && typeof window.bbOmega.catchUpSettle === "function") window.bbOmega.catchUpSettle(true);
} catch (_e) {}
bbALTrainAll(true).catch(function() {});
return msg;
}
function bbALCloneForImport(value) {
return JSON.parse(JSON.stringify(value));
}
async function bbALPersistImportAtomically(rows) {
const list = Array.isArray(rows) ? rows : [];
if (!list.length) return {
ok: true,
storage: "no-op"
};
try {
if (bbALWriteChain) await bbALWriteChain;
} catch (_priorWriteError) {
throw new Error("A prior learner write failed; import was not committed: " + String(_priorWriteError && _priorWriteError.message || _priorWriteError));
}
if (bbALPutQueue.length || bbALPutScheduled) throw new Error("Prior learner writes are still queued; import was not committed.");
if (bbALFallbackBatchWriteQueue.size || bbALFallbackBatchWriteTimer != null) {
const fallbackOk = bbALFlushFallbackBatchWrites();
if (fallbackOk !== true) throw new Error("Prior fallback learner writes could not be committed; import was not committed.");
}
if (bbALDB) {
await new Promise((resolve, reject) => {
let tx;
try {
tx = bbALDB.transaction([ "batches" ], "readwrite");
const store = tx.objectStore("batches");
list.forEach(batch => store.put(batch));
} catch (err) {
if (err && err.name === "InvalidStateError") bbALDropped(bbALDB);
reject(err);
return;
}
tx.oncomplete = () => resolve(true);
tx.onerror = () => reject(tx.error || new Error("IndexedDB import transaction failed"));
tx.onabort = () => reject(tx.error || new Error("IndexedDB import transaction aborted"));
});
return {
ok: true,
storage: "indexeddb-single-transaction"
};
}
const key = "BB_AUTONOMOUS_LEARNER_FALLBACK_BATCHES";
const existing = JSON.parse(localStorage.getItem(key) || "[]");
if (!Array.isArray(existing)) throw new Error("The learner's spare store can not be read; nothing was imported.");
const byId = new Map(existing.map((b, i) => [ b && b.id ? b.id : "no id " + i, b ]));
list.forEach(b => {
byId.set(b.id, b);
});
localStorage.setItem(key, JSON.stringify(Array.from(byId.values())));
return {
ok: true,
storage: "localstorage-single-write"
};
}
async function bbALMergeIncomingForAtomicImport(incoming, byId, intern, reg, stats, changed) {
if (!incoming || typeof incoming !== "object" || !incoming.id || !Array.isArray(incoming.markets)) {
stats.bad++;
return;
}
bbALInternTunables(incoming, intern, reg);
const current = byId.get(incoming.id);
if (!current) {
bbALRecomputeBatch(incoming);
byId.set(incoming.id, incoming);
changed.set(incoming.id, incoming);
stats.added++;
stats.markets += incoming.markets.length;
return;
}
if (!Array.isArray(current.markets)) current.markets = [];
const markets = new Map(current.markets.map(m => [ m && m.id, m ]));
let touched = false;
incoming.markets.forEach(market => {
if (!market || !market.id) return;
const prior = markets.get(market.id);
if (!prior) {
current.markets.push(market);
markets.set(market.id, market);
stats.markets++;
touched = true;
} else if (market.result && (!prior.result || prior.result !== market.result || prior.actualValue !== market.actualValue || prior.settledAt !== market.settledAt)) {
[ "result", "actualValue", "settledAt", "settlementNote" ].forEach(key => {
prior[key] = market[key] == null ? null : market[key];
});
[ "actualMargin", "actualValueRegulation", "overtimePlayed", "settleSource", "settleSourceKey", "forecastErrorFinalVerified", "forecastErrorFinalSource", "scopeResolvedBy" ].forEach(key => {
if (market[key] != null) prior[key] = market[key];
});
prior.quarantined = false;
stats.results++;
touched = true;
}
});
if (touched) {
bbALRecomputeBatch(current);
changed.set(current.id, current);
stats.merged++;
}
}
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
let notice = "Import committed atomically (" + commit.storage + ").";
try {
notice = (await bbALAfterMerge(stats, "Import done")) + " Saved atomically (" + commit.storage + "). Re-grading and re-analysis are starting now.";
} catch (_afterMergeError) {
stats.postCommitWarnings = (stats.postCommitWarnings || 0) + 1;
}
try {
alert(notice);
} catch (_alertError) {}
return {
ok: true,
storage: commit.storage,
stats: Object.assign({}, stats),
committed: changedRows.length
};
} catch (e) {
const message = String(e && e.message || e);
if (durableCommit) {
try {
g_bbAL.lastNotice = "Import committed atomically; a post-commit notification step failed: " + message;
bbALSaveMeta();
bbALNotify();
} catch (_postCommitNotice) {}
return {
ok: true,
storage: durableCommit.storage,
stats: Object.assign({}, stats),
committed: durableRowsCommitted,
postCommitWarning: message
};
}
alert("Learner import failed; the staged import was not committed: " + message);
return {
ok: false,
error: message
};
} finally {
try {
if (input) input.value = "";
} catch (_e) {}
}
}
