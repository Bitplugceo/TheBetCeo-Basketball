/* PART of index.html. */
function bbTrackerLedgerPurgeDeleted(ledger, deleted) {
const l = bbTrackerLedgerNormalize(ledger, true), del = bbTrackerDeletedHashSet(deleted);
if (!del.size) return l;
Object.keys(l.entries).forEach(function(k) {
if (l.entries[k].ks.some(function(h) {
return del.has(h);
})) delete l.entries[k];
});
return l;
}
function bbTrackerLedgerRecordRemoved(ledger, removed, deleted) {
const l = bbTrackerLedgerNormalize(ledger, true), del = bbTrackerDeletedHashSet(deleted), names = {};
(removed || []).forEach(function(raw) {
if (!raw) return;
const e = bbTrackerLedgerEntryFor(raw);
if (e.entry.ks.some(function(h) {
return del.has(h);
})) return;
bbTrackerLedgerPut(l.entries, e.key, e.entry, names);
});
return l;
}
