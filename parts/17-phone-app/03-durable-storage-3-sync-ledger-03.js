/* PART of index.html. Inside bbDurableInstall, piece 3 of 6. */
function savePendingDeletes(o) {
try {
if (Object.keys(o).length) { try { lsSet(PENDING_DELETES_KEY, JSON.stringify(o)); } catch (_full) { makeRoom(PENDING_DELETES_KEY, 0); lsSet(PENDING_DELETES_KEY, JSON.stringify(o)); } } else if (ls && origRem) origRem.call(ls, PENDING_DELETES_KEY);
return true;
} catch (_e) { st.error = "pending_deletes_not_saved"; return false; }
}
function deleteBatches(ids) {
ids = (ids || []).filter(Boolean);
ids.forEach(function(id) {
delete ledgerQ[id];
deletedThisSession[String(id)] = 1;
});
if (!ids.length) return Promise.resolve(true);
var pend = pendingDeletes();
ids.forEach(function(id) {
pend[String(id)] = now();
});
savePendingDeletes(pend);
var step = function(from) {
if (from >= ids.length) return Promise.resolve(true);
var part = ids.slice(from, from + 200);
return tx([ "ledger" ], "readwrite", function(t) {
var s = t.objectStore("ledger");
part.forEach(function(id) {
s.delete(id);
});
}).then(function(ok) {
return ok ? step(from + 200) : false;
});
};
return step(0).then(function(ok) {
if (ok) {
var left = pendingDeletes();
ids.forEach(function(id) {
delete left[String(id)];
});
savePendingDeletes(left);
return countLedger().then(function() { return true; });
}
return false;
});
}
function countLedger() {
return tx([ "ledger" ], "readonly", function(t) { return reqP(t.objectStore("ledger").count()); }).then(function(n) { if (n != null) st.ledgerMirror = Number(n) || 0; });
}
function written(ok) { if (!ok) throw new Error("The second copy of the learner's runs could not be written."); }
