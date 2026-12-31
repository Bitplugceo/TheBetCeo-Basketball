/* PART of index.html. Inside installBBAutonomousLearner, piece 19 of 26. */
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
