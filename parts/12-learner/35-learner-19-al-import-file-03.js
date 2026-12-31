/* PART of index.html. Inside installBBAutonomousLearner, piece 19 of 26. */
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
